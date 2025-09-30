import { Request, Response, NextFunction } from 'express';
import { db } from '../config/database';
import { logger } from '../utils/logger';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { CacheManager } from '../config/redis';
import { DataSourcesManager } from '../services/dataSourcesManager';
import axios from 'axios';
import {
  ApiResponse,
  Company,
  FundingRound,
  Founder,
  SearchCompaniesRequest,
  SearchCompaniesResponse
} from '../types';

/**
 * Company Controller
 */
export class CompanyController {
  /**
   * Search companies with filters and pagination
   * Now searches the web using Google Custom Search API
   */
  searchCompanies = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const {
      industry,
      funding_stage,
      founded_after,
      founded_before,
      employee_count_min,
      employee_count_max,
      headquarters,
      limit = 10,
      offset = 0
    }: SearchCompaniesRequest = req.body;

    // Create cache key based on search parameters
    const cacheKey = `companies:search:web:${JSON.stringify({
      industry, funding_stage, founded_after, founded_before,
      employee_count_min, employee_count_max, headquarters, limit, offset
    })}`;

    // Try to get from cache first
    const cachedResult = await CacheManager.get<SearchCompaniesResponse>(cacheKey);
    if (cachedResult) {
      logger.info('Companies search served from cache', { cacheKey });

      const response: ApiResponse<SearchCompaniesResponse> = {
        success: true,
        data: cachedResult
      };

      return res.json(response);
    }

    // Build search query for Google Custom Search
    let searchQuery = 'startup';

    if (industry) {
      searchQuery = `${industry} startup`;
    }

    if (funding_stage && funding_stage.length > 0) {
      searchQuery += ` ${funding_stage[0].replace('_', ' ')}`;
    }

    if (headquarters && headquarters.length > 0) {
      searchQuery += ` ${headquarters[0]}`;
    }

    // Add keywords to find startup-related content
    searchQuery += ' funding company "raised" OR "series" OR "seed"';

    logger.info('Searching web for startups', { searchQuery });

    // Search the web using Google Custom Search API
    const dataSourcesManager = new DataSourcesManager();
    let webResults: any[] = [];

