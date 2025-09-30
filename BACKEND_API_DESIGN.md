# 後端API設計與控制器結構

## 🏗️ API 架構概覽

```
src/
├── controllers/         # API控制器
│   ├── authController.ts
│   ├── companyController.ts
│   ├── analysisController.ts
│   ├── cardController.ts
│   ├── researchController.ts
│   └── userController.ts
├── routes/             # 路由定義
│   ├── index.ts        # 主路由入口
│   ├── auth.ts
│   ├── companies.ts
│   ├── analysis.ts
│   ├── cards.ts
│   └── research.ts
├── middleware/         # 中間件
│   ├── auth.ts
│   ├── validation.ts
│   ├── rateLimit.ts
│   └── errorHandler.ts
├── services/          # 業務邏輯服務
│   ├── companyService.ts
│   ├── researchService.ts
│   ├── aiService.ts
│   └── dataService.ts
├── models/            # 資料庫模型
├── types/             # TypeScript類型定義
└── utils/             # 工具函數
```

## 🛣️ API 路由設計

### 1. 認證相關路由
```typescript
// src/routes/auth.ts
import express from 'express';
import { authController } from '../controllers/authController';
import { validateRequest } from '../middleware/validation';
import { loginSchema, registerSchema } from '../schemas/authSchemas';

const router = express.Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: 用戶註冊
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: 註冊成功
 */
router.post('/register', validateRequest(registerSchema), authController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: 用戶登入
 */
router.post('/login', validateRequest(loginSchema), authController.login);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: 用戶登出
 */
router.post('/logout', authController.logout);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: 刷新認證Token
 */
router.post('/refresh', authController.refreshToken);

export default router;
```

### 2. 公司搜尋相關路由
```typescript
// src/routes/companies.ts
import express from 'express';
import { companyController } from '../controllers/companyController';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { searchCompaniesSchema, getCompanySchema } from '../schemas/companySchemas';

const router = express.Router();

/**
 * @swagger
 * /companies/search:
 *   post:
 *     summary: 搜尋新創公司
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - industry
 *             properties:
 *               industry:
 *                 type: string
 *                 example: "fintech"
 *               funding_stage:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["series_b", "series_c"]
 *               limit:
 *                 type: integer
 *                 default: 10
 *               offset:
 *                 type: integer
 *                 default: 0
 */
router.post('/search',
  requireAuth,
  validateRequest(searchCompaniesSchema),
  companyController.searchCompanies
);

/**
 * @swagger
 * /companies/{id}:
 *   get:
 *     summary: 獲取公司詳細資訊
 */
router.get('/:id',
  requireAuth,
  validateRequest(getCompanySchema),
  companyController.getCompany
);

/**
 * @swagger
 * /companies/{id}/funding:
 *   get:
 *     summary: 獲取公司融資歷史
 */
router.get('/:id/funding',
  requireAuth,
  companyController.getFundingHistory
);

/**
 * @swagger
 * /companies/{id}/founders:
 *   get:
 *     summary: 獲取公司創辦人資訊
 */
router.get('/:id/founders',
  requireAuth,
  companyController.getFounders
);

/**
 * @swagger
 * /companies/recommend:
 *   get:
 *     summary: 推薦相關公司
 */
router.get('/recommend',
  requireAuth,
  companyController.getRecommendations
);

export default router;
```

