import express from 'express';
import { researchController } from '../controllers/researchController';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateRequest, validateParams } from '../middleware/validation';
import { researchSchemas, commonSchemas } from '../middleware/validation';
import { rateLimiters } from '../middleware/rateLimit';
import Joi from 'joi';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     ResearchRequest:
 *       type: object
 *       required:
 *         - session_id
 *         - company_id
 *       properties:
 *         session_id:
 *           type: string
 *           format: uuid
 *         question_id:
 *           type: string
 *           format: uuid
 *         company_id:
 *           type: string
 *           format: uuid
 *         custom_question:
 *           type: string
 *         research_depth:
 *           type: string
 *           enum: [basic, deep]
 *           default: basic
 *         sources:
 *           type: object
 *           properties:
 *             web_search:
 *               type: boolean
 *               default: true
 *             company_website:
 *               type: boolean
 *               default: true
 *             news_apis:
 *               type: boolean
 *               default: true
 *             financial_data:
 *               type: boolean
 *               default: false
 *             social_media:
 *               type: boolean
 *               default: false
 *
 *     ResearchResult:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         query_id:
 *           type: string
 *           format: uuid
 *         answer:
 *           type: string
 *         executive_summary:
 *           type: string
 *         structured_data:
 *           type: object
 *         key_insights:
 *           type: array
 *           items:
 *             type: string
 *         sources:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Source'
 *         confidence:
 *           type: number
 *           minimum: 0
 *           maximum: 1
 *         follow_up_questions:
 *           type: array
 *           items:
 *             type: string
 *         related_topics:
 *           type: array
 *           items:
 *             type: string
 *         metadata:
 *           type: object
 *         created_at:
 *           type: string
 *           format: date-time
 *
 *     Source:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *         url:
 *           type: string
 *           format: uri
 *         description:
 *           type: string
 *         source_type:
 *           type: string
 *           enum: [website, news, report, social, financial]
 *         published_date:
 *           type: string
 *           format: date-time
 *         credibility_score:
 *           type: number
 *           minimum: 0
 *           maximum: 1
 *
 *     ResearchQuery:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         session_id:
 *           type: string
 *           format: uuid
 *         user_id:
 *           type: string
 *           format: uuid
 *         question_id:
 *           type: string
 *           format: uuid
 *         company_id:
 *           type: string
 *           format: uuid
 *         custom_question:
 *           type: string
 *         parent_query_id:
 *           type: string
 *           format: uuid
 *         status:
 *           type: string
 *           enum: [pending, in_progress, completed, failed]
 *         sources_config:
 *           type: object
 *         started_at:
 *           type: string
 *           format: date-time
 *         completed_at:
 *           type: string
 *           format: date-time
 *         processing_time_seconds:
 *           type: integer
 *         error_message:
 *           type: string
 *         created_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /research/investigate:
 *   post:
 *     summary: Start AI research investigation
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResearchRequest'
 *     responses:
 *       200:
 *         description: Research investigation started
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
 *                     query_id:
 *                       type: string
 *                       format: uuid
 *                     status:
 *                       type: string
 *                     estimated_time:
 *                       type: string
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Session access denied
 *       404:
 *         description: Company or question not found
 *       429:
 *         description: Rate limit exceeded
 */
router.post('/investigate',
  requireAuth,
  rateLimiters.research,
  validateRequest(researchSchemas.investigate),
  researchController.investigate
);

/**
 * @swagger
 * /research/status/{queryId}:
 *   get:
 *     summary: Get research query status
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: queryId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Research query ID
 *     responses:
 *       200:
 *         description: Research status retrieved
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
 *                     query:
 *                       $ref: '#/components/schemas/ResearchQuery'
 *                     progress:
 *                       type: object
 *                       properties:
 *                         stage:
 *                           type: string
 *                         progress:
 *                           type: number
 *                         message:
 *                           type: string
 *       404:
 *         description: Research query not found
 */
router.get('/status/:queryId',
  requireAuth,
  validateParams(researchSchemas.params),
  researchController.getResearchStatus
);

/**
 * @swagger
 * /research/results/{queryId}:
 *   get:
 *     summary: Get research results
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: queryId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Research query ID
 *     responses:
 *       200:
 *         description: Research results retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/ResearchResult'
 *       202:
 *         description: Research still in progress
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 error:
 *                   type: string
 *                 details:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                     progress:
 *                       type: object
 *       404:
 *         description: Research query or result not found
 *       500:
 *         description: Research failed
 */
router.get('/results/:queryId',
  requireAuth,
  validateParams(researchSchemas.params),
  researchController.getResearchResults
);

/**
 * @swagger
 * /research/follow-up:
 *   post:
 *     summary: Start follow-up research investigation
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - parent_query_id
 *               - follow_up_question
 *             properties:
 *               parent_query_id:
 *                 type: string
 *                 format: uuid
 *               follow_up_question:
 *                 type: string
 *     responses:
 *       200:
 *         description: Follow-up research started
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
 *                     query_id:
 *                       type: string
 *                       format: uuid
 *                     status:
 *                       type: string
 *                     parent_query_id:
 *                       type: string
 *                       format: uuid
 *       400:
 *         description: Parent query not completed
 *       403:
 *         description: Parent query access denied
 *       404:
 *         description: Parent query not found
 */
router.post('/follow-up',
  requireAuth,
  rateLimiters.research,
  validateRequest(researchSchemas.followUp),
  researchController.followUpQuestion
);

/**
 * @swagger
 * /research/session/{sessionId}/history:
 *   get:
 *     summary: Get research history for a session
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Analysis session ID
 *     responses:
 *       200:
 *         description: Research history retrieved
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
 *                       query:
 *                         $ref: '#/components/schemas/ResearchQuery'
 *                       result:
 *                         $ref: '#/components/schemas/ResearchResult'
 *       403:
 *         description: Session access denied
 *       404:
 *         description: Session not found
 */
const sessionHistoryParamsSchema = Joi.object({
  sessionId: commonSchemas.uuid.required()
});

router.get('/session/:sessionId/history',
  requireAuth,
  validateParams(sessionHistoryParamsSchema),
  researchController.getSessionResearchHistory
);

/**
 * @swagger
 * /research/queue/stats:
 *   get:
 *     summary: Get research queue statistics (Admin only)
 *     tags: [Research]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Queue statistics retrieved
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
 *                     waiting:
 *                       type: integer
 *                     active:
 *                       type: integer
 *                     completed:
 *                       type: integer
 *                     failed:
 *                       type: integer
 *       403:
 *         description: Admin access required
 */
router.get('/queue/stats',
  requireAuth,
  requireRole(['admin']),
  researchController.getQueueStats
);

export default router;