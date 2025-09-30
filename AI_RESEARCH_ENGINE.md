# AI調研引擎實現指南

## 🧠 AI調研引擎架構概覽

```
AI Research Engine
├── Research Orchestrator      # 調研編排器
├── Data Sources Manager       # 資料來源管理器
├── AI Processing Pipeline     # AI處理管道
├── Content Analyzer          # 內容分析器
├── Fact Checker             # 事實查證器
├── Result Synthesizer       # 結果合成器
└── Cache Manager            # 快取管理器
```

## 🛠️ 核心組件實現

### 1. 調研編排器 (Research Orchestrator)
```typescript
// src/services/researchOrchestrator.ts
import { Queue } from 'bull';
import { logger } from '../utils/logger';
import { ResearchConfig, ResearchQuery, ResearchResult } from '../types/research';

export class ResearchOrchestrator {
  private researchQueue: Queue;
  private priorityQueue: Queue;

  constructor() {
    this.researchQueue = new Queue('research processing', {
      redis: {
        port: process.env.REDIS_PORT,
        host: process.env.REDIS_HOST,
      }
    });

    this.priorityQueue = new Queue('priority research', {
      redis: {
        port: process.env.REDIS_PORT,
        host: process.env.REDIS_HOST,
      }
    });

    this.setupQueueProcessors();
  }

  /**
   * 主要調研入口點
   */
  async conductResearch(params: ResearchParams): Promise<ResearchResult> {
    const researchId = params.queryId;

    logger.info(`Starting research ${researchId} for company ${params.company.name}`);

    try {
      // 1. 資料收集階段
      const rawData = await this.collectData(params);

      // 2. AI處理階段
      const processedData = await this.processWithAI(rawData, params);

      // 3. 事實查證階段
      const verifiedData = await this.factCheck(processedData);

      // 4. 結果合成階段
      const result = await this.synthesizeResult(verifiedData, params);

      // 5. 快取結果
      await this.cacheResult(researchId, result);

      logger.info(`Research ${researchId} completed successfully`);
      return result;

    } catch (error) {
      logger.error(`Research ${researchId} failed:`, error);
      throw error;
    }
  }

  /**
   * 設置隊列處理器
   */
  private setupQueueProcessors() {
    this.researchQueue.process('standard-research', 5, async (job) => {
      const { params } = job.data;
      return await this.conductResearch(params);
    });

    this.priorityQueue.process('priority-research', 2, async (job) => {
      const { params } = job.data;
      return await this.conductResearch(params);
    });

    // 進度報告
    this.researchQueue.on('progress', (job, progress) => {
      logger.info(`Research job ${job.id} is ${progress}% complete`);
    });

    this.researchQueue.on('completed', (job, result) => {
      logger.info(`Research job ${job.id} completed`);
    });

    this.researchQueue.on('failed', (job, err) => {
      logger.error(`Research job ${job.id} failed:`, err);
    });
  }

  /**
   * 資料收集階段
   */
  private async collectData(params: ResearchParams): Promise<RawResearchData> {
    const { company, question, sources } = params;
    const dataPromises: Promise<any>[] = [];

    // 並行收集各種資料來源
    if (sources.web_search) {
      dataPromises.push(this.searchWeb(company, question));
    }

    if (sources.company_website) {
      dataPromises.push(this.scrapeCompanyWebsite(company));
    }

    if (sources.news_apis) {
      dataPromises.push(this.searchNews(company, question));
    }

    if (sources.financial_data) {
      dataPromises.push(this.getFinancialData(company));
    }

    if (sources.social_media) {
      dataPromises.push(this.searchSocialMedia(company));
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

  private extractSuccessfulResult(result: PromiseSettledResult<any>) {
    return result.status === 'fulfilled' ? result.value : null;
  }
}
```