### 3. 分析會話相關路由
```typescript
// src/routes/analysis.ts
import express from 'express';
import { analysisController } from '../controllers/analysisController';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import {
  createSessionSchema,
  updateSessionSchema,
  getSessionSchema
} from '../schemas/analysisSchemas';

const router = express.Router();

/**
 * @swagger
 * /analysis/sessions:
 *   post:
 *     summary: 創建分析會話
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
 *               - industry
 *             properties:
 *               company_id:
 *                 type: string
 *                 format: uuid
 *               industry:
 *                 type: string
 *               title:
 *                 type: string
 */
router.post('/sessions',
  requireAuth,
  validateRequest(createSessionSchema),
  analysisController.createSession
);

/**
 * @swagger
 * /analysis/sessions:
 *   get:
 *     summary: 獲取用戶的分析會話列表
 */
router.get('/sessions',
  requireAuth,
  analysisController.getUserSessions
);

/**
 * @swagger
 * /analysis/sessions/{sessionId}:
 *   get:
 *     summary: 獲取分析會話詳情
 */
router.get('/sessions/:sessionId',
  requireAuth,
  validateRequest(getSessionSchema),
  analysisController.getSession
);

/**
 * @swagger
 * /analysis/sessions/{sessionId}:
 *   put:
 *     summary: 更新分析會話
 */
router.put('/sessions/:sessionId',
  requireAuth,
  validateRequest(updateSessionSchema),
  analysisController.updateSession
);

/**
 * @swagger
 * /analysis/sessions/{sessionId}:
 *   delete:
 *     summary: 刪除分析會話
 */
router.delete('/sessions/:sessionId',
  requireAuth,
  analysisController.deleteSession
);

/**
 * @swagger
 * /analysis/sessions/{sessionId}/export:
 *   get:
 *     summary: 匯出分析報告
 */
router.get('/sessions/:sessionId/export',
  requireAuth,
  analysisController.exportSession
);

export default router;
```

### 4. 卡片系統相關路由
```typescript
// src/routes/cards.ts
import express from 'express';
import { cardController } from '../controllers/cardController';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import {
  createCardSchema,
  updateCardSchema,
  getCardsSchema
} from '../schemas/cardSchemas';

const router = express.Router();

/**
 * @swagger
 * /cards:
 *   post:
 *     summary: 創建新卡片
 *     security:
 *       - BearerAuth: []
 */
router.post('/',
  requireAuth,
  validateRequest(createCardSchema),
  cardController.createCard
);

/**
 * @swagger
 * /cards:
 *   get:
 *     summary: 獲取會話的所有卡片
 */
router.get('/',
  requireAuth,
  validateRequest(getCardsSchema),
  cardController.getCards
);

/**
 * @swagger
 * /cards/{cardId}:
 *   put:
 *     summary: 更新卡片
 */
router.put('/:cardId',
  requireAuth,
  validateRequest(updateCardSchema),
  cardController.updateCard
);

/**
 * @swagger
 * /cards/{cardId}:
 *   delete:
 *     summary: 刪除卡片
 */
router.delete('/:cardId',
  requireAuth,
  cardController.deleteCard
);

/**
 * @swagger
 * /cards/batch:
 *   put:
 *     summary: 批量更新卡片位置
 */
router.put('/batch',
  requireAuth,
  cardController.batchUpdateCards
);

export default router;
```

### 5. AI調研相關路由
```typescript
// src/routes/research.ts
import express from 'express';
import { researchController } from '../controllers/researchController';
import { requireAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { researchSchema } from '../schemas/researchSchemas';
import { rateLimitByUser } from '../middleware/rateLimit';

const router = express.Router();

/**
 * @swagger
 * /research/investigate:
 *   post:
 *     summary: 開始AI調研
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
 *               - question_id
 *               - company_id
 *             properties:
 *               session_id:
 *                 type: string
 *                 format: uuid
 *               question_id:
 *                 type: string
 *                 format: uuid
 *               company_id:
 *                 type: string
 *                 format: uuid
 *               custom_question:
 *                 type: string
 */
router.post('/investigate',
  requireAuth,
  rateLimitByUser({ windowMs: 60000, max: 10 }), // 每分鐘最多10次調研
  validateRequest(researchSchema),
  researchController.investigate
);

/**
 * @swagger
 * /research/status/{queryId}:
 *   get:
 *     summary: 獲取調研狀態
 */
router.get('/status/:queryId',
  requireAuth,
  researchController.getResearchStatus
);

/**
 * @swagger
 * /research/results/{queryId}:
 *   get:
 *     summary: 獲取調研結果
 */
router.get('/results/:queryId',
  requireAuth,
  researchController.getResearchResults
);

/**
 * @swagger
 * /research/follow-up:
 *   post:
 *     summary: 深入追問
 */
router.post('/follow-up',
  requireAuth,
  researchController.followUpQuestion
);

export default router;
```

