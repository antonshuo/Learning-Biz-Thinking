import Queue from 'bull';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { redisClient } from '../config/redis';
import { logger, performanceLogger } from '../utils/logger';
import { env } from '../config/environment';

import { DataSourcesManager, RawResearchData } from './dataSourcesManager';
import { AIProcessingPipeline, ResearchParams, ProcessedData } from './aiProcessingPipeline';
import { ResultSynthesizer } from './resultSynthesizer';

import {
  Company,
  ResearchQuery,
  ResearchResult,
  ResearchSourcesConfig,
  QueryStatus
} from '../types';

export interface ResearchJobData {
  queryId: string;
  sessionId: string;
  userId: string;
  companyId: string;
  questionId?: string;
  customQuestion?: string;
  sourcesConfig: ResearchSourcesConfig;
}

export interface ResearchProgress {
  stage: 'data_collection' | 'ai_processing' | 'synthesis' | 'completed';
  progress: number; // 0-100
  message: string;
  error?: string;
}

/**
 * Research Orchestrator
 * Main coordinator for the AI research process
 */
export class ResearchOrchestrator {
  private researchQueue: Queue.Queue;
  private dataSourcesManager: DataSourcesManager;
  private aiPipeline: AIProcessingPipeline;
  private resultSynthesizer: ResultSynthesizer;

  constructor() {
    // Initialize queue
    this.researchQueue = new Queue('research processing', {
      redis: {
        port: parseInt(env.REDIS_URL.split(':')[2] || '6379'),
        host: env.REDIS_URL.split('://')[1].split(':')[0],
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 50,
        removeOnFail: 20,
      },
    });

    // Initialize services
    this.dataSourcesManager = new DataSourcesManager();
    this.aiPipeline = new AIProcessingPipeline();
    this.resultSynthesizer = new ResultSynthesizer();

    this.setupQueueProcessors();
  }

  /**
   * Start a research investigation
   */
  async startResearch(params: {
    sessionId: string;
    userId: string;
    companyId: string;
    questionId?: string;
    customQuestion?: string;
    sourcesConfig?: ResearchSourcesConfig;
  }): Promise<string> {
    const queryId = uuidv4();

    logger.info('Starting research investigation', {
      queryId,
      sessionId: params.sessionId,
      companyId: params.companyId,
      userId: params.userId
    });

    // Create research query record
    await db('research_queries').insert({
      id: queryId,
      session_id: params.sessionId,
      user_id: params.userId,
      question_id: params.questionId,
      company_id: params.companyId,
      custom_question: params.customQuestion,
      status: 'pending',
      sources_config: params.sourcesConfig || {
        web_search: true,
        company_website: true,
        news_apis: true,
        financial_data: false,
        social_media: false
      },
      created_at: new Date(),
      updated_at: new Date()
    });

    // Add job to queue
    const jobData: ResearchJobData = {
      queryId,
      sessionId: params.sessionId,
      userId: params.userId,
      companyId: params.companyId,
      questionId: params.questionId,
      customQuestion: params.customQuestion,
      sourcesConfig: params.sourcesConfig || {
        web_search: true,
        company_website: true,
        news_apis: true,
        financial_data: false,
        social_media: false
      }
    };

    await this.researchQueue.add('conduct-research', jobData, {
      priority: params.questionId ? 1 : 2, // Higher priority for template questions
      delay: 0
    });

    logger.info('Research job queued', { queryId });
    return queryId;
  }

  /**
   * Get research status
   */
  async getResearchStatus(queryId: string): Promise<ResearchQuery | null> {
    return await db('research_queries')
      .where({ id: queryId })
      .first();
  }

  /**
   * Get research result
   */
  async getResearchResult(queryId: string): Promise<ResearchResult | null> {
    return await db('research_results')
      .where({ query_id: queryId })
      .first();
  }

