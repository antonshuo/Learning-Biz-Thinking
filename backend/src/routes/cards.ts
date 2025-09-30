import express from 'express';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { z } from 'zod';
import {
  createCard,
  getCard,
  listCards,
  updateCard,
  deleteCard,
  batchUpdateCards
} from '../controllers/cardsController';

const router = express.Router();

// Validation schemas
const createCardSchema = z.object({
  body: z.object({
    session_id: z.string().uuid('Invalid session ID format'),
    type: z.enum(['company_info', 'question', 'answer', 'user_note', 'ai_insight']),
    title: z.string().min(1, 'Title is required'),
    content: z.record(z.any()).optional(),
    position: z.object({
      x: z.number(),
      y: z.number()
    }).optional(),
    framework_category: z.enum(['what', 'why', 'how', 'who', 'where', 'when']).optional()
  })
});

const updateCardSchema = z.object({
  params: z.object({
    cardId: z.string().uuid('Invalid card ID format')
  }),
  body: z.object({
    title: z.string().optional(),
    content: z.record(z.any()).optional(),
    position: z.object({
      x: z.number(),
      y: z.number()
    }).optional(),
    framework_category: z.enum(['what', 'why', 'how', 'who', 'where', 'when']).optional()
  })
});

const cardIdSchema = z.object({
  params: z.object({
    cardId: z.string().uuid('Invalid card ID format')
  })
});

const batchUpdateSchema = z.object({
  body: z.object({
    updates: z.array(
      z.object({
        card_id: z.string().uuid('Invalid card ID format'),
        position: z.object({
          x: z.number(),
          y: z.number()
        })
      })
    ).min(1, 'At least one update is required')
  })
});

// All routes require authentication
router.use(requireAuth);

/**
 * @swagger
 * /api/cards:
 *   post:
 *     summary: Create a new card in the whiteboard
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - session_id
 *               - type
 *               - title
 *             properties:
 *               session_id:
 *                 type: string
 *                 format: uuid
 *               type:
 *                 type: string
 *                 enum: [company_info, question, answer, user_note, ai_insight]
 *               title:
 *                 type: string
 *               content:
 *                 type: object
 *               position:
 *                 type: object
 *                 properties:
 *                   x:
 *                     type: number
 *                   y:
 *                     type: number
 *               framework_category:
 *                 type: string
 *                 enum: [what, why, how, who, where, when]
 *     responses:
 *       201:
 *         description: Card created successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.post('/', validateRequest(createCardSchema), createCard);

/**
 * @swagger
 * /api/cards:
 *   get:
 *     summary: List cards for a session
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: session_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [company_info, question, answer, user_note, ai_insight]
 *       - in: query
 *         name: framework_category
 *         schema:
 *           type: string
 *           enum: [what, why, how, who, where, when]
 *     responses:
 *       200:
 *         description: Cards retrieved successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/', listCards);

/**
 * @swagger
 * /api/cards/{cardId}:
 *   get:
 *     summary: Get details of a specific card
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Card details retrieved successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/:cardId', validateRequest(cardIdSchema), getCard);

/**
 * @swagger
 * /api/cards/{cardId}:
 *   put:
 *     summary: Update a card
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: object
 *               position:
 *                 type: object
 *                 properties:
 *                   x:
 *                     type: number
 *                   y:
 *                     type: number
 *               framework_category:
 *                 type: string
 *                 enum: [what, why, how, who, where, when]
 *     responses:
 *       200:
 *         description: Card updated successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.put('/:cardId', validateRequest(updateCardSchema), updateCard);

/**
 * @swagger
 * /api/cards/{cardId}:
 *   delete:
 *     summary: Delete a card
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Card deleted successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.delete('/:cardId', validateRequest(cardIdSchema), deleteCard);

/**
 * @swagger
 * /api/cards/batch:
 *   put:
 *     summary: Batch update card positions (for drag and drop operations)
 *     tags: [Cards]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - updates
 *             properties:
 *               updates:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     card_id:
 *                       type: string
 *                       format: uuid
 *                     position:
 *                       type: object
 *                       properties:
 *                         x:
 *                           type: number
 *                         y:
 *                           type: number
 *     responses:
 *       200:
 *         description: Cards updated successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.put('/batch', validateRequest(batchUpdateSchema), batchUpdateCards);

export default router;