## 🎮 控制器實現

### 1. 公司控制器
```typescript
// src/controllers/companyController.ts
import { Request, Response, NextFunction } from 'express';
import { companyService } from '../services/companyService';
import { logger } from '../utils/logger';

export class CompanyController {
  /**
   * 搜尋新創公司
   */
  async searchCompanies(req: Request, res: Response, next: NextFunction) {
    try {
      const { industry, funding_stage, limit = 10, offset = 0 } = req.body;
      const userId = req.user.id;

      logger.info(`User ${userId} searching companies in ${industry}`);

      const searchParams = {
        industry,
        funding_stage,
        limit: Math.min(limit, 50), // 限制最大返回數量
        offset
      };

      const result = await companyService.searchCompanies(searchParams);

      res.json({
        success: true,
        data: {
          companies: result.companies,
          total: result.total,
          pagination: {
            limit,
            offset,
            hasMore: result.total > offset + limit
          }
        }
      });
    } catch (error) {
      logger.error('Error in searchCompanies:', error);
      next(error);
    }
  }

  /**
   * 獲取公司詳細資訊
   */
  async getCompany(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const company = await companyService.getCompanyById(id);

      if (!company) {
        return res.status(404).json({
          success: false,
          error: 'Company not found'
        });
      }

      // 記錄用戶查看歷史
      await companyService.recordCompanyView(userId, id);

      res.json({
        success: true,
        data: company
      });
    } catch (error) {
      logger.error('Error in getCompany:', error);
      next(error);
    }
  }

  /**
   * 獲取融資歷史
   */
  async getFundingHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const fundingHistory = await companyService.getFundingHistory(id);

      res.json({
        success: true,
        data: fundingHistory
      });
    } catch (error) {
      logger.error('Error in getFundingHistory:', error);
      next(error);
    }
  }

  /**
   * 獲取創辦人資訊
   */
  async getFounders(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const founders = await companyService.getFounders(id);

      res.json({
        success: true,
        data: founders
      });
    } catch (error) {
      logger.error('Error in getFounders:', error);
      next(error);
    }
  }

  /**
   * 獲取推薦公司
   */
  async getRecommendations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user.id;
      const { industry, company_id, limit = 5 } = req.query;

      const recommendations = await companyService.getRecommendations({
        userId,
        industry: industry as string,
        companyId: company_id as string,
        limit: Number(limit)
      });

      res.json({
        success: true,
        data: recommendations
      });
    } catch (error) {
      logger.error('Error in getRecommendations:', error);
      next(error);
    }
  }
}

export const companyController = new CompanyController();
```

