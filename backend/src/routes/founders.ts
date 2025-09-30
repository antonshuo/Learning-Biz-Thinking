import express from 'express';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { z } from 'zod';
import {
  getFoundersByCompany,
  getFounder,
  createFounder,
  updateFounder,
  deleteFounder
} from '../controllers/foundersController';

const router = express.Router();

// Validation schemas
const createFounderSchema = z.object({
  body: z.object({
    company_id: z.string().uuid('Invalid company ID format'),
    name: z.string().min(1, 'Name is required'),
    title: z.string().optional(),
    background: z.string().optional(),
    linkedin_url: z.string().url('Invalid LinkedIn URL').optional().or(z.literal('')),
    image_url: z.string().url('Invalid image URL').optional().or(z.literal(''))
  })
});

const updateFounderSchema = z.object({
  params: z.object({
    founderId: z.string().uuid('Invalid founder ID format')
  }),
  body: z.object({
    name: z.string().optional(),
    title: z.string().optional(),
    background: z.string().optional(),
    linkedin_url: z.string().url('Invalid LinkedIn URL').optional().or(z.literal('')),
    image_url: z.string().url('Invalid image URL').optional().or(z.literal(''))
  })
});

const founderIdSchema = z.object({
  params: z.object({
    founderId: z.string().uuid('Invalid founder ID format')
  })
});

const companyIdSchema = z.object({
  params: z.object({
    companyId: z.string().uuid('Invalid company ID format')
  })
});

/**
 * @swagger
 * /api/founders/company/{companyId}:
 *   get:
 *     summary: Get all founders for a company
 *     tags: [Founders]
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Founders retrieved successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 */
router.get('/company/:companyId', validateRequest(companyIdSchema), getFoundersByCompany);

/**
 * @swagger
 * /api/founders/{founderId}:
 *   get:
 *     summary: Get details of a specific founder
 *     tags: [Founders]
 *     parameters:
 *       - in: path
 *         name: founderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Founder ID
 *     responses:
 *       200:
 *         description: Founder details retrieved successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 */
router.get('/:founderId', validateRequest(founderIdSchema), getFounder);

/**
 * @swagger
 * /api/founders:
 *   post:
 *     summary: Create a new founder
 *     tags: [Founders]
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
 *               - name
 *             properties:
 *               company_id:
 *                 type: string
 *                 format: uuid
 *               name:
 *                 type: string
 *               title:
 *                 type: string
 *               background:
 *                 type: string
 *               linkedin_url:
 *                 type: string
 *               image_url:
 *                 type: string
 *     responses:
 *       201:
 *         description: Founder created successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.post('/', requireAuth, validateRequest(createFounderSchema), createFounder);

/**
 * @swagger
 * /api/founders/{founderId}:
 *   put:
 *     summary: Update founder information
 *     tags: [Founders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: founderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Founder ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               title:
 *                 type: string
 *               background:
 *                 type: string
 *               linkedin_url:
 *                 type: string
 *               image_url:
 *                 type: string
 *     responses:
 *       200:
 *         description: Founder updated successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.put('/:founderId', requireAuth, validateRequest(updateFounderSchema), updateFounder);

/**
 * @swagger
 * /api/founders/{founderId}:
 *   delete:
 *     summary: Delete a founder
 *     tags: [Founders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: founderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Founder ID
 *     responses:
 *       200:
 *         description: Founder deleted successfully
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.delete('/:founderId', requireAuth, validateRequest(founderIdSchema), deleteFounder);

export default router;