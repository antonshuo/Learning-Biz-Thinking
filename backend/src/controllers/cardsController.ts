import { Request, Response } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * @swagger
 * tags:
 *   name: Cards
 *   description: Whiteboard card management endpoints
 */

/**
 * @swagger
 * /api/cards:
 *   post:
 *     summary: Create a new card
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
 */
export const createCard = async (req: Request, res: Response): Promise<void> => {
  try {
    const { session_id, type, title, content, position, framework_category } = req.body;
    const userId = (req as any).user?.id;

    // Verify session exists and belongs to user
    const session = await db('analysis_sessions')
      .where('id', session_id)
      .where('user_id', userId)
      .first();

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Session not found or access denied'
      });
      return;
    }

    const cardId = uuidv4();
    const card = {
      id: cardId,
      session_id,
      type,
      title,
      content: JSON.stringify(content || {}),
      position: JSON.stringify(position || { x: 0, y: 0 }),
      framework_category: framework_category || null,
      created_by: 'user',
      created_at: new Date()
    };

    await db('cards').insert(card);

    // Update session timestamp
    await db('analysis_sessions')
      .where('id', session_id)
      .update({ updated_at: new Date() });

    logger.info(`Card created: ${cardId} in session ${session_id}`);

    res.status(201).json({
      success: true,
      data: {
        ...card,
        content: JSON.parse(card.content),
        position: JSON.parse(card.position)
      }
    });
  } catch (error) {
    logger.error('Error creating card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create card'
    });
  }
};

/**
 * @swagger
 * /api/cards/{cardId}:
 *   get:
 *     summary: Get card details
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
 */
export const getCard = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cardId } = req.params;
    const userId = (req as any).user?.id;

    const card = await db('cards')
      .select('cards.*')
      .leftJoin('analysis_sessions', 'cards.session_id', 'analysis_sessions.id')
      .where('cards.id', cardId)
      .where('analysis_sessions.user_id', userId)
      .first();

    if (!card) {
      res.status(404).json({
        success: false,
        error: 'Card not found'
      });
      return;
    }

    res.json({
      success: true,
      data: {
        ...card,
        content: JSON.parse(card.content || '{}'),
        position: JSON.parse(card.position || '{}')
      }
    });
  } catch (error) {
    logger.error('Error getting card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get card'
    });
  }
};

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
 *       - in: query
 *         name: framework_category
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cards retrieved successfully
 */
export const listCards = async (req: Request, res: Response): Promise<void> => {
  try {
    const { session_id, type, framework_category } = req.query;
    const userId = (req as any).user?.id;

    if (!session_id) {
      res.status(400).json({
        success: false,
        error: 'Session ID is required'
      });
      return;
    }

    // Verify session belongs to user
    const session = await db('analysis_sessions')
      .where('id', session_id)
      .where('user_id', userId)
      .first();

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Session not found or access denied'
      });
      return;
    }

    let query = db('cards').where('session_id', session_id);

    if (type) {
      query = query.where('type', type);
    }

    if (framework_category) {
      query = query.where('framework_category', framework_category);
    }

    const cards = await query.orderBy('created_at', 'asc');

    const parsedCards = cards.map(card => ({
      ...card,
      content: JSON.parse(card.content || '{}'),
      position: JSON.parse(card.position || '{}')
    }));

    res.json({
      success: true,
      data: parsedCards
    });
  } catch (error) {
    logger.error('Error listing cards:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list cards'
    });
  }
};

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
 *               framework_category:
 *                 type: string
 *     responses:
 *       200:
 *         description: Card updated successfully
 */
export const updateCard = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cardId } = req.params;
    const { title, content, position, framework_category } = req.body;
    const userId = (req as any).user?.id;

    // Verify card exists and user has access
    const card = await db('cards')
      .select('cards.*')
      .leftJoin('analysis_sessions', 'cards.session_id', 'analysis_sessions.id')
      .where('cards.id', cardId)
      .where('analysis_sessions.user_id', userId)
      .first();

    if (!card) {
      res.status(404).json({
        success: false,
        error: 'Card not found or access denied'
      });
      return;
    }

    const updates: any = {};
    if (title !== undefined) updates.title = title;
    if (content !== undefined) updates.content = JSON.stringify(content);
    if (position !== undefined) updates.position = JSON.stringify(position);
    if (framework_category !== undefined) updates.framework_category = framework_category;

    await db('cards').where('id', cardId).update(updates);

    // Update session timestamp
    await db('analysis_sessions')
      .where('id', card.session_id)
      .update({ updated_at: new Date() });

    const updatedCard = await db('cards').where('id', cardId).first();

    logger.info(`Card updated: ${cardId}`);

    res.json({
      success: true,
      data: {
        ...updatedCard,
        content: JSON.parse(updatedCard.content || '{}'),
        position: JSON.parse(updatedCard.position || '{}')
      }
    });
  } catch (error) {
    logger.error('Error updating card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update card'
    });
  }
};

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
 */
export const deleteCard = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cardId } = req.params;
    const userId = (req as any).user?.id;

    // Verify card exists and user has access
    const card = await db('cards')
      .select('cards.*')
      .leftJoin('analysis_sessions', 'cards.session_id', 'analysis_sessions.id')
      .where('cards.id', cardId)
      .where('analysis_sessions.user_id', userId)
      .first();

    if (!card) {
      res.status(404).json({
        success: false,
        error: 'Card not found or access denied'
      });
      return;
    }

    await db('cards').where('id', cardId).del();

    // Update session timestamp
    await db('analysis_sessions')
      .where('id', card.session_id)
      .update({ updated_at: new Date() });

    logger.info(`Card deleted: ${cardId}`);

    res.json({
      success: true,
      message: 'Card deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting card:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete card'
    });
  }
};

/**
 * @swagger
 * /api/cards/batch:
 *   put:
 *     summary: Batch update card positions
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
 */
export const batchUpdateCards = async (req: Request, res: Response): Promise<void> => {
  try {
    const { updates } = req.body;
    const userId = (req as any).user?.id;

    if (!Array.isArray(updates) || updates.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Updates array is required'
      });
      return;
    }

    // Verify all cards belong to user's sessions
    const cardIds = updates.map(u => u.card_id);
    const cards = await db('cards')
      .select('cards.id', 'cards.session_id')
      .leftJoin('analysis_sessions', 'cards.session_id', 'analysis_sessions.id')
      .whereIn('cards.id', cardIds)
      .where('analysis_sessions.user_id', userId);

    if (cards.length !== cardIds.length) {
      res.status(404).json({
        success: false,
        error: 'Some cards not found or access denied'
      });
      return;
    }

    // Update each card
    await Promise.all(
      updates.map(update =>
        db('cards')
          .where('id', update.card_id)
          .update({ position: JSON.stringify(update.position) })
      )
    );

    // Update session timestamps
    const sessionIds = [...new Set(cards.map(c => c.session_id))];
    await Promise.all(
      sessionIds.map(sessionId =>
        db('analysis_sessions')
          .where('id', sessionId)
          .update({ updated_at: new Date() })
      )
    );

    logger.info(`Batch updated ${updates.length} cards`);

    res.json({
      success: true,
      message: `${updates.length} cards updated successfully`
    });
  } catch (error) {
    logger.error('Error batch updating cards:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to batch update cards'
    });
  }
};