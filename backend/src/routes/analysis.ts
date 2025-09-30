import express from 'express';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { z } from 'zod';
import {
  createSession,
  getSession,
  listSessions,
  updateSession,
  deleteSession
} from '../controllers/analysisController';

const router = express.Router();

// Validation schemas
const createSessionSchema = z.object({
  body: z.object({
    company_id: z.string().uuid('Invalid company ID format'),
    industry: z.string().optional()
  })
});

const updateSessionSchema = z.object({
  body: z.object({
    industry: z.string().optional()
  }),
  params: z.object({
    sessionId: z.string().uuid('Invalid session ID format')
  })
});

const sessionIdSchema = z.object({
  params: z.object({
    sessionId: z.string().uuid('Invalid session ID format')
  })
});

// All routes require authentication
router.use(requireAuth);

/**
 * @swagger
 * /api/analysis/sessions:
 *   post:
 *     summary: Create a new analysis session
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - company_id
 *             properties:
 *               company_id:
 *                 type: string
 *                 format: uuid
 *                 description: The ID of the company to analyze
 *               industry:
 *                 type: string
 *                 description: Industry category (optional)
 *     responses:
 *       201:
 *         description: Session created successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.post('/sessions', validateRequest(createSessionSchema), createSession);

/**
 * @swagger
 * /api/analysis/sessions:
 *   get:
 *     summary: List all analysis sessions for the requireAuthd user
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *     responses:
 *       200:
 *         description: Sessions retrieved successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/sessions', listSessions);

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   get:
 *     summary: Get details of a specific analysis session
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Session details retrieved successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/sessions/:sessionId', validateRequest(sessionIdSchema), getSession);

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   put:
 *     summary: Update an analysis session
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Session ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               industry:
 *                 type: string
 *     responses:
 *       200:
 *         description: Session updated successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.put('/sessions/:sessionId', validateRequest(updateSessionSchema), updateSession);

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   delete:
 *     summary: Delete an analysis session and all related cards
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Session deleted successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.delete('/sessions/:sessionId', validateRequest(sessionIdSchema), deleteSession);

export default router;