### 2. 資料來源管理器 (Data Sources Manager)
```typescript
// src/services/dataSourcesManager.ts
import axios from 'axios';
import puppeteer from 'puppeteer';
import { JSDOM } from 'jsdom';
import { logger } from '../utils/logger';

export class DataSourcesManager {
  private webSearchProviders: Map<string, WebSearchProvider>;
  private newsProviders: Map<string, NewsProvider>;

  constructor() {
    this.initializeProviders();
  }

  /**
   * 網路搜尋
   */
  async searchWeb(company: Company, question: string): Promise<WebSearchResult[]> {
    const searchQueries = this.generateSearchQueries(company, question);
    const results: WebSearchResult[] = [];

    for (const query of searchQueries) {
      try {
        // 使用多個搜尋提供商
        const googleResults = await this.searchGoogle(query);
        const bingResults = await this.searchBing(query);

        results.push(...googleResults, ...bingResults);
      } catch (error) {
        logger.warn(`Web search failed for query: ${query}`, error);
      }
    }

    return this.deduplicateResults(results);
  }

  /**
   * 生成搜尋關鍵詞
   */
  private generateSearchQueries(company: Company, question: string): string[] {
    const companyName = company.name;
    const industry = company.industry;

    const queries = [
      `"${companyName}" ${this.extractKeywords(question)}`,
      `${companyName} business model revenue`,
      `${companyName} funding investment`,
      `${companyName} founders team`,
      `${companyName} ${industry} market`,
      `${companyName} competition analysis`,
      `${companyName} growth strategy`,
    ];

    return queries;
  }

  /**
   * Google搜尋實現
   */
  private async searchGoogle(query: string): Promise<WebSearchResult[]> {
    const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
    const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

    if (!apiKey || !searchEngineId) {
      throw new Error('Google Search API credentials not configured');
    }

    try {
      const response = await axios.get(
        'https://www.googleapis.com/customsearch/v1',
        {
          params: {
            key: apiKey,
            cx: searchEngineId,
            q: query,
            num: 10
          }
        }
      );

      return response.data.items?.map((item: any) => ({
        title: item.title,
        url: item.link,
        description: item.snippet,
        source: 'google',
        publishedDate: null,
        credibilityScore: this.calculateCredibilityScore(item.link)
      })) || [];
    } catch (error) {
      logger.error('Google search error:', error);
      return [];
    }
  }

  /**
   * 公司網站內容爬取
   */
  async scrapeCompanyWebsite(company: Company): Promise<WebsiteContent | null> {
    if (!company.website) {
      return null;
    }

    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();

      // 設置用戶代理
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      );

      await page.goto(company.website, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // 提取結構化內容
      const content = await page.evaluate(() => {
        const getTextContent = (selector: string) => {
          const element = document.querySelector(selector);
          return element ? element.textContent?.trim() : null;
        };

        const getAllTextContent = (selector: string) => {
          const elements = document.querySelectorAll(selector);
          return Array.from(elements).map(el => el.textContent?.trim()).filter(Boolean);
        };

        return {
          title: document.title,
          description: getTextContent('meta[name="description"]'),
          mainHeadings: getAllTextContent('h1, h2'),
          aboutSection: getTextContent('[class*="about"], [id*="about"]'),
          productSections: getAllTextContent('[class*="product"], [class*="service"]'),
          teamSection: getTextContent('[class*="team"], [id*="team"]'),
          contactInfo: getTextContent('[class*="contact"], [id*="contact"]'),
          fullText: document.body.innerText?.slice(0, 10000) // 限制長度
        };
      });

      await browser.close();

      return {
        url: company.website,
        content,
        scrapedAt: new Date(),
        wordCount: content.fullText?.split(' ').length || 0
      };
    } catch (error) {
      logger.error(`Failed to scrape ${company.website}:`, error);
      return null;
    }
  }

  /**
   * 新聞搜尋
   */
  async searchNews(company: Company, question: string): Promise<NewsArticle[]> {
    const searchTerms = `${company.name} ${this.extractKeywords(question)}`;
    const results: NewsArticle[] = [];

    try {
      // NewsAPI
      const newsApiResults = await this.searchNewsAPI(searchTerms);
      results.push(...newsApiResults);

      // Google News
      const googleNewsResults = await this.searchGoogleNews(searchTerms);
      results.push(...googleNewsResults);

      // 按發布時間排序
      return results.sort((a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } catch (error) {
      logger.error('News search error:', error);
      return [];
    }
  }

  private async searchNewsAPI(query: string): Promise<NewsArticle[]> {
    const apiKey = process.env.NEWS_API_KEY;
    if (!apiKey) return [];

    try {
      const response = await axios.get('https://newsapi.org/v2/everything', {
        params: {
          q: query,
          apiKey,
          language: 'en',
          sortBy: 'relevancy',
          pageSize: 20
        }
      });

      return response.data.articles?.map((article: any) => ({
        title: article.title,
        url: article.url,
        description: article.description,
        content: article.content,
        source: article.source.name,
        publishedAt: new Date(article.publishedAt),
        credibilityScore: this.calculateNewsCredibility(article.source.name)
      })) || [];
    } catch (error) {
      logger.error('NewsAPI search error:', error);
      return [];
    }
  }

  /**
   * 財務資料獲取
   */
  async getFinancialData(company: Company): Promise<FinancialData | null> {
    // 如果公司已上市，從股票API獲取資料
    if (company.tickerSymbol) {
      return await this.getStockData(company.tickerSymbol);
    }

    // 否則從融資資料庫獲取私人公司資料
    return await this.getPrivateCompanyFinancials(company.id);
  }

  private async getStockData(ticker: string): Promise<FinancialData> {
    // 實現股票資料獲取邏輯
    // 可以使用Alpha Vantage, Yahoo Finance API等
    return {} as FinancialData;
  }

  /**
   * 可信度評分計算
   */
  private calculateCredibilityScore(url: string): number {
    const domain = new URL(url).hostname.toLowerCase();

    // 高可信度網域
    const highCredibility = [
      'crunchbase.com',
      'bloomberg.com',
      'reuters.com',
      'wsj.com',
      'ft.com',
      'forbes.com',
      'techcrunch.com'
    ];

    // 中等可信度網域
    const mediumCredibility = [
      'venturebeat.com',
      'theverge.com',
      'wired.com',
      'arstechnica.com'
    ];

    if (highCredibility.some(d => domain.includes(d))) return 0.9;
    if (mediumCredibility.some(d => domain.includes(d))) return 0.7;
    if (domain.includes('.gov') || domain.includes('.edu')) return 0.95;

    return 0.5; // 預設可信度
  }

  private calculateNewsCredibility(sourceName: string): number {
    const highCredibilitySources = [
      'Reuters', 'Bloomberg', 'Wall Street Journal',
      'Financial Times', 'Associated Press'
    ];

    const mediumCredibilitySources = [
      'TechCrunch', 'VentureBeat', 'The Verge',
      'Wired', 'Ars Technica'
    ];

    if (highCredibilitySources.includes(sourceName)) return 0.9;
    if (mediumCredibilitySources.includes(sourceName)) return 0.7;

    return 0.6;
  }
}
```