### 2. AI調研控制器
```typescript
// src/controllers/researchController.ts
import { Request, Response, NextFunction } from 'express';
import { researchService } from '../services/researchService';
import { aiService } from '../services/aiService';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class ResearchController {
  /**
   * 開始AI調研
   */
  async investigate(req: Request, res: Response, next: NextFunction) {
    try {
      const { session_id, question_id, company_id, custom_question } = req.body;
      const userId = req.user.id;
      const queryId = uuidv4();

      logger.info(`Starting research query ${queryId} for user ${userId}`);

      // 驗證會話所有權
      const session = await researchService.getSessionById(session_id);
      if (!session || session.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to session'
        });
      }

      // 創建調研任務
      const researchQuery = await researchService.createResearchQuery({
        id: queryId,
        sessionId: session_id,
        questionId: question_id,
        companyId: company_id,
        customQuestion: custom_question,
        status: 'pending',
        userId
      });

      // 異步執行調研
      this.executeResearch(queryId).catch(error => {
        logger.error(`Research query ${queryId} failed:`, error);
      });

      res.json({
        success: true,
        data: {
          query_id: queryId,
          status: 'pending',
          estimated_time: '30-60 seconds'
        }
      });
    } catch (error) {
      logger.error('Error in investigate:', error);
      next(error);
    }
  }

  /**
   * 執行調研邏輯（異步）
   */
  private async executeResearch(queryId: string) {
    try {
      // 更新狀態為進行中
      await researchService.updateResearchStatus(queryId, 'in_progress');

      const query = await researchService.getResearchQuery(queryId);
      if (!query) {
        throw new Error(`Research query ${queryId} not found`);
      }

      // 獲取公司資訊
      const company = await researchService.getCompanyById(query.companyId);

      // 獲取問題模板
      const question = await researchService.getQuestionById(query.questionId);

      // 準備AI調研參數
      const researchParams = {
        company,
        question: query.customQuestion || question.text,
        questionCategory: question?.category,
        sources: {
          web_search: true,
          company_website: true,
          news_apis: ['newsapi', 'google_news'],
          financial_data: true,
          social_media: false
        }
      };

      // 執行AI調研
      const result = await aiService.conductResearch(researchParams);

      // 保存結果
      await researchService.saveResearchResult(queryId, {
        answer: result.answer,
        sources: result.sources,
        confidence: result.confidence,
        followUpQuestions: result.followUpQuestions,
        relatedTopics: result.relatedTopics,
        completedAt: new Date()
      });

      // 更新狀態為完成
      await researchService.updateResearchStatus(queryId, 'completed');

      logger.info(`Research query ${queryId} completed successfully`);
    } catch (error) {
      logger.error(`Research query ${queryId} failed:`, error);

      await researchService.saveResearchResult(queryId, {
        error: error.message,
        completedAt: new Date()
      });

      await researchService.updateResearchStatus(queryId, 'failed');
    }
  }

  /**
   * 獲取調研狀態
   */
  async getResearchStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { queryId } = req.params;
      const userId = req.user.id;

      const query = await researchService.getResearchQuery(queryId);

      if (!query || query.userId !== userId) {
        return res.status(404).json({
          success: false,
          error: 'Research query not found'
        });
      }

      res.json({
        success: true,
        data: {
          query_id: queryId,
          status: query.status,
          created_at: query.createdAt,
          updated_at: query.updatedAt
        }
      });
    } catch (error) {
      logger.error('Error in getResearchStatus:', error);
      next(error);
    }
  }

  /**
   * 獲取調研結果
   */
  async getResearchResults(req: Request, res: Response, next: NextFunction) {
    try {
      const { queryId } = req.params;
      const userId = req.user.id;

      const query = await researchService.getResearchQuery(queryId);

      if (!query || query.userId !== userId) {
        return res.status(404).json({
          success: false,
          error: 'Research query not found'
        });
      }

      if (query.status !== 'completed') {
        return res.status(202).json({
          success: false,
          error: 'Research still in progress',
          data: {
            status: query.status
          }
        });
      }

      const result = await researchService.getResearchResult(queryId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Error in getResearchResults:', error);
      next(error);
    }
  }

  /**
   * 深入追問
   */
  async followUpQuestion(req: Request, res: Response, next: NextFunction) {
    try {
      const { parent_query_id, follow_up_question } = req.body;
      const userId = req.user.id;

      // 驗證原始查詢的所有權
      const parentQuery = await researchService.getResearchQuery(parent_query_id);
      if (!parentQuery || parentQuery.userId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to parent query'
        });
      }

      const queryId = uuidv4();

      // 創建追問調研任務
      const researchQuery = await researchService.createResearchQuery({
        id: queryId,
        sessionId: parentQuery.sessionId,
        questionId: null,
        companyId: parentQuery.companyId,
        customQuestion: follow_up_question,
        parentQueryId: parent_query_id,
        status: 'pending',
        userId
      });

      // 異步執行調研
      this.executeResearch(queryId).catch(error => {
        logger.error(`Follow-up research query ${queryId} failed:`, error);
      });

      res.json({
        success: true,
        data: {
          query_id: queryId,
          status: 'pending',
          parent_query_id
        }
      });
    } catch (error) {
      logger.error('Error in followUpQuestion:', error);
      next(error);
    }
  }
}

export const researchController = new ResearchController();
```

