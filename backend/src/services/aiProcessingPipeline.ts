import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/environment';
import { logger } from '../utils/logger';
import { Company, Source, FrameworkCategory } from '../types';
import { RawResearchData } from './dataSourcesManager';

export interface ProcessedData {
  mainAnswer: string;
  structuredData: any;
  keyInsights: string[];
  confidence: number;
  sources: Source[];
}

export interface ResearchParams {
  queryId: string;
  company: Company;
  question: string;
  questionCategory?: FrameworkCategory;
  sources: {
    web_search?: boolean;
    company_website?: boolean;
    news_apis?: boolean;
    financial_data?: boolean;
    social_media?: boolean;
  };
  startTime: Date;
}

/**
 * AI Processing Pipeline
 * Handles the AI analysis of collected research data
 */
export class AIProcessingPipeline {
  private openai: OpenAI;
  private anthropic: Anthropic;

  constructor() {
    this.openai = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
      timeout: 60000 // 60 second timeout
    });

    this.anthropic = new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY,
      timeout: 60000
    });
  }

  /**
   * Process raw research data using AI
   */
  async processWithAI(rawData: RawResearchData, params: ResearchParams): Promise<ProcessedData> {
    const { question, questionCategory, company } = params;

    logger.info(`Processing research data with AI for company: ${company.name}`, {
      queryId: params.queryId,
      questionCategory,
      hasWebsiteContent: !!rawData.websiteContent,
      newsCount: rawData.newsArticles?.length || 0,
      searchResultsCount: rawData.webSearchResults?.length || 0
    });

    // Get processor based on question category
    const processor = this.getProcessorForCategory(questionCategory);

    try {
      const result = await processor.process(rawData, question, company);

      logger.info(`AI processing completed for query: ${params.queryId}`, {
        confidence: result.confidence,
        insightsCount: result.keyInsights.length,
        sourcesCount: result.sources.length
      });

      return result;
    } catch (error) {
      logger.error(`AI processing failed for query: ${params.queryId}`, error);
      throw error;
    }
  }

  /**
   * Get appropriate processor based on question category
   */
  private getProcessorForCategory(category?: FrameworkCategory): QuestionProcessor {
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
 * Base interface for question processors
 */
interface QuestionProcessor {
  process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData>;
}

/**
 * What Question Processor - focuses on products and services
 */
class WhatQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    const prompt = this.buildWhatPrompt(rawData, question, company);

    // Use Claude for complex analysis
    const response = await this.anthropic.messages.create({
      model: 'claude-3-sonnet-20240229',
      max_tokens: 2500,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3
    });

    const analysis = response.content[0].type === 'text' ? response.content[0].text : '';

    // Extract structured data using GPT-4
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

    let context = `請基於曼報(Manny)分析框架，深入分析 ${company.name} 公司，回答問題：${question}\n\n`;

    // Add company basic info
    context += `公司基本資訊：\n`;
    context += `- 公司名稱：${company.name}\n`;
    if (company.industry) context += `- 產業：${company.industry}\n`;
    if (company.founded_year) context += `- 成立年份：${company.founded_year}\n`;
    if (company.website) context += `- 官網：${company.website}\n`;
    context += '\n';

    // Add website content
    if (websiteContent) {
      context += `官網內容分析：\n`;
      context += `標題：${websiteContent.title}\n`;
      if (websiteContent.description) context += `描述：${websiteContent.description}\n`;

      if (websiteContent.mainHeadings.length > 0) {
        context += `主要標題：${websiteContent.mainHeadings.slice(0, 5).join('、')}\n`;
      }

      if (websiteContent.aboutSection) {
        context += `關於我們：${websiteContent.aboutSection.slice(0, 500)}...\n`;
      }

      if (websiteContent.productSections.length > 0) {
        context += `產品/服務：${websiteContent.productSections.slice(0, 3).join('、')}\n`;
      }

      context += `完整內容摘要：${websiteContent.fullText.slice(0, 2000)}...\n\n`;
    }

    // Add news articles
    if (newsArticles && newsArticles.length > 0) {
      context += `相關新聞報導：\n`;
      newsArticles.slice(0, 5).forEach((article, index) => {
        context += `${index + 1}. ${article.title}\n`;
        context += `   來源：${article.source} (可信度：${article.credibilityScore})\n`;
        context += `   摘要：${article.description}\n`;
        if (article.content) {
          context += `   內容：${article.content.slice(0, 300)}...\n`;
        }
        context += '\n';
      });
    }

    // Add search results
    if (webSearchResults && webSearchResults.length > 0) {
      context += `網路搜尋結果：\n`;
      webSearchResults.slice(0, 8).forEach((result, index) => {
        context += `${index + 1}. ${result.title}\n`;
        context += `   來源：${result.url} (可信度：${result.credibilityScore})\n`;
        context += `   描述：${result.description}\n\n`;
      });
    }

    context += `\n請基於曼報分析框架，重點回答以下面向：
1. 這間公司的核心產品或服務是什麼？
2. 目標市場和用戶群體是誰？
3. 所處的產業領域和市場定位如何？
4. 產品的核心價值主張和差異化特點是什麼？
5. 商業模式的基本構成如何？

請提供具體、準確的分析，並在回答中標註資訊來源。如果某些資訊不確定或缺乏可靠來源，請明確說明。
回答請使用繁體中文，並保持客觀、專業的分析語調。`;

    return context;
  }

  private async extractStructuredData(analysis: string, company: Company): Promise<any> {
    const prompt = `請從以下分析文本中提取結構化資訊，以JSON格式返回：

${analysis}

請提取以下結構的JSON：
{
  "coreProduct": "核心產品描述",
  "targetMarket": "目標市場",
  "industry": "產業分類",
  "valueProposition": "價值主張",
  "businessModel": "商業模式",
  "keyFeatures": ["特色1", "特色2", "特色3"],
  "marketPosition": "市場定位",
  "competitiveAdvantage": "競爭優勢"
}

只返回有效的JSON格式，不要包含其他文字。`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: '你是一個專業的資料提取助手，只返回有效的JSON格式。' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 1000
      });

      const content = response.choices[0].message.content || '{}';
      return JSON.parse(content);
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
3. 洞察3