### 3. AI處理管道 (AI Processing Pipeline)
```typescript
// src/services/aiProcessingPipeline.ts
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { logger } from '../utils/logger';

export class AIProcessingPipeline {
  private openai: OpenAI;
  private anthropic: Anthropic;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
  }

  /**
   * 使用AI處理收集到的資料
   */
  async processWithAI(rawData: RawResearchData, params: ResearchParams): Promise<ProcessedData> {
    const { question, questionCategory, company } = params;

    // 根據問題類別選擇不同的處理策略
    const processor = this.getProcessorForCategory(questionCategory);

    return await processor.process(rawData, question, company);
  }

  /**
   * 根據問題類別獲取對應的處理器
   */
  private getProcessorForCategory(category: string): QuestionProcessor {
    switch (category) {
      case 'what':
        return new WhatQuestionProcessor(this.openai, this.anthropic);
      case 'why':
        return new WhyQuestionProcessor(this.openai, this.anthropic);
      case 'how':
        return new HowQuestionProcessor(this.openai, this.anthropic);
      case 'who':
        return new WhoQuestionProcessor(this.openai, this.anthropic);
      default:
        return new GeneralQuestionProcessor(this.openai, this.anthropic);
    }
  }
}

/**
 * What問題處理器 - 專注於產品和服務描述
 */
class WhatQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    const prompt = this.buildWhatPrompt(rawData, question, company);

    // 使用Claude處理複雜的分析任務
    const response = await this.anthropic.messages.create({
      model: 'claude-3-sonnet-20240229',
      max_tokens: 2000,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const analysis = response.content[0].text;

    // 使用GPT-4提取結構化資料
    const structuredData = await this.extractStructuredData(analysis, company);

    return {
      mainAnswer: analysis,
      structuredData,
      keyInsights: await this.extractKeyInsights(analysis),
      confidence: this.calculateConfidence(rawData),
      sources: this.mapSources(rawData)
    };
  }

  private buildWhatPrompt(rawData: RawResearchData, question: string, company: Company): string {
    const { websiteContent, newsArticles, webSearchResults } = rawData;

    let context = `分析以下關於 ${company.name} 公司的資料，回答問題：${question}\n\n`;

    if (websiteContent) {
      context += `公司官網內容：\n${websiteContent.content.fullText?.slice(0, 3000)}\n\n`;
    }

    if (newsArticles && newsArticles.length > 0) {
      context += `相關新聞：\n`;
      newsArticles.slice(0, 5).forEach(article => {
        context += `- ${article.title}: ${article.description}\n`;
      });
      context += '\n';
    }

    if (webSearchResults && webSearchResults.length > 0) {
      context += `搜尋結果：\n`;
      webSearchResults.slice(0, 10).forEach(result => {
        context += `- ${result.title}: ${result.description}\n`;
      });
    }

    context += `\n請基於曼報分析框架，重點分析：
