import express from 'express';
import authRoutes from './auth';
import companyRoutes from './companies';
import healthRoutes from './health';
import researchRoutes from './research';
import analysisRoutes from './analysis';
import cardRoutes from './cards';
import questionsRoutes from './questions';
import foundersRoutes from './founders';

const router = express.Router();

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   responses:
 *     UnauthorizedError:
 *       description: Authentication information is missing or invalid
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Authentication required"
 *     ForbiddenError:
 *       description: The user does not have permission to access this resource
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Insufficient permissions"
 *     NotFoundError:
 *       description: The requested resource was not found
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Resource not found"
 *     ValidationError:
 *       description: Request validation failed
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Validation failed"
 *               details:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     field:
 *                       type: string
 *                     message:
 *                       type: string
 *                     type:
 *                       type: string
 *     RateLimitError:
 *       description: Rate limit exceeded
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Too many requests, please try again later"
 *               retryAfter:
 *                 type: number
 *                 description: Seconds to wait before retrying
 *     InternalServerError:
 *       description: Internal server error
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               success:
 *                 type: boolean
 *                 example: false
 *               error:
 *                 type: string
 *                 example: "Internal server error"
 */

// Health check routes (no /api prefix)
router.use('/', healthRoutes);

// API routes with /api prefix
router.use('/api/auth', authRoutes);
router.use('/api/companies', companyRoutes);
router.use('/api/research', researchRoutes);
router.use('/api/analysis', analysisRoutes);
router.use('/api/cards', cardRoutes);
router.use('/api/questions', questionsRoutes);
router.use('/api/founders', foundersRoutes);

// API root endpoint
/**
 * @swagger
 * /api:
 *   get:
 *     summary: API root endpoint
 *     tags: [General]
 *     description: Returns basic API information
 *     responses:
 *       200:
 *         description: API information retrieved successfully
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
 *                     description:
 *                       type: string
 *                     documentation:
 *                       type: string
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 */
router.get('/api', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Startup Research Platform API',
      version: '1.0.0',
      description: 'AI-powered startup research platform based on Manny\'s analysis framework',
      documentation: '/api-docs',
      endpoints: {
        auth: '/api/auth',
        companies: '/api/companies',
        research: '/api/research',
        analysis: '/api/analysis',
        cards: '/api/cards',
        questions: '/api/questions',
        founders: '/api/founders',
        health: '/health'
      },
      timestamp: new Date().toISOString()
    }
  });
});

export default router;