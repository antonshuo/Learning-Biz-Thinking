import { Request, Response, NextFunction } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { researchOrchestrator } from '../services/researchOrchestrator';
import {
  ApiResponse,
  ResearchRequest,
  ResearchResult,
  ResearchQuery,
  ResearchSourcesConfig
} from '../types';

/**
 * Research Controller
 * Handles AI research requests and operations
 */
export class ResearchController {
  /**
   * Start AI investigation
   */
  investigate = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const {
      session_id,
      question_id,
      company_id,
      custom_question,
      research_depth = 'basic',
      sources
    }: ResearchRequest = req.body;

    const userId = req.user.id;

    logger.info('Starting AI investigation', {
      sessionId: session_id,
      userId,
      companyId: company_id,
      questionId: question_id,
      hasCustomQuestion: !!custom_question
    });

    // Verify session ownership
    const session = await db('analysis_sessions')
      .where({ id: session_id, user_id: userId })
      .first();

    if (!session) {
      throw new AppError('Session not found or access denied', 403, 'SESSION_ACCESS_DENIED');
    }

    // Verify company exists
    const company = await db('companies')
      .where({ id: company_id, is_active: true })
      .first();

    if (!company) {
      throw new AppError('Company not found', 404, 'COMPANY_NOT_FOUND');
    }

    // If question_id provided, verify it exists
    if (question_id) {
      const questionTemplate = await db('question_templates')
        .where({ id: question_id, is_active: true })
        .first();

      if (!questionTemplate) {
        throw new AppError('Question template not found', 404, 'QUESTION_NOT_FOUND');
      }
    }

    // Validate that either question_id or custom_question is provided
    if (!question_id && !custom_question) {
      throw new AppError('Either question_id or custom_question must be provided', 400, 'MISSING_QUESTION');
    }

    // Configure sources based on research depth
    const sourcesConfig: ResearchSourcesConfig = {
      web_search: true,
      company_website: true,
      news_apis: true,
      financial_data: research_depth === 'deep',
      social_media: research_depth === 'deep',
      ...sources // Override with user preferences
    };

    try {
      // Start research investigation
      const queryId = await researchOrchestrator.startResearch({
        sessionId: session_id,
        userId,
        companyId: company_id,
        questionId: question_id,
        customQuestion: custom_question,
        sourcesConfig
      });

      const response: ApiResponse<{
        query_id: string;
        status: string;
        estimated_time: string;
      }> = {
        success: true,
        data: {
          query_id: queryId,
          status: 'pending',
          estimated_time: research_depth === 'deep' ? '60-120 seconds' : '30-60 seconds'
        }
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to start research investigation', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
        sessionId: session_id,
        companyId: company_id
      });