1. 這間公司的核心產品或服務是什麼？
2. 目標市場和用戶群體是誰？
3. 所處的產業領域和市場定位
4. 產品的核心價值主張和差異化特點
5. 商業模式的基本構成

請提供具體、準確的分析，並標註資訊來源的可信度。如果某些資訊不確定，請明確說明。`;

    return context;
  }

  private async extractStructuredData(analysis: string, company: Company): Promise<any> {
    const prompt = `從以下分析文本中提取結構化資料，以JSON格式返回：

${analysis}

請提取以下結構：
{
  "coreProduct": "核心產品描述",
  "targetMarket": "目標市場",
  "industry": "產業分類",
  "valueProposition": "價值主張",
  "businessModel": "商業模式",
  "keyFeatures": ["特色1", "特色2", "特色3"],
  "marketPosition": "市場定位"
}`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: '你是一個專業的資料提取助手，只返回有效的JSON格式。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.1
    });

    try {
      return JSON.parse(response.choices[0].message.content || '{}');
    } catch (error) {
      logger.warn('Failed to parse structured data:', error);
      return {};
    }
  }

  private async extractKeyInsights(analysis: string): Promise<string[]> {
    const prompt = `從以下分析中提取3-5個關鍵洞察，每個洞察用一句話概括：

${analysis}