只返回洞察內容，不要額外說明。`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 500
      });

      const insights = response.choices[0].message.content || '';
      return insights.split('\n')
        .filter(line => line.match(/^\d+\./))
        .map(line => line.replace(/^\d+\.\s*/, ''))
        .slice(0, 5);
    } catch (error) {
      logger.warn('Failed to extract key insights:', error);
      return [];
    }
  }

  private calculateConfidence(rawData: RawResearchData): number {
    let confidence = 0.5; // Base confidence

    if (rawData.websiteContent) confidence += 0.2;
    if (rawData.newsArticles && rawData.newsArticles.length > 0) confidence += 0.15;
    if (rawData.webSearchResults && rawData.webSearchResults.length > 5) confidence += 0.1;
    if (rawData.financialData) confidence += 0.05;

    // Adjust based on source quality
    if (rawData.newsArticles) {
      const avgCredibility = rawData.newsArticles.reduce((sum, article) => sum + article.credibilityScore, 0) / rawData.newsArticles.length;
      confidence += (avgCredibility - 0.5) * 0.1;
    }

    return Math.min(Math.max(confidence, 0.1), 1.0);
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
      rawData.newsArticles.slice(0, 10).forEach(article => {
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

    if (rawData.webSearchResults) {
      rawData.webSearchResults.slice(0, 5).forEach(result => {
        sources.push({
          title: result.title,
          url: result.url,
          description: result.description,
          source_type: 'website',
          credibility_score: result.credibilityScore
        });
      });
    }

    return sources;
  }
}

/**
 * Why Question Processor - focuses on market opportunities and potential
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
      max_tokens: 2500,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3
    });

    const analysis = response.content[0].type === 'text' ? response.content[0].text : '';

    return {
      mainAnswer: analysis,
      structuredData: await this.extractMarketAnalysis(analysis),
      keyInsights: await this.extractKeyInsights(analysis),
      confidence: this.calculateConfidence(rawData),
      sources: this.mapSources(rawData)
    };
  }

  private buildWhyPrompt(rawData: RawResearchData, question: string, company: Company): string {
    let context = `基於曼報分析框架，深入分析 ${company.name} 的市場機會和發展潛力，回答：${question}\n\n`;

    // Add context similar to What processor but focused on market opportunities
    // ... (similar structure but focused on market analysis)

    context += `請重點分析：
1. 為什麼這個產品/服務有發展潛力或「搞頭」？
2. 市場成長的驅動因素是什麼？
3. 這個時間點的市場機會有多大？
4. 商業模式的盈利潛力如何？
5. 相較於競爭對手的優勢在哪裡？
6. 有什麼潛在風險需要注意？

請提供基於數據和事實的客觀分析，並保持繁體中文回答。`;

    return context;
  }

  private async extractMarketAnalysis(analysis: string): Promise<any> {
    // Similar to extractStructuredData but focused on market analysis
    return {};
  }

  private async extractKeyInsights(analysis: string): Promise<string[]> {
    // Similar implementation
    return [];
  }

  private calculateConfidence(rawData: RawResearchData): number {
    // Similar implementation
    return 0.8;
  }

  private mapSources(rawData: RawResearchData): Source[] {
    // Similar implementation
    return [];
  }
}

/**
 * How Question Processor - focuses on growth strategies and methods
 */
class HowQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    // Implementation similar to other processors but focused on growth strategies
    const analysis = "Placeholder for How analysis";

    return {
      mainAnswer: analysis,
      structuredData: {},
      keyInsights: [],
      confidence: 0.7,
      sources: []
    };
  }
}

/**
 * Who Question Processor - focuses on founders and team
 */
class WhoQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    // Implementation similar to other processors but focused on team analysis
    const analysis = "Placeholder for Who analysis";

    return {
      mainAnswer: analysis,
      structuredData: {},
      keyInsights: [],
      confidence: 0.7,
      sources: []
    };
  }
}

/**
 * General Question Processor - for questions that don't fit specific categories
 */
class GeneralQuestionProcessor implements QuestionProcessor {
  constructor(
    private openai: OpenAI,
    private anthropic: Anthropic
  ) {}

  async process(rawData: RawResearchData, question: string, company: Company): Promise<ProcessedData> {
    // General purpose analysis
    const analysis = "Placeholder for general analysis";

    return {
      mainAnswer: analysis,
      structuredData: {},
      keyInsights: [],
      confidence: 0.6,
      sources: []
    };
  }
}