      throw new AppError('Failed to start research investigation', 500, 'RESEARCH_START_FAILED');
    }
  });

  /**
   * Get research status
   */
  getResearchStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { queryId } = req.params;
    const userId = req.user.id;

    const query = await db('research_queries')
      .where({ id: queryId, user_id: userId })
      .first() as ResearchQuery | undefined;

    if (!query) {
      throw new AppError('Research query not found', 404, 'QUERY_NOT_FOUND');
    }

    // Get progress if available
    const progress = await researchOrchestrator.getProgress(queryId);

    const response: ApiResponse<{
      query: ResearchQuery;
      progress?: any;
    }> = {
      success: true,
      data: {
        query,
        progress
      }
    };

    res.json(response);
  });

  /**
   * Get research results
   */
  getResearchResults = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { queryId } = req.params;
    const userId = req.user.id;

    // Verify query ownership
    const query = await db('research_queries')
      .where({ id: queryId, user_id: userId })
      .first() as ResearchQuery | undefined;

    if (!query) {
      throw new AppError('Research query not found', 404, 'QUERY_NOT_FOUND');
    }

    if (query.status === 'pending' || query.status === 'in_progress') {
      const response: ApiResponse = {
        success: false,
        error: 'Research still in progress',
        details: {
          status: query.status,
          progress: await researchOrchestrator.getProgress(queryId)
        }
      };

      return res.status(202).json(response);
    }

    if (query.status === 'failed') {
      throw new AppError('Research failed', 500, 'RESEARCH_FAILED', {
        error: query.error_message
      });
    }

    // Get research result
    const result = await db('research_results')
      .where({ query_id: queryId })
      .first() as ResearchResult | undefined;

    if (!result) {
      throw new AppError('Research result not found', 404, 'RESULT_NOT_FOUND');
    }

    // Parse JSON fields
    const formattedResult = {
      ...result,
      key_insights: typeof result.key_insights === 'string'
        ? JSON.parse(result.key_insights)
        : result.key_insights,
      sources: typeof result.sources === 'string'
        ? JSON.parse(result.sources)
        : result.sources,
      follow_up_questions: typeof result.follow_up_questions === 'string'
        ? JSON.parse(result.follow_up_questions)
        : result.follow_up_questions,
      related_topics: typeof result.related_topics === 'string'
        ? JSON.parse(result.related_topics)
        : result.related_topics
    };

    const response: ApiResponse<ResearchResult> = {
      success: true,
      data: formattedResult
    };

    res.json(response);
  });

  /**
   * Follow-up question research
   */
  followUpQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { parent_query_id, follow_up_question } = req.body;
    const userId = req.user.id;

    // Verify parent query ownership
    const parentQuery = await db('research_queries')
      .where({ id: parent_query_id, user_id: userId })
      .first() as ResearchQuery | undefined;

    if (!parentQuery) {
      throw new AppError('Parent query not found or access denied', 403, 'PARENT_QUERY_ACCESS_DENIED');
    }

    if (parentQuery.status !== 'completed') {
      throw new AppError('Parent query must be completed before follow-up', 400, 'PARENT_QUERY_NOT_COMPLETED');
    }

    logger.info('Starting follow-up research', {
      parentQueryId: parent_query_id,
      userId,
      followUpQuestion: follow_up_question
    });

    try {
      // Start follow-up research
      const queryId = await researchOrchestrator.startResearch({
        sessionId: parentQuery.session_id,
        userId,
        companyId: parentQuery.company_id,
        customQuestion: follow_up_question,
        sourcesConfig: JSON.parse(JSON.stringify(parentQuery.sources_config)) // Deep copy
      });

      // Update the new query to link to parent
      await db('research_queries')
        .where({ id: queryId })
        .update({ parent_query_id });

      const response: ApiResponse<{
        query_id: string;
        status: string;
        parent_query_id: string;
      }> = {
        success: true,
        data: {
          query_id: queryId,
          status: 'pending',
          parent_query_id
        }
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to start follow-up research', {
        error: error instanceof Error ? error.message : 'Unknown error',
        parentQueryId: parent_query_id,
        userId
      });

      throw new AppError('Failed to start follow-up research', 500, 'FOLLOWUP_START_FAILED');
    }
  });

  /**
   * Get research history for a session
   */
  getSessionResearchHistory = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    }

    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session ownership
    const session = await db('analysis_sessions')
      .where({ id: sessionId, user_id: userId })
      .first();

    if (!session) {
      throw new AppError('Session not found or access denied', 403, 'SESSION_ACCESS_DENIED');
    }

    // Get research queries for the session
    const queries = await db('research_queries')
      .where({ session_id: sessionId })
      .orderBy('created_at', 'desc');

    // Get results for completed queries
    const completedQueries = queries.filter(q => q.status === 'completed');
    const results = completedQueries.length > 0
      ? await db('research_results')
          .whereIn('query_id', completedQueries.map(q => q.id))
      : [];

    // Combine queries with their results
    const historyWithResults = queries.map(query => {
      const result = results.find(r => r.query_id === query.id);
      return {
        query,
        result: result ? {
          ...result,
          key_insights: typeof result.key_insights === 'string'
            ? JSON.parse(result.key_insights)
            : result.key_insights,
          sources: typeof result.sources === 'string'
            ? JSON.parse(result.sources)
            : result.sources,
          follow_up_questions: typeof result.follow_up_questions === 'string'
            ? JSON.parse(result.follow_up_questions)
            : result.follow_up_questions,
          related_topics: typeof result.related_topics === 'string'
            ? JSON.parse(result.related_topics)
            : result.related_topics
        } : null
      };
    });

    const response: ApiResponse<typeof historyWithResults> = {
      success: true,
      data: historyWithResults
    };

    res.json(response);
  });

  /**
   * Get research queue statistics (admin only)
   */
  getQueueStats = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== 'admin') {
      throw new AppError('Admin access required', 403, 'ADMIN_REQUIRED');
    }

    const stats = await researchOrchestrator.getQueueStats();

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats
    };

    res.json(response);
  });
}

export const researchController = new ResearchController();