請返回格式：
1. 洞察1
2. 洞察2
3. 洞察3`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3
    });

    const insights = response.choices[0].message.content || '';
    return insights.split('\n').filter(line => line.match(/^\d+\./)).map(line => line.replace(/^\d+\.\s*/, ''));
  }

  private calculateConfidence(rawData: RawResearchData): number {
    let confidence = 0.5; // 基礎可信度

    if (rawData.websiteContent) confidence += 0.2;
    if (rawData.newsArticles && rawData.newsArticles.length > 0) confidence += 0.15;
    if (rawData.webSearchResults && rawData.webSearchResults.length > 5) confidence += 0.1;
    if (rawData.financialData) confidence += 0.05;

    return Math.min(confidence, 1.0);
  }

  private mapSources(rawData: RawResearchData): Source[] {
    const sources: Source[] = [];

    if (rawData.websiteContent) {
      sources.push({
        title: '公司官網',
        url: rawData.websiteContent.url,
        description: '公司官方網站內容',
        source_type: 'website',
        credibility_score: 0.9
      });
    }

    if (rawData.newsArticles) {
      rawData.newsArticles.forEach(article => {
        sources.push({
          title: article.title,
          url: article.url,
          description: article.description,
          source_type: 'news',
          credibility_score: article.credibilityScore,
          published_date: article.publishedAt
        });
      });
    }

    return sources;
  }
}

/**
 * Why問題處理器 - 專注於市場機會和潛力分析
 */
class WhyQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    const prompt = this.buildWhyPrompt(rawData, question, company);

    const response = await this.anthropic.messages.create({
      model: 'claude-3-sonnet-20240229',
      max_tokens: 2000,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const analysis = response.content[0].text;

    return {
      mainAnswer: analysis,
      structuredData: await this.extractMarketAnalysis(analysis),
      keyInsights: await this.extractKeyInsights(analysis),
      confidence: this.calculateConfidence(rawData),
      sources: this.mapSources(rawData)
    };
  }

  private buildWhyPrompt(rawData: RawResearchData, question: string, company: Company): string {
    let context = `分析 ${company.name} 的市場機會和發展潛力，回答：${question}\n\n`;

    // 添加市場和財務資料
    if (rawData.financialData) {
      context += `財務資料：\n${JSON.stringify(rawData.financialData, null, 2)}\n\n`;
    }

    // 添加新聞分析
    if (rawData.newsArticles) {
      context += `市場新聞分析：\n`;
      rawData.newsArticles.slice(0, 5).forEach(article => {
        context += `- ${article.title}: ${article.description}\n`;
      });
      context += '\n';
    }

    context += `請重點分析：
1. 為什麼這個產品/服務有發展潛力？
2. 市場成長的驅動因素是什麼？
3. 這個時間點的市場機會有多大？
4. 商業模式的盈利潛力如何？
5. 相較於競爭對手的優勢在哪裡？
6. 有什麼風險需要注意？

請提供基於數據的客觀分析。`;

    return context;
  }

  private async extractMarketAnalysis(analysis: string): Promise<any> {
    // 實現市場分析資料提取
    return {};
  }

  private async extractKeyInsights(analysis: string): Promise<string[]> {
    // 實現關鍵洞察提取
    return [];
  }

  private calculateConfidence(rawData: RawResearchData): number {
    // 實現可信度計算
    return 0.8;
  }

  private mapSources(rawData: RawResearchData): Source[] {
    // 實現資料來源映射
    return [];
  }
}
```

### 4. 結果合成器 (Result Synthesizer)
```typescript
// src/services/resultSynthesizer.ts
export class ResultSynthesizer {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  /**
   * 合成最終研究結果
   */
  async synthesizeResult(
    processedData: ProcessedData,
    params: ResearchParams
  ): Promise<ResearchResult> {

    // 生成follow-up問題
    const followUpQuestions = await this.generateFollowUpQuestions(
      processedData.mainAnswer,
      params.questionCategory
    );

    // 識別相關主題
    const relatedTopics = await this.identifyRelatedTopics(
      processedData.mainAnswer,
      params.company
    );

    // 生成執行摘要
    const executiveSummary = await this.generateExecutiveSummary(processedData.mainAnswer);

    return {
      query_id: params.queryId,
      answer: processedData.mainAnswer,
      executive_summary: executiveSummary,
      structured_data: processedData.structuredData,
      key_insights: processedData.keyInsights,
      sources: processedData.sources,
      confidence: processedData.confidence,
      follow_up_questions: followUpQuestions,
      related_topics: relatedTopics,
      completed_at: new Date(),
      processing_time_seconds: this.calculateProcessingTime(params.startTime)
    };
  }

  /**
   * 生成後續追問問題
   */
  private async generateFollowUpQuestions(answer: string, category: string): Promise<string[]> {
    const categoryPrompts = {
      'what': '基於以上對產品和服務的分析，生成3個深入追問的問題：',
      'why': '基於以上市場機會分析，生成3個深入追問的問題：',
      'how': '基於以上成長策略分析，生成3個深入追問的問題：',
      'who': '基於以上團隊背景分析，生成3個深入追問的問題：'
    };

    const prompt = `${categoryPrompts[category] || '基於以上分析，生成3個深入追問的問題：'}