    try {
      // Use searchGoogle method directly
      const googleApiKey = process.env.GOOGLE_SEARCH_API_KEY;
      const googleSearchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

      if (!googleApiKey || !googleSearchEngineId) {
        logger.warn('Google Search API not configured, returning empty results');
        const emptyResult: SearchCompaniesResponse = {
          companies: [],
          total: 0,
          pagination: {
            limit,
            offset,
            hasMore: false
          }
        };
        return res.json({ success: true, data: emptyResult });
      }

      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: googleApiKey,
          cx: googleSearchEngineId,
          q: searchQuery,
          num: Math.min(limit, 10) // Google API max is 10
        },
        timeout: 10000
      });

      webResults = response.data.items || [];
      logger.info(`Found ${webResults.length} web search results`);

    } catch (error) {
      logger.error('Web search failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        searchQuery
      });
      // Return empty results on error instead of failing
      const emptyResult: SearchCompaniesResponse = {
        companies: [],
        total: 0,
        pagination: {
          limit,
          offset,
          hasMore: false
        }
      };
      return res.json({ success: true, data: emptyResult });
    }

    // Parse web results into Company objects
    const companies: Company[] = webResults.map((item: any, index: number) => {
      // Extract company info from search result
      const title = item.title || 'Unknown Company';
      const description = item.snippet || '';
      const url = item.link || '';

      // Try to extract company name (first part of title before " - " or " | ")
      const companyName = title.split(/\s[-|]\s/)[0].trim();

      // Create a pseudo-company object
      return {
        id: `web-${Date.now()}-${index}`, // Temporary ID
        name: companyName,
        description: description,
        website: url,
        industry: industry || 'Technology',
        headquarters: headquarters?.[0] || '',
        company_stage: funding_stage?.[0] || 'seed',
        founded_year: founded_after || new Date().getFullYear(),
        employee_count: null,
        logo_url: null,
        ticker_symbol: null,
        tags: [industry || 'startup'].filter(Boolean),
        social_links: {},
        metadata: {
          source: 'google_search',
          search_result: {
            title: item.title,
            url: item.link,
            snippet: item.snippet
          }
        },
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      } as Company;
    });

    const result: SearchCompaniesResponse = {
      companies,
      total: companies.length,
      pagination: {
        limit,
        offset,
        hasMore: false // Web search doesn't support pagination in this simple version
      }
    };

    // Cache the result for 30 minutes (longer than DB cache since web data changes less frequently)
    await CacheManager.set(cacheKey, result, 1800);

    logger.info('Web search completed', {
      total: companies.length,
      returned: companies.length,
      filters: { industry, funding_stage, founded_after, founded_before },
      searchQuery
    });

    const response: ApiResponse<SearchCompaniesResponse> = {
      success: true,
      data: result
    };

    res.json(response);
  });

  /**
   * Get company by ID with detailed information
   */
  getCompany = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // Try cache first
    const cacheKey = `company:details:${id}`;
    const cachedCompany = await CacheManager.get<Company>(cacheKey);

    if (cachedCompany) {
      // Record user view for analytics
      if (req.user) {
        this.recordCompanyView(req.user.id, id);
      }

      const response: ApiResponse<Company> = {
        success: true,
        data: cachedCompany
      };

      return res.json(response);
    }

    const company = await db('companies')
      .where({ id, is_active: true })
      .first() as Company | undefined;

    if (!company) {
      throw new AppError('Company not found', 404, 'COMPANY_NOT_FOUND');
    }

    // Cache company data for 1 hour
    await CacheManager.set(cacheKey, company, 3600);

    // Record user view for analytics
    if (req.user) {
      this.recordCompanyView(req.user.id, id);
    }

    logger.info('Company details retrieved', {
      companyId: id,
      companyName: company.name,
      userId: req.user?.id
    });

    const response: ApiResponse<Company> = {
      success: true,
      data: company
    };

    res.json(response);
  });

  /**
   * Get company funding history
   */
  getFundingHistory = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // Verify company exists
    const company = await db('companies')
      .where({ id, is_active: true })
      .first();

    if (!company) {
      throw new AppError('Company not found', 404, 'COMPANY_NOT_FOUND');
    }

    const cacheKey = `company:funding:${id}`;
    const cachedFunding = await CacheManager.get<FundingRound[]>(cacheKey);

    if (cachedFunding) {
      const response: ApiResponse<FundingRound[]> = {
        success: true,
        data: cachedFunding
      };

      return res.json(response);
    }

    const fundingRounds = await db('funding_rounds')
      .where({ company_id: id })
      .orderBy('funding_date', 'desc') as FundingRound[];

    // Cache for 2 hours
    await CacheManager.set(cacheKey, fundingRounds, 7200);

    logger.info('Funding history retrieved', {
      companyId: id,
      roundsCount: fundingRounds.length
    });

    const response: ApiResponse<FundingRound[]> = {
      success: true,
      data: fundingRounds
    };

    res.json(response);
  });

  /**
   * Get company founders
   */
  getFounders = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // Verify company exists
    const company = await db('companies')
      .where({ id, is_active: true })
      .first();

    if (!company) {
      throw new AppError('Company not found', 404, 'COMPANY_NOT_FOUND');
    }

    const cacheKey = `company:founders:${id}`;
    const cachedFounders = await CacheManager.get<Founder[]>(cacheKey);

    if (cachedFounders) {
      const response: ApiResponse<Founder[]> = {
        success: true,
        data: cachedFounders
      };

      return res.json(response);
    }

    const founders = await db('founders')
      .where({ company_id: id })
      .orderBy('order_index', 'asc') as Founder[];

    // Cache for 1 hour
    await CacheManager.set(cacheKey, founders, 3600);

    logger.info('Founders retrieved', {
      companyId: id,
      foundersCount: founders.length
    });

    const response: ApiResponse<Founder[]> = {
      success: true,
      data: founders
    };

    res.json(response);
  });

  /**
   * Get company recommendations based on user preferences and activity
   */
  getRecommendations = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { industry, company_id, limit = 5 } = req.query;
    const userId = req.user?.id;

    const cacheKey = `recommendations:${userId}:${industry}:${company_id}:${limit}`;
    const cachedRecommendations = await CacheManager.get<Company[]>(cacheKey);

    if (cachedRecommendations) {
      const response: ApiResponse<Company[]> = {
        success: true,
        data: cachedRecommendations
      };

      return res.json(response);
    }

    let query = db('companies')
      .where('is_active', true);

    // If industry specified, filter by industry
    if (industry) {
      query = query.where('industry', industry as string);
    }

    // If company_id specified, exclude it and find similar companies
    if (company_id) {
      query = query.where('id', '!=', company_id as string);

      // Get the current company's industry to find similar ones
      const currentCompany = await db('companies')
        .where({ id: company_id as string })
        .first();

      if (currentCompany && currentCompany.industry) {
        query = query.where('industry', currentCompany.industry);
      }
    }

    // If user is authenticated, try to personalize recommendations
    if (userId) {
      // Get user's recently viewed companies to understand preferences
      const recentViews = await db('company_views')
        .where({ user_id: userId })
        .orderBy('viewed_at', 'desc')
        .limit(10)
        .pluck('company_id');

      if (recentViews.length > 0) {
        const viewedCompanies = await db('companies')
          .whereIn('id', recentViews)
          .select('industry', 'company_stage');

        // Find most common industry and stage from user's views
        const industries = viewedCompanies.map(c => c.industry).filter(Boolean);
        const stages = viewedCompanies.map(c => c.company_stage).filter(Boolean);

        if (industries.length > 0) {
          const topIndustry = this.getMostFrequent(industries);
          query = query.where('industry', topIndustry);
        }
      }
    }

    const recommendations = await query
      .limit(parseInt(limit as string))
      .orderBy('created_at', 'desc') as Company[];

    // Cache for 30 minutes
    await CacheManager.set(cacheKey, recommendations, 1800);

    logger.info('Recommendations generated', {
      userId,
      count: recommendations.length,
      industry,
      company_id
    });

    const response: ApiResponse<Company[]> = {
      success: true,
      data: recommendations
    };

    res.json(response);
  });

  /**
   * Get companies by industry
   */
  getCompaniesByIndustry = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { industry } = req.params;
    const { limit = 20, offset = 0 } = req.query;

    const cacheKey = `companies:industry:${industry}:${limit}:${offset}`;
    const cachedResult = await CacheManager.get<Company[]>(cacheKey);

    if (cachedResult) {
      const response: ApiResponse<Company[]> = {
        success: true,
        data: cachedResult
      };

      return res.json(response);
    }

    const companies = await db('companies')
      .where({ industry, is_active: true })
      .offset(parseInt(offset as string))
      .limit(parseInt(limit as string))
      .orderBy('created_at', 'desc') as Company[];

    // Cache for 10 minutes
    await CacheManager.set(cacheKey, companies, 600);

    logger.info('Companies by industry retrieved', {
      industry,
      count: companies.length
    });

    const response: ApiResponse<Company[]> = {
      success: true,
      data: companies
    };

    res.json(response);
  });

  /**
   * Record company view for analytics
   */
  private async recordCompanyView(userId: string, companyId: string): Promise<void> {
    try {
      await db('company_views')
        .insert({
          user_id: userId,
          company_id: companyId,
          viewed_at: new Date()
        })
        .onConflict(['user_id', 'company_id'])
        .merge({ viewed_at: new Date() });
    } catch (error) {
      // Don't fail the request if view recording fails
      logger.warn('Failed to record company view', {
        userId,
        companyId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Helper to find most frequent element in array
   */
  private getMostFrequent<T>(arr: T[]): T {
    const frequency: { [key: string]: number } = {};

    arr.forEach(item => {
      const key = String(item);
      frequency[key] = (frequency[key] || 0) + 1;
    });

    return arr.reduce((a, b) =>
      frequency[String(a)] > frequency[String(b)] ? a : b
    );
  }
}

export const companyController = new CompanyController();