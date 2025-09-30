import express from 'express';
import { companyController } from '../controllers/companyController';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { validateRequest, validateParams, validateQuery } from '../middleware/validation';
import { companySchemas } from '../middleware/validation';
import { rateLimiters } from '../middleware/rateLimit';
import Joi from 'joi';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Company:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         industry:
 *           type: string
 *         founded_year:
 *           type: integer
 *         website:
 *           type: string
 *           format: uri
 *         logo_url:
 *           type: string
 *           format: uri
 *         headquarters:
 *           type: string
 *         employee_count:
 *           type: integer
 *         ticker_symbol:
 *           type: string
 *         company_stage:
 *           type: string
 *           enum: [pre_seed, seed, series_a, series_b, series_c, series_d, ipo, acquired]
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *         social_links:
 *           type: object
 *         metadata:
 *           type: object
 *         is_active:
 *           type: boolean
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *
 *     FundingRound:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         company_id:
 *           type: string
 *           format: uuid
 *         round_type:
 *           type: string
 *           enum: [pre_seed, seed, series_a, series_b, series_c, series_d, ipo, acquisition]
 *         amount:
 *           type: integer
 *           description: Amount in cents
 *         currency:
 *           type: string
 *         funding_date:
 *           type: string
 *           format: date
 *         investors:
 *           type: array
 *           items:
 *             type: string
 *         lead_investor:
 *           type: string
 *         announcement_url:
 *           type: string
 *           format: uri
 *
 *     Founder:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         company_id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         title:
 *           type: string
 *         bio:
 *           type: string
 *         linkedin_url:
 *           type: string
 *           format: uri
 *         twitter_url:
 *           type: string
 *           format: uri
 *         image_url:
 *           type: string
 *           format: uri
 *         previous_experience:
 *           type: array
 *         education:
 *           type: array
 *         is_current:
 *           type: boolean
 *         order_index:
 *           type: integer
 */

/**
 * @swagger
 * /companies/search:
 *   post:
 *     summary: Search companies with filters
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               industry:
 *                 type: string
 *                 description: Industry filter
 *               funding_stage:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [pre_seed, seed, series_a, series_b, series_c, series_d, ipo, acquired]
 *               founded_after:
 *                 type: integer
 *                 description: Founded after year
 *               founded_before:
 *                 type: integer
 *                 description: Founded before year
 *               employee_count_min:
 *                 type: integer
 *               employee_count_max:
 *                 type: integer
 *               headquarters:
 *                 type: array
 *                 items:
 *                   type: string
 *               limit:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 default: 10
 *               offset:
 *                 type: integer
 *                 minimum: 0
 *                 default: 0
 *     responses:
 *       200:
 *         description: Companies search results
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
 *                     companies:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Company'
 *                     total:
 *                       type: integer
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         limit:
 *                           type: integer
 *                         offset:
 *                           type: integer
 *                         hasMore:
 *                           type: boolean
 *       401:
 *         description: Authentication required
 *       429:
 *         description: Rate limit exceeded
 */
router.post('/search',
  optionalAuth,
  rateLimiters.search,
  validateRequest(companySchemas.search),
  companyController.searchCompanies
);

/**
 * @swagger
 * /companies/{id}:
 *   get:
 *     summary: Get company by ID
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Company'
 *       404:
 *         description: Company not found
 *       401:
 *         description: Authentication required
 */
router.get('/:id',
  requireAuth,
  validateParams(companySchemas.params),
  companyController.getCompany
);

/**
 * @swagger
 * /companies/{id}/funding:
 *   get:
 *     summary: Get company funding history
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company funding rounds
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
 *                     $ref: '#/components/schemas/FundingRound'
 *       404:
 *         description: Company not found
 */
router.get('/:id/funding',
  requireAuth,
  validateParams(companySchemas.params),
  companyController.getFundingHistory
);

/**
 * @swagger
 * /companies/{id}/founders:
 *   get:
 *     summary: Get company founders
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company founders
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
 *                     $ref: '#/components/schemas/Founder'
 *       404:
 *         description: Company not found
 */
router.get('/:id/founders',
  requireAuth,
  validateParams(companySchemas.params),
  companyController.getFounders
);

/**
 * @swagger
 * /companies/recommendations:
 *   get:
 *     summary: Get personalized company recommendations
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: industry
 *         schema:
 *           type: string
 *         description: Filter by industry
 *       - in: query
 *         name: company_id
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Base company for similar recommendations
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 5
 *         description: Number of recommendations
 *     responses:
 *       200:
 *         description: Company recommendations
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
 *                     $ref: '#/components/schemas/Company'
 */
const recommendationsQuerySchema = Joi.object({
  industry: Joi.string().optional(),
  company_id: Joi.string().uuid().optional(),
  limit: Joi.number().integer().min(1).max(20).default(5)
});

router.get('/recommendations',
  requireAuth,
  validateQuery(recommendationsQuerySchema),
  companyController.getRecommendations
);

/**
 * @swagger
 * /companies/industry/{industry}:
 *   get:
 *     summary: Get companies by industry
 *     tags: [Companies]
 *     parameters:
 *       - in: path
 *         name: industry
 *         required: true
 *         schema:
 *           type: string
 *         description: Industry name
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       200:
 *         description: Companies in the specified industry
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
 *                     $ref: '#/components/schemas/Company'
 */
const industryParamsSchema = Joi.object({
  industry: Joi.string().required()
});

const industryQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(50).default(20),
  offset: Joi.number().integer().min(0).default(0)
});

router.get('/industry/:industry',
  optionalAuth, // Allow unauthenticated access for public industry browsing
  validateParams(industryParamsSchema),
  validateQuery(industryQuerySchema),
  companyController.getCompaniesByIndustry
);

export default router;