${answer}

請生成能夠進一步深入了解的問題，格式如下：
1. 問題1
2. 問題2
3. 問題3`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7
    });

    const questions = response.choices[0].message.content || '';
    return questions.split('\n')
      .filter(line => line.match(/^\d+\./))
      .map(line => line.replace(/^\d+\.\s*/, ''));
  }

  /**
   * 識別相關主題
   */
  private async identifyRelatedTopics(answer: string, company: Company): Promise<string[]> {
    const prompt = `基於以下分析和公司 ${company.name} 的背景，識別5個相關的研究主題：

${answer}

請返回格式：
- 主題1
- 主題2
- 主題3
- 主題4
- 主題5`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6
    });

    const topics = response.choices[0].message.content || '';
    return topics.split('\n')
      .filter(line => line.startsWith('-'))
      .map(line => line.replace(/^-\s*/, ''));
  }

  private calculateProcessingTime(startTime: Date): number {
    return Math.round((Date.now() - startTime.getTime()) / 1000);
  }
}
```

### 5. 快取管理器 (Cache Manager)
```typescript
// src/services/cacheManager.ts
import Redis from 'ioredis';
import { logger } from '../utils/logger';

export class CacheManager {
  private redis: Redis;
  private readonly CACHE_TTL = 3600 * 24; // 24小時

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT || '6379'),
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3
    });
  }

  /**
   * 快取研究結果
   */
  async cacheResult(queryId: string, result: ResearchResult): Promise<void> {
    try {
      const key = `research:${queryId}`;
      await this.redis.setex(key, this.CACHE_TTL, JSON.stringify(result));
      logger.info(`Cached research result for query ${queryId}`);
    } catch (error) {
      logger.error('Failed to cache research result:', error);
    }
  }

  /**
   * 獲取快取的結果
   */
  async getCachedResult(queryId: string): Promise<ResearchResult | null> {
    try {
      const key = `research:${queryId}`;
      const cached = await this.redis.get(key);

      if (cached) {
        logger.info(`Retrieved cached result for query ${queryId}`);
        return JSON.parse(cached);
      }

      return null;
    } catch (error) {
      logger.error('Failed to retrieve cached result:', error);
      return null;
    }
  }

  /**
   * 快取公司基本資訊
   */
  async cacheCompanyData(companyId: string, data: any): Promise<void> {
    try {
      const key = `company:${companyId}`;
      await this.redis.setex(key, this.CACHE_TTL * 7, JSON.stringify(data)); // 快取7天
      logger.info(`Cached company data for ${companyId}`);
    } catch (error) {
      logger.error('Failed to cache company data:', error);
    }
  }

  /**
   * 快取搜尋結果
   */
  async cacheSearchResults(searchHash: string, results: any[]): Promise<void> {
    try {
      const key = `search:${searchHash}`;
      await this.redis.setex(key, this.CACHE_TTL, JSON.stringify(results));
    } catch (error) {
      logger.error('Failed to cache search results:', error);
    }
  }
}
```

## 🔧 配置管理

### 環境變數配置
```bash
# .env
# AI服務API Keys
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-...

# 搜尋服務
GOOGLE_SEARCH_API_KEY=...
GOOGLE_SEARCH_ENGINE_ID=...
NEWS_API_KEY=...

# 資料庫
DATABASE_URL=postgresql://...
REDIS_HOST=localhost
REDIS_PORT=6379

# 其他服務
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
```

