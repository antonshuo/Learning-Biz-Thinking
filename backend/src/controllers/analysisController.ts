import { Request, Response } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * @swagger
 * tags:
 *   name: Analysis
 *   description: Analysis session management endpoints
 */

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
 *               industry:
 *                 type: string
 *     responses:
 *       201:
 *         description: Session created successfully
 *       400:
 *         description: Invalid request
 */
export const createSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { company_id, industry } = req.body;
    const userId = (req as any).user?.id;

    if (!company_id) {
      res.status(400).json({
        success: false,
        error: 'Company ID is required'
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

    const sessionId = uuidv4();
    const session = {
      id: sessionId,
      user_id: userId,
      company_id,
      industry: industry || company.industry,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db('analysis_sessions').insert(session);

    logger.info(`Analysis session created: ${sessionId} for company ${company_id}`);

    res.status(201).json({
      success: true,
      data: session
    });
  } catch (error) {
    logger.error('Error creating analysis session:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create analysis session'
    });
  }
};

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   get:
 *     summary: Get analysis session details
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
 *     responses:
 *       200:
 *         description: Session details retrieved successfully
 *       404:
 *         description: Session not found
 */
export const getSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = (req as any).user?.id;

    const session = await db('analysis_sessions')
      .where('id', sessionId)
      .where('user_id', userId)
      .first();

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Session not found'
      });
      return;
    }

    // Get company details
    const company = await db('companies')
      .where('id', session.company_id)
      .first();

    // Get cards count
    const cardsCount = await db('cards')
      .where('session_id', sessionId)
      .count('* as count')
      .first();

    res.json({
      success: true,
      data: {
        ...session,
        company,
        cards_count: cardsCount?.count || 0
      }
    });
  } catch (error) {
    logger.error('Error getting analysis session:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get analysis session'
    });
  }
};

/**
 * @swagger
 * /api/analysis/sessions:
 *   get:
 *     summary: List user's analysis sessions
 *     tags: [Analysis]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Sessions retrieved successfully
 */
export const listSessions = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const sessions = await db('analysis_sessions')
      .select(
        'analysis_sessions.*',
        'companies.name as company_name',
        'companies.logo_url as company_logo',
        'companies.description as company_description'
      )
      .leftJoin('companies', 'analysis_sessions.company_id', 'companies.id')
      .where('analysis_sessions.user_id', userId)
      .orderBy('analysis_sessions.updated_at', 'desc')
      .limit(limit)
      .offset(offset);

    const totalCount = await db('analysis_sessions')
      .where('user_id', userId)
      .count('* as count')
      .first();

    res.json({
      success: true,
      data: {
        sessions,
        pagination: {
          page,
          limit,
          total: totalCount?.count || 0,
          total_pages: Math.ceil((totalCount?.count as number || 0) / limit)
        }
      }
    });
  } catch (error) {
    logger.error('Error listing analysis sessions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list analysis sessions'
    });
  }
};

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   put:
 *     summary: Update analysis session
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
 *         description: Session not found
 */
export const updateSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = (req as any).user?.id;
    const { industry } = req.body;

    const session = await db('analysis_sessions')
      .where('id', sessionId)
      .where('user_id', userId)
      .first();

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Session not found'
      });
      return;
    }

    await db('analysis_sessions')
      .where('id', sessionId)
      .update({
        industry,
        updated_at: new Date()
      });

    const updatedSession = await db('analysis_sessions')
      .where('id', sessionId)
      .first();

    logger.info(`Analysis session updated: ${sessionId}`);

    res.json({
      success: true,
      data: updatedSession
    });
  } catch (error) {
    logger.error('Error updating analysis session:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update analysis session'
    });
  }
};

/**
 * @swagger
 * /api/analysis/sessions/{sessionId}:
 *   delete:
 *     summary: Delete analysis session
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
 *     responses:
 *       200:
 *         description: Session deleted successfully
 *       404:
 *         description: Session not found
 */
export const deleteSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = (req as any).user?.id;

    const session = await db('analysis_sessions')
      .where('id', sessionId)
      .where('user_id', userId)
      .first();

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Session not found'
      });
      return;
    }

    // Delete all related cards
    await db('cards').where('session_id', sessionId).del();

    // Delete session
    await db('analysis_sessions').where('id', sessionId).del();

    logger.info(`Analysis session deleted: ${sessionId}`);

    res.json({
      success: true,
      message: 'Session deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting analysis session:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete analysis session'
    });
  }
};