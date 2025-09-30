import { Request, Response } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';

/**
 * @swagger
 * tags:
 *   name: Questions
 *   description: Framework question templates management
 */

/**
 * @swagger
 * /api/questions/templates:
 *   get:
 *     summary: Get question templates by category
 *     tags: [Questions]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [what, why, how, who, where, when, all]
 *         description: Filter by framework category
 *     responses:
 *       200:
 *         description: Question templates retrieved successfully
 */
export const getQuestionTemplates = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category } = req.query;

    let query = db('question_templates')
      .where('is_active', true)
      .orderBy('order_index', 'asc');

    if (category && category !== 'all') {
      query = query.where('category', category);
    }

    const templates = await query;

    // Group by category
    const groupedTemplates = templates.reduce((acc: any, template: any) => {
      if (!acc[template.category]) {
        acc[template.category] = [];
      }
      acc[template.category].push(template);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        templates: groupedTemplates,
        total: templates.length
      }
    });
  } catch (error) {
    logger.error('Error getting question templates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get question templates'
    });
  }
};

/**
 * @swagger
 * /api/questions/categories:
 *   get:
 *     summary: Get all framework categories with question counts
 *     tags: [Questions]
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
 */
export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await db('question_templates')
      .select('category')
      .count('* as question_count')
      .where('is_active', true)
      .groupBy('category')
      .orderBy('category', 'asc');

    const categoryInfo = [
      {
        id: 'what',
        name: 'What (是什麼)',
        description: '了解公司的產品、服務和市場定位',
        icon: '🎯'
      },
      {
        id: 'why',
        name: 'Why (為什麼)',
        description: '探索市場機會、發展潛力和商業模式',
        icon: '💡'
      },
      {
        id: 'how',
        name: 'How (如何做)',
        description: '分析成長策略、市場進入和轉型歷程',
        icon: '🚀'
      },
      {
        id: 'who',
        name: 'Who (是誰)',
        description: '研究創辦人背景和團隊經歷',
        icon: '👥'
      },
      {
        id: 'where',
        name: 'Where (在哪裡)',
        description: '了解市場地理位置和擴張策略',
        icon: '🌍'
      },
      {
        id: 'when',
        name: 'When (什麼時候)',
        description: '追蹤重要時間節點和發展歷程',
        icon: '📅'
      }
    ];

    const enrichedCategories = categoryInfo.map(info => {
      const categoryData = categories.find(c => c.category === info.id);
      return {
        ...info,
        question_count: categoryData?.question_count || 0
      };
    });

    res.json({
      success: true,
      data: enrichedCategories
    });
  } catch (error) {
    logger.error('Error getting categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get categories'
    });
  }
};

/**
 * @swagger
 * /api/questions/angela:
 *   post:
 *     summary: Get Angela-style follow-up questions
 *     tags: [Questions]
 *     security:
 *       - BearerAuth: []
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
 *                 description: The current answer or context
 *               question_type:
 *                 type: string
 *                 enum: [why, is_it_true]
 *                 description: Type of Angela question
 *     responses:
 *       200:
 *         description: Follow-up questions generated successfully
 */
export const getAngelaQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { context, question_type = 'why' } = req.body;

    if (!context) {
      res.status(400).json({
        success: false,
        error: 'Context is required'
      });
      return;
    }

    // Generate Angela-style questions based on type
    let questions: string[] = [];

    if (question_type === 'why') {
      questions = [
        '為什麼會這樣？背後的根本原因是什麼？',
        '這個決策的動機是什麼？',
        '為什麼這個策略能夠成功？',
        '為什麼市場會有這樣的需求？',
        '為什麼他們選擇這個時間點進入？'
      ];
    } else if (question_type === 'is_it_true') {
      questions = [
        '這個資訊的來源可靠嗎？',
        '有其他證據支持這個說法嗎？',
        '是否有反例或不同的觀點？',
        '這個結論是否經過充分驗證？',
        '還有其他可能的解釋嗎？'
      ];
    }

    logger.info(`Generated ${questions.length} Angela questions`);

    res.json({
      success: true,
      data: {
        questions,
        type: question_type,
        context_length: context.length
      }
    });
  } catch (error) {
    logger.error('Error generating Angela questions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate Angela questions'
    });
  }
};