### AI服務配置
```typescript
// src/config/aiConfig.ts
export const AI_CONFIG = {
  openai: {
    models: {
      chat: 'gpt-4-turbo-preview',
      embedding: 'text-embedding-3-large',
      analysis: 'gpt-3.5-turbo'
    },
    maxTokens: {
      chat: 4000,
      analysis: 2000
    },
    temperature: {
      factual: 0.1,
      creative: 0.7,
      analysis: 0.3
    }
  },
  anthropic: {
    models: {
      analysis: 'claude-3-sonnet-20240229',
      reasoning: 'claude-3-opus-20240229'
    },
    maxTokens: 4000
  },
  rateLimits: {
    openai: {
      requestsPerMinute: 60,
      tokensPerMinute: 40000
    },
    anthropic: {
      requestsPerMinute: 50,
      tokensPerMinute: 40000
    }
  }
};
```

## 📊 效能優化策略

### 1. 並行處理優化
```typescript
// src/utils/parallelProcessing.ts
export class ParallelProcessor {
  static async executeInBatches<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    batchSize: number = 5
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.allSettled(
        batch.map(processor)
      );

      results.push(
        ...batchResults
          .filter(result => result.status === 'fulfilled')
          .map(result => (result as PromiseFulfilledResult<R>).value)
      );
    }

    return results;
  }
}
```

### 2. 智能快取策略
```typescript
// src/services/smartCache.ts
export class SmartCache {
  private static readonly CACHE_STRATEGIES = {
    company_basic: { ttl: 7 * 24 * 3600, priority: 'high' },
    research_result: { ttl: 24 * 3600, priority: 'medium' },
    search_results: { ttl: 6 * 3600, priority: 'low' }
  };

  static shouldCache(type: string, dataSize: number): boolean {
    const strategy = this.CACHE_STRATEGIES[type];
    if (!strategy) return false;

    // 根據資料大小和優先級決定是否快取
    if (strategy.priority === 'high') return true;
    if (strategy.priority === 'medium' && dataSize < 100000) return true;
    if (strategy.priority === 'low' && dataSize < 50000) return true;

    return false;
  }
}
```

## 🧪 測試策略

### 單元測試範例
```typescript
// src/services/__tests__/researchOrchestrator.test.ts
describe('ResearchOrchestrator', () => {
  let orchestrator: ResearchOrchestrator;

  beforeEach(() => {
    orchestrator = new ResearchOrchestrator();
  });

  describe('conductResearch', () => {
    it('should successfully conduct research for What question', async () => {
      const params: ResearchParams = {
        queryId: 'test-query-1',
        company: mockCompany,
        question: '這間公司在做什麼？',
        questionCategory: 'what',
        sources: {
          web_search: true,
          company_website: true,
          news_apis: true,
          financial_data: false,
          social_media: false
        },
        startTime: new Date()
      };

      const result = await orchestrator.conductResearch(params);

      expect(result).toBeDefined();
      expect(result.query_id).toBe('test-query-1');
      expect(result.answer).toBeTruthy();
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.sources.length).toBeGreaterThan(0);
    });

    it('should handle errors gracefully', async () => {
      // 測試錯誤處理
    });
  });
});
```

## 📈 監控和日誌

### 效能監控
```typescript
// src/utils/monitoring.ts
export class ResearchMonitor {
  static trackResearchMetrics(queryId: string, metrics: ResearchMetrics) {
    logger.info('Research metrics', {
      queryId,
      processingTime: metrics.processingTimeSeconds,
      sourcesCount: metrics.sourcesCount,
      confidence: metrics.confidence,
      aiTokensUsed: metrics.aiTokensUsed
    });
  }

  static trackError(queryId: string, error: Error, stage: string) {
    logger.error('Research error', {
      queryId,
      stage,
      error: error.message,
      stack: error.stack
    });
  }
}
```

這個AI調研引擎實現指南提供了：

1. **完整的架構設計** - 模組化、可擴展的系統架構
2. **多AI服務整合** - OpenAI和Anthropic的最佳實踐
3. **智能資料收集** - 多源資料整合和處理
4. **曼報框架特化** - 針對不同問題類別的專門處理器
5. **效能優化策略** - 並行處理、智能快取、批量處理
6. **錯誤處理機制** - 健全的異常處理和恢復策略
7. **監控和測試** - 完整的監控、日誌和測試框架

開發團隊可以根據這個指南實現一個強大、可靠的AI調研引擎。