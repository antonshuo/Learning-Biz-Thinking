import express from 'express';
import { healthController } from '../controllers/healthController';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     HealthCheck:
 *       type: object
 *       properties:
 *         status:
 *           type: string
 *           enum: [healthy, unhealthy]
 *         timestamp:
 *           type: string
 *           format: date-time
 *         uptime:
 *           type: number
 *           description: Application uptime in seconds
 *         environment:
 *           type: string
 *         version:
 *           type: string
 *         services:
 *           type: object
 *           properties:
 *             database:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [healthy, unhealthy]
 *                 latency:
 *                   type: number
 *                   description: Response time in milliseconds
 *                 error:
 *                   type: string
 *             redis:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [healthy, unhealthy]
 *                 latency:
 *                   type: number
 *                   description: Response time in milliseconds
 *                 error:
 *                   type: string
 *         memory:
 *           type: object
 *           properties:
 *             used:
 *               type: number
 *               description: Memory used in bytes
 *             free:
 *               type: number
 *               description: Memory free in bytes
 *             total:
 *               type: number
 *               description: Total memory in bytes
 *             usage_percentage:
 *               type: number
 *               description: Memory usage percentage
 *         system:
 *           type: object
 *           properties:
 *             node_version:
 *               type: string
 *             platform:
 *               type: string
 *             arch:
 *               type: string
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Comprehensive health check
 *     tags: [Health]
 *     description: Returns detailed health information including service status, memory usage, and system information
 *     responses:
 *       200:
 *         description: Application is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/HealthCheck'
 *       503:
 *         description: Application is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/HealthCheck'
 */
router.get('/health', healthController.healthCheck);

/**
 * @swagger
 * /ready:
 *   get:
 *     summary: Readiness check for load balancers
 *     tags: [Health]
 *     description: Simple check to determine if the application is ready to serve traffic
 *     responses:
 *       200:
 *         description: Application is ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ready
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       503:
 *         description: Application is not ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: not ready
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 reason:
 *                   type: string
 */
router.get('/ready', healthController.readinessCheck);

/**
 * @swagger
 * /alive:
 *   get:
 *     summary: Liveness check for container orchestrators
 *     tags: [Health]
 *     description: Basic check to determine if the application process is alive
 *     responses:
 *       200:
 *         description: Application is alive
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: alive
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Application uptime in seconds
 */
router.get('/alive', healthController.livenessCheck);

/**
 * @swagger
 * /version:
 *   get:
 *     summary: Application version information
 *     tags: [Health]
 *     description: Returns application version and build information
 *     responses:
 *       200:
 *         description: Version information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                     version:
 *                       type: string
 *                     environment:
 *                       type: string
 *                     node_version:
 *                       type: string
 *                     build_timestamp:
 *                       type: string
 *                       format: date-time
 *                     uptime:
 *                       type: number
 */
router.get('/version', healthController.version);

export default router;