  /**
   * Setup queue processors
   */
  private setupQueueProcessors(): void {
    this.researchQueue.process('conduct-research', 3, async (job) => {
      const startTime = Date.now();
      const { queryId } = job.data;

      try {
        logger.info(`Processing research job: ${queryId}`);

        // Update status to in_progress
        await this.updateResearchStatus(queryId, 'in_progress', {
          started_at: new Date()
        });

        await this.updateProgress(queryId, {
          stage: 'data_collection',
          progress: 10,
          message: 'Starting data collection...'
        });

        // Execute research
        const result = await this.conductResearch(job.data);

        // Save result
        await this.saveResearchResult(queryId, result);

        // Update status to completed
        await this.updateResearchStatus(queryId, 'completed', {
          completed_at: new Date(),
          processing_time_seconds: Math.floor((Date.now() - startTime) / 1000)
        });

        await this.updateProgress(queryId, {
          stage: 'completed',
          progress: 100,
          message: 'Research completed successfully'
        });

        logger.info(`Research completed: ${queryId}`, {
          processingTime: Date.now() - startTime
        });

        return result;
      } catch (error) {
        logger.error(`Research failed: ${queryId}`, error);

        await this.updateResearchStatus(queryId, 'failed', {
          error_message: error instanceof Error ? error.message : 'Unknown error',
          completed_at: new Date()
        });

        await this.updateProgress(queryId, {
          stage: 'data_collection',
          progress: 0,
          message: 'Research failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        throw error;
      }
    });

    // Queue event handlers
    this.researchQueue.on('completed', (job, result) => {
      logger.info(`Research job completed: ${job.data.queryId}`);
    });

    this.researchQueue.on('failed', (job, err) => {
      logger.error(`Research job failed: ${job.data.queryId}`, err);
    });

    this.researchQueue.on('stalled', (job) => {
      logger.warn(`Research job stalled: ${job.data.queryId}`);
    });

    this.researchQueue.on('progress', (job, progress) => {
      logger.debug(`Research job progress: ${job.data.queryId} - ${progress}%`);
    });
  }

  /**
   * Conduct the actual research
   */
  private async conductResearch(jobData: ResearchJobData): Promise<ResearchResult> {
    const { queryId, companyId, questionId, customQuestion, sourcesConfig } = jobData;

    // Get company and question data
    const [company, questionTemplate] = await Promise.all([
      db('companies').where({ id: companyId }).first(),
      questionId ? db('question_templates').where({ id: questionId }).first() : null
    ]);

    if (!company) {
      throw new Error(`Company not found: ${companyId}`);
    }

    const question = customQuestion || questionTemplate?.question;
    if (!question) {
      throw new Error('No question provided');
    }

    const researchParams: ResearchParams = {
      queryId,
      company,
      question,
      questionCategory: questionTemplate?.category,
      sources: sourcesConfig,
      startTime: new Date()
    };

    // Stage 1: Data Collection
    await this.updateProgress(queryId, {
      stage: 'data_collection',
      progress: 20,
      message: 'Collecting data from various sources...'
    });

    const rawData = await this.collectData(researchParams);

    // Stage 2: AI Processing
    await this.updateProgress(queryId, {
      stage: 'ai_processing',
      progress: 60,
      message: 'Processing data with AI...'
    });

    const processedData = await this.aiPipeline.processWithAI(rawData, researchParams);

    // Stage 3: Result Synthesis
    await this.updateProgress(queryId, {
      stage: 'synthesis',
      progress: 90,
      message: 'Synthesizing final results...'
    });

    const finalResult = await this.resultSynthesizer.synthesizeResult(processedData, researchParams);

    performanceLogger.info('Research performance metrics', {
      queryId,
      processingTime: Date.now() - researchParams.startTime.getTime(),
      sourcesCount: processedData.sources.length,
      confidence: processedData.confidence,
      dataCollectionItems: {
        websiteContent: !!rawData.websiteContent,
        newsArticles: rawData.newsArticles?.length || 0,
        webSearchResults: rawData.webSearchResults?.length || 0
      }
    });

    return finalResult;
  }

  /**
   * Collect data from various sources
   */
  private async collectData(params: ResearchParams): Promise<RawResearchData> {
    const { company, question, sources } = params;
    const dataPromises: Promise<any>[] = [];

    // Collect data in parallel
    if (sources.web_search) {
      dataPromises.push(
        this.dataSourcesManager.searchWeb(company, question)
          .catch(error => {
            logger.warn('Web search failed', error);
            return null;
          })
      );
    }

    if (sources.company_website) {
      dataPromises.push(
        this.dataSourcesManager.scrapeCompanyWebsite(company)
          .catch(error => {
            logger.warn('Website scraping failed', error);
            return null;
          })
      );
    }

    if (sources.news_apis) {
      dataPromises.push(
        this.dataSourcesManager.searchNews(company, question)
          .catch(error => {
            logger.warn('News search failed', error);
            return null;
          })
      );
    }

    if (sources.financial_data) {
      dataPromises.push(
        this.dataSourcesManager.getFinancialData(company)
          .catch(error => {
            logger.warn('Financial data collection failed', error);
            return null;
          })
      );
    }

    if (sources.social_media) {
      dataPromises.push(
        this.dataSourcesManager.searchSocialMedia(company)
          .catch(error => {
            logger.warn('Social media search failed', error);
            return null;
          })
      );
    }

    const results = await Promise.allSettled(dataPromises);

    return {
      webSearchResults: this.extractSuccessfulResult(results[0]),
      websiteContent: this.extractSuccessfulResult(results[1]),
      newsArticles: this.extractSuccessfulResult(results[2]),
      financialData: this.extractSuccessfulResult(results[3]),
      socialMediaData: this.extractSuccessfulResult(results[4]),
      collectedAt: new Date()
    };
  }

  /**
   * Extract successful result from Promise.allSettled
   */
  private extractSuccessfulResult(result: PromiseSettledResult<any>): any {
    return result && result.status === 'fulfilled' ? result.value : null;
  }

  /**
   * Update research status
   */
  private async updateResearchStatus(
    queryId: string,
    status: QueryStatus,
    additionalFields: any = {}
  ): Promise<void> {
    await db('research_queries')
      .where({ id: queryId })
      .update({
        status,
        updated_at: new Date(),
        ...additionalFields
      });
  }

  /**
   * Update research progress
   */
  private async updateProgress(queryId: string, progress: ResearchProgress): Promise<void> {
    const progressKey = `research:progress:${queryId}`;
    await redisClient.setex(progressKey, 3600, JSON.stringify(progress)); // Cache for 1 hour
  }

  /**
   * Get research progress
   */
  async getProgress(queryId: string): Promise<ResearchProgress | null> {
    const progressKey = `research:progress:${queryId}`;
    const progressData = await redisClient.get(progressKey);
    return progressData ? JSON.parse(progressData) : null;
  }

  /**
   * Save research result
   */
  private async saveResearchResult(queryId: string, result: ResearchResult): Promise<void> {
    await db('research_results').insert({
      id: uuidv4(),
      query_id: queryId,
      answer: result.answer,
      executive_summary: result.executive_summary,
      structured_data: result.structured_data,
      key_insights: JSON.stringify(result.key_insights),
      sources: JSON.stringify(result.sources),
      confidence: result.confidence,
      follow_up_questions: JSON.stringify(result.follow_up_questions),
      related_topics: JSON.stringify(result.related_topics),
      metadata: result.metadata || {},
      created_at: new Date(),
      updated_at: new Date()
    });
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<any> {
    const [waiting, active, completed, failed] = await Promise.all([
      this.researchQueue.getWaiting(),
      this.researchQueue.getActive(),
      this.researchQueue.getCompleted(),
      this.researchQueue.getFailed()
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length
    };
  }

  /**
   * Clean up old jobs
   */
  async cleanupJobs(): Promise<void> {
    await this.researchQueue.clean(24 * 60 * 60 * 1000, 'completed'); // Clean completed jobs older than 24 hours
    await this.researchQueue.clean(7 * 24 * 60 * 60 * 1000, 'failed'); // Clean failed jobs older than 7 days
  }
}

export const researchOrchestrator = new ResearchOrchestrator();