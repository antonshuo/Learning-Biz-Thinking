import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/environment';
import { logger } from '../utils/logger';
import { Company, ResearchResult } from '../types';
import { ProcessedData, ResearchParams } from './aiProcessingPipeline';

/**
 * Result Synthesizer
 * Combines processed AI data into final research results
 */
export class ResultSynthesizer {
  private openai: OpenAI;
  private anthropic: Anthropic;

  constructor() {
    this.openai = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
      timeout: 30000
    });

    this.anthropic = new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY,
      timeout: 30000
    });
  }

  /**
   * Synthesize final research result
   */
  async synthesizeResult(
    processedData: ProcessedData,
    params: ResearchParams
  ): Promise<ResearchResult> {
    const { queryId, company, question, questionCategory } = params;

    logger.info(`Synthesizing research result for query: ${queryId}`, {
      company: company.name,
      questionCategory,
      confidence: processedData.confidence
    });

    try {
      // Generate follow-up questions
      const followUpQuestions = await this.generateFollowUpQuestions(
        processedData.mainAnswer,
        questionCategory || 'general',
        company
      );

      // Identify related topics
      const relatedTopics = await this.identifyRelatedTopics(
        processedData.mainAnswer,
        company
      );

      // Generate executive summary
      const executiveSummary = await this.generateExecutiveSummary(
        processedData.mainAnswer,
        company
      );

      const result: ResearchResult = {
        id: '', // Will be set when saving to DB
        query_id: queryId,
        answer: processedData.mainAnswer,
        executive_summary: executiveSummary,
        structured_data: processedData.structuredData,
        key_insights: processedData.keyInsights,
        sources: processedData.sources,
        confidence: processedData.confidence,
        follow_up_questions: followUpQuestions,
        related_topics: relatedTopics,
        metadata: {
          processing_time_seconds: this.calculateProcessingTime(params.startTime),
          question_category: questionCategory,
          sources_used: Object.keys(params.sources).filter(key => params.sources[key as keyof typeof params.sources]),
          company_info: {
            name: company.name,
            industry: company.industry,
            founded_year: company.founded_year
          }
        },
        created_at: new Date(),
        updated_at: new Date()
      };

      logger.info(`Research result synthesized successfully for query: ${queryId}`, {
        followUpCount: followUpQuestions.length,
        relatedTopicsCount: relatedTopics.length,
        confidence: result.confidence
      });

      return result;
    } catch (error) {
      logger.error(`Failed to synthesize result for query: ${queryId}`, error);
      throw error;
    }
  }

  /**
   * Generate follow-up questions based on the analysis
   */
  private async generateFollowUpQuestions(
    answer: string,
    category: string,
    company: Company
  ): Promise<string[]> {
    const categoryPrompts = {
      'what': `基於以上對 ${company.name} 產品和服務的分析，生成3個值得深入追問的問題：`,
      'why': `基於以上對 ${company.name} 市場機會的分析，生成3個值得深入追問的問題：`,
      'how': `基於以上對 ${company.name} 成長策略的分析，生成3個值得深入追問的問題：`,
      'who': `基於以上對 ${company.name} 團隊背景的分析，生成3個值得深入追問的問題：`,
      'general': `基於以上對 ${company.name} 的分析，生成3個值得深入追問的問題：`
    };

    const prompt = `${categoryPrompts[category] || categoryPrompts.general}

分析內容：
${answer.slice(0, 2000)}...

請生成能夠進一步深入了解的問題，這些問題應該：
1. 基於已有分析的基礎上深入挖掘
2. 具有實際的商業洞察價值
3. 適合進一步調研

請直接列出問題，每行一個，不需要編號：`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: '你是一個專業的商業分析師，善於提出深入而有價值的追問問題。'
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 300
      });

      const questions = response.choices[0].message.content || '';
      return questions.split('\n')
        .filter(line => line.trim().length > 10)
        .map(line => line.trim())
        .slice(0, 5);
    } catch (error) {
      logger.warn('Failed to generate follow-up questions:', error);
      return [];
    }
  }

  /**
   * Identify related research topics
   */
  private async identifyRelatedTopics(answer: string, company: Company): Promise<string[]> {
    const prompt = `基於以下對 ${company.name} 的分析，識別5個相關的研究主題：

分析內容：
${answer.slice(0, 2000)}...

請列出與這間公司相關的研究主題，這些主題應該：
1. 與公司業務相關但角度不同
2. 有助於更全面了解公司
3. 具有商業分析價值

請直接列出主題，每行一個，不需要編號：`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: '你是一個專業的商業研究顧問，善於識別相關的研究方向。'
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.6,
        max_tokens: 250
      });

      const topics = response.choices[0].message.content || '';
      return topics.split('\n')
        .filter(line => line.trim().length > 5)
        .map(line => line.trim())
        .slice(0, 5);
    } catch (error) {
      logger.warn('Failed to identify related topics:', error);
      return [];
    }
  }

  /**
   * Generate executive summary
   */
  private async generateExecutiveSummary(answer: string, company: Company): Promise<string> {
    const prompt = `請為以下關於 ${company.name} 的深度分析撰寫一段執行摘要（100-150字）：

完整分析：
${answer}

執行摘要應該：
1. 概括最重要的發現
2. 突出關鍵洞察
3. 保持客觀和專業
4. 適合高管快速了解

請只返回摘要內容，不要包含其他說明：`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: '你是一個專業的商業分析師，善於撰寫簡潔而有洞察力的執行摘要。'
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 200
      });

      return response.choices[0].message.content?.trim() || '';
    } catch (error) {
      logger.warn('Failed to generate executive summary:', error);
      return ''; // Return empty string if generation fails
    }
  }

  /**
   * Calculate processing time in seconds
   */
  private calculateProcessingTime(startTime: Date): number {
    return Math.round((Date.now() - startTime.getTime()) / 1000);
  }

  /**
   * Generate Angela-style follow-up questions
   */
  async generateAngelaQuestions(
    answer: string,
    company: Company,
    originalQuestion: string
  ): Promise<{ whyQuestions: string[]; reallyQuestions: string[] }> {
    const whyPrompt = `基於對 ${company.name} 的分析，運用 Angela 的「為什麼？」反覆提問方式，生成3個深度追問：

原始問題：${originalQuestion}
分析結果：${answer.slice(0, 1500)}...

請生成「為什麼？」類型的追問，挖掘更深層的原因和動機。每行一個問題：`;

    const reallyPrompt = `基於對 ${company.name} 的分析，運用 Angela 的「是嗎？」質疑方式，生成3個批判性思考問題：

原始問題：${originalQuestion}
分析結果：${answer.slice(0, 1500)}...

請生成「是嗎？」類型的質疑問題，挑戰假設和驗證事實。每行一個問題：`;

    try {
      const [whyResponse, reallyResponse] = await Promise.all([
        this.openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: '你是 Angela，善於通過「為什麼？」的反覆提問挖掘深層原因。'
            },
            { role: 'user', content: whyPrompt }
          ],
          temperature: 0.7,
          max_tokens: 200
        }),
        this.openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: '你是 Angela，善於通過「是嗎？」的質疑方式進行批判性思考。'
            },
            { role: 'user', content: reallyPrompt }
          ],
          temperature: 0.7,
          max_tokens: 200
        })
      ]);

      const whyQuestions = (whyResponse.choices[0].message.content || '')
        .split('\n')
        .filter(line => line.trim().length > 10)
        .map(line => line.trim())
        .slice(0, 3);

      const reallyQuestions = (reallyResponse.choices[0].message.content || '')
        .split('\n')
        .filter(line => line.trim().length > 10)
        .map(line => line.trim())
        .slice(0, 3);

      return { whyQuestions, reallyQuestions };
    } catch (error) {
      logger.warn('Failed to generate Angela questions:', error);
      return { whyQuestions: [], reallyQuestions: [] };
    }
  }
}