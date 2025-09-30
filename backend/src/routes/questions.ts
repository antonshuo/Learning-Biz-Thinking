import express from 'express';
import { validateRequest } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import { z } from 'zod';
import {
  getQuestionTemplates,
  getCategories,
  getAngelaQuestions
} from '../controllers/questionsController';

const router = express.Router();

// Validation schemas
const angelaQuestionsSchema = z.object({
  body: z.object({
    context: z.string().min(1, 'Context is required'),
    question_type: z.enum(['why', 'is_it_true']).optional()
  })
});

/**
 * @swagger
 * /api/questions/templates:
 *   get:
 *     summary: Get question templates by category
 *     tags: [Questions]
 *     description: Retrieve framework question templates, optionally filtered by category
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [what, why, how, who, where, when, all]
 *         description: Filter by framework category (default returns all)
 *     responses:
 *       200:
 *         description: Question templates retrieved successfully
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
 *                     templates:
 *                       type: object
 *                       description: Templates grouped by category
 *                     total:
 *                       type: number
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/templates', getQuestionTemplates);

/**
 * @swagger
 * /api/questions/categories:
 *   get:
 *     summary: Get all framework categories
 *     tags: [Questions]
 *     description: Retrieve all available framework categories with question counts
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       description:
 *                         type: string
 *                       icon:
 *                         type: string
 *                       question_count:
 *                         type: number
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/categories', getCategories);

/**
 * @swagger
 * /api/questions/angela:
 *   post:
 *     summary: Generate Angela-style follow-up questions
 *     tags: [Questions]
 *     security:
 *       - BearerAuth: []
 *     description: Generate critical thinking follow-up questions based on context
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - context
 *             properties:
 *               context:
 *                 type: string
 *                 description: The current answer or context to generate questions for
 *               question_type:
 *                 type: string
 *                 enum: [why, is_it_true]
 *                 default: why
 *                 description: Type of Angela question (why = deep reasoning, is_it_true = fact checking)
 *     responses:
 *       200:
 *         description: Follow-up questions generated successfully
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
 *                     questions:
 *                       type: array
 *                       items:
 *                         type: string
 *                     type:
 *                       type: string
 *                     context_length:
 *                       type: number
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.post('/angela', requireAuth, validateRequest(angelaQuestionsSchema), getAngelaQuestions);

export default router;