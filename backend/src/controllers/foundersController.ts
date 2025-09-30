import { Request, Response } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * @swagger
 * tags:
 *   name: Founders
 *   description: Founder information management
 */

/**
 * @swagger
 * /api/founders/{companyId}:
 *   get:
 *     summary: Get founders for a company
 *     tags: [Founders]
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Founders retrieved successfully
 */
export const getFoundersByCompany = async (req: Request, res: Response): Promise<void> => {
  try {
    const { companyId } = req.params;

    // Check if company exists
    const company = await db('companies')
      .where('id', companyId)
      .first();

    if (!company) {
      res.status(404).json({
        success: false,
        error: 'Company not found'
      });
      return;
    }

    const founders = await db('founders')
      .where('company_id', companyId)
      .orderBy('created_at', 'asc');

    res.json({
      success: true,
      data: founders
    });
  } catch (error) {
    logger.error('Error getting founders:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get founders'
    });
  }
};

/**
 * @swagger
 * /api/founders/{founderId}:
 *   get:
 *     summary: Get founder details
 *     tags: [Founders]
 *     parameters:
 *       - in: path
 *         name: founderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Founder details retrieved successfully
 */
export const getFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { founderId } = req.params;

    const founder = await db('founders')
      .select('founders.*', 'companies.name as company_name')
      .leftJoin('companies', 'founders.company_id', 'companies.id')
      .where('founders.id', founderId)
      .first();

    if (!founder) {
      res.status(404).json({
        success: false,
        error: 'Founder not found'
      });
      return;
    }

    res.json({
      success: true,
      data: founder
    });
  } catch (error) {
    logger.error('Error getting founder:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get founder'
    });
  }
};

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
 */
export const createFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { company_id, name, title, background, linkedin_url, image_url } = req.body;

    if (!company_id || !name) {
      res.status(400).json({
        success: false,
        error: 'Company ID and name are required'
      });
      return;
    }

    // Check if company exists
    const company = await db('companies')
      .where('id', company_id)
      .first();

    if (!company) {
      res.status(404).json({
        success: false,
        error: 'Company not found'
      });
      return;
    }

    const founderId = uuidv4();
    const founder = {
      id: founderId,
      company_id,
      name,
      title: title || null,
      background: background || null,
      linkedin_url: linkedin_url || null,
      image_url: image_url || null,
      created_at: new Date()
    };

    await db('founders').insert(founder);

    logger.info(`Founder created: ${founderId} for company ${company_id}`);

    res.status(201).json({
      success: true,
      data: founder
    });
  } catch (error) {
    logger.error('Error creating founder:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create founder'
    });
  }
};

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
 */
export const updateFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { founderId } = req.params;
    const { name, title, background, linkedin_url, image_url } = req.body;

    const founder = await db('founders')
      .where('id', founderId)
      .first();

    if (!founder) {
      res.status(404).json({
        success: false,
        error: 'Founder not found'
      });
      return;
    }

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (title !== undefined) updates.title = title;
    if (background !== undefined) updates.background = background;
    if (linkedin_url !== undefined) updates.linkedin_url = linkedin_url;
    if (image_url !== undefined) updates.image_url = image_url;

    await db('founders').where('id', founderId).update(updates);

    const updatedFounder = await db('founders')
      .where('id', founderId)
      .first();

    logger.info(`Founder updated: ${founderId}`);

    res.json({
      success: true,
      data: updatedFounder
    });
  } catch (error) {
    logger.error('Error updating founder:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update founder'
    });
  }
};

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
 *     responses:
 *       200:
 *         description: Founder deleted successfully
 */
export const deleteFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { founderId } = req.params;

    const founder = await db('founders')
      .where('id', founderId)
      .first();

    if (!founder) {
      res.status(404).json({
        success: false,
        error: 'Founder not found'
      });
      return;
    }

    await db('founders').where('id', founderId).del();

    logger.info(`Founder deleted: ${founderId}`);

    res.json({
      success: true,
      message: 'Founder deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting founder:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete founder'
    });
  }
};