### 3. 卡片控制器
```typescript
// src/controllers/cardController.ts
import { Request, Response, NextFunction } from 'express';
import { cardService } from '../services/cardService';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class CardController {
  /**
   * 創建新卡片
   */
  async createCard(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        session_id,
        type,
        title,
        content,
        position,
        framework_category
      } = req.body;
      const userId = req.user.id;

      // 驗證會話所有權
      const session = await cardService.getSessionById(session_id);
      if (!session || session.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to session'
        });
      }

      const cardId = uuidv4();
      const card = await cardService.createCard({
        id: cardId,
        sessionId: session_id,
        type,
        title,
        content,
        position: position || { x: 100, y: 100 },
        frameworkCategory: framework_category,
        createdBy: 'user',
        userId
      });

      res.status(201).json({
        success: true,
        data: card
      });
    } catch (error) {
      logger.error('Error in createCard:', error);
      next(error);
    }
  }

  /**
   * 獲取會話的所有卡片
   */
  async getCards(req: Request, res: Response, next: NextFunction) {
    try {
      const { session_id } = req.query;
      const userId = req.user.id;

      if (!session_id) {
        return res.status(400).json({
          success: false,
          error: 'session_id is required'
        });
      }

      // 驗證會話所有權
      const session = await cardService.getSessionById(session_id as string);
      if (!session || session.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to session'
        });
      }

      const cards = await cardService.getCardsBySessionId(session_id as string);

      res.json({
        success: true,
        data: cards
      });
    } catch (error) {
      logger.error('Error in getCards:', error);
      next(error);
    }
  }

  /**
   * 更新卡片
   */
  async updateCard(req: Request, res: Response, next: NextFunction) {
    try {
      const { cardId } = req.params;
      const updates = req.body;
      const userId = req.user.id;

      // 驗證卡片所有權
      const card = await cardService.getCardById(cardId);
      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found'
        });
      }

      const session = await cardService.getSessionById(card.sessionId);
      if (!session || session.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to card'
        });
      }

      const updatedCard = await cardService.updateCard(cardId, {
        ...updates,
        updatedAt: new Date()
      });

      res.json({
        success: true,
        data: updatedCard
      });
    } catch (error) {
      logger.error('Error in updateCard:', error);
      next(error);
    }
  }

  /**
   * 刪除卡片
   */
  async deleteCard(req: Request, res: Response, next: NextFunction) {
    try {
      const { cardId } = req.params;
      const userId = req.user.id;

      // 驗證卡片所有權
      const card = await cardService.getCardById(cardId);
      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found'
        });
      }

      const session = await cardService.getSessionById(card.sessionId);
      if (!session || session.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized access to card'
        });
      }

      await cardService.deleteCard(cardId);

      res.json({
        success: true,
        message: 'Card deleted successfully'
      });
    } catch (error) {
      logger.error('Error in deleteCard:', error);
      next(error);
    }
  }

  /**
   * 批量更新卡片位置
   */
  async batchUpdateCards(req: Request, res: Response, next: NextFunction) {
    try {
      const { updates } = req.body; // Array of {id, position, ...otherUpdates}
      const userId = req.user.id;

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid updates array'
        });
      }

      // 驗證所有卡片的所有權
      const cardIds = updates.map(update => update.id);
      const cards = await cardService.getCardsByIds(cardIds);

      for (const card of cards) {
        const session = await cardService.getSessionById(card.sessionId);
        if (!session || session.user_id !== userId) {
          return res.status(403).json({
            success: false,
            error: `Unauthorized access to card ${card.id}`
          });
        }
      }

      const updatedCards = await cardService.batchUpdateCards(updates);

      res.json({
        success: true,
        data: updatedCards
      });
    } catch (error) {
      logger.error('Error in batchUpdateCards:', error);
      next(error);
    }
  }
}

export const cardController = new CardController();
```

## 🛡️ 中間件設計

### 1. 認證中間件
```typescript
// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { userService } from '../services/userService';
import { logger } from '../utils/logger';

interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Missing or invalid authorization header'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;

      // 驗證用戶是否仍然存在
      const user = await userService.getUserById(decoded.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found'
        });
      }

      // 檢查用戶是否被禁用
      if (user.status === 'disabled') {
        return res.status(401).json({
          success: false,
          error: 'User account is disabled'
        });
      }

      req.user = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      next();
    } catch (jwtError) {
      logger.warn('Invalid JWT token:', jwtError.message);
      return res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
    }
  } catch (error) {
    logger.error('Error in requireAuth middleware:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}

export function requireRole(roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions'
      });
    }

    next();
  };
}
```

### 2. 請求驗證中間件
```typescript
// src/middleware/validation.ts
import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { logger } from '../utils/logger';

export function validateRequest(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      logger.warn('Request validation failed:', errors);

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors
      });
    }

    // 將驗證後的數據替換原始請求數據
    req.body = value;
    next();
  };
}

export function validateParams(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.params);

    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid parameters',
        details: error.details
      });
    }

    req.params = value;
    next();
  };
}
```

### 3. 頻率限制中間件
```typescript
// src/middleware/rateLimit.ts
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { redisClient } from '../utils/redis';

// 基於用戶的頻率限制
export function rateLimitByUser(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  return rateLimit({
    store: new RedisStore({
      sendCommand: (...args: string[]) => redisClient.sendCommand(args),
    }),
    windowMs: options.windowMs,
    max: options.max,
    message: {
      success: false,
      error: options.message || 'Too many requests, please try again later'
    },
    keyGenerator: (req: any) => {
      return req.user?.id || req.ip;
    },
    standardHeaders: true,
    legacyHeaders: false
  });
}

// AI調研專用的頻率限制
export const researchRateLimit = rateLimitByUser({
  windowMs: 60 * 1000, // 1分鐘
  max: 10, // 每分鐘最多10次調研
  message: 'AI research rate limit exceeded. Please wait before making more requests.'
});

// 一般API頻率限制
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分鐘
  max: 1000, // 每15分鐘最多1000個請求
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false
});
```

## 📝 請求/響應模型

### TypeScript 類型定義
```typescript
// src/types/api.ts

// 通用響應格式
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
  pagination?: {
    limit: number;
    offset: number;
    total: number;
    hasMore: boolean;
  };
}

// 公司搜尋請求
export interface SearchCompaniesRequest {
  industry: string;
  funding_stage?: string[];
  limit?: number;
  offset?: number;
  filters?: {
    founded_after?: number;
    founded_before?: number;
    employee_count_min?: number;
    employee_count_max?: number;
    headquarters?: string[];
  };
}

// 調研請求
export interface ResearchRequest {
  session_id: string;
  question_id?: string;
  company_id: string;
  custom_question?: string;
  research_depth?: 'basic' | 'deep';
  sources?: {
    web_search?: boolean;
    company_website?: boolean;
    news_apis?: boolean;
    financial_data?: boolean;
    social_media?: boolean;
  };
}

// 調研結果
export interface ResearchResult {
  query_id: string;
  answer: string;
  sources: Source[];
  confidence: number;
  follow_up_questions: string[];
  related_topics: string[];
  completed_at: Date;
  processing_time_seconds: number;
}

// 資料來源
export interface Source {
  title: string;
  url: string;
  description: string;
  published_date?: Date;
  credibility_score: number;
  source_type: 'website' | 'news' | 'report' | 'social' | 'financial';
}

// 卡片創建請求
export interface CreateCardRequest {
  session_id: string;
  type: CardType;
  title?: string;
  content: any;
  position?: { x: number; y: number };
  framework_category?: string;
  tags?: string[];
}

// 卡片類型
export type CardType =
  | 'company_info'
  | 'question'
  | 'answer'
  | 'user_note'
  | 'ai_suggestion'
  | 'timeline'
  | 'comparison';
```

這個後端API設計提供了：

1. **完整的RESTful API結構**
2. **詳細的控制器實現**
3. **安全的認證和授權機制**
4. **請求驗證和錯誤處理**
5. **頻率限制和防濫用措施**
6. **清晰的類型定義**
7. **異步任務處理**
8. **全面的日誌記錄**

開發團隊可以根據這個設計快速實現後端API服務。