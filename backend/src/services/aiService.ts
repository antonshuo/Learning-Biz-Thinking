import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/environment';
import { logger } from '../utils/logger';

/**
 * AI Service - Wrapper for OpenAI and Anthropic APIs
 */
export class AIService {
  private openai: OpenAI;
  private anthropic: Anthropic;
  private defaultModel: 'openai' | 'anthropic';

  constructor(defaultModel: 'openai' | 'anthropic' = 'openai') {
    this.defaultModel = defaultModel;

    if (env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: env.OPENAI_API_KEY,
        timeout: 60000,
      });
    }

    if (env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({
        apiKey: env.ANTHROPIC_API_KEY,
        timeout: 60000,
      });
    }
  }

  /**
   * Generate text completion using OpenAI
   */
  async generateWithOpenAI(
    prompt: string,
    options: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      systemPrompt?: string;
    } = {}
  ): Promise<string> {
    try {
      const {
        model = 'gpt-4-turbo-preview',
        temperature = 0.7,
        maxTokens = 2000,
        systemPrompt = 'You are a helpful research assistant specializing in startup analysis.',
      } = options;

      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ];

      const response = await this.openai.chat.completions.create({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content in OpenAI response');
      }

      logger.info('OpenAI completion generated', {
        model,
        tokens: response.usage?.total_tokens,
      });

      return content;
    } catch (error) {
      logger.error('Error generating with OpenAI:', error);
      throw error;
    }
  }

  /**
   * Generate text completion using Anthropic Claude
   */
  async generateWithClaude(
    prompt: string,
    options: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      systemPrompt?: string;
    } = {}
  ): Promise<string> {
    try {
      const {
        model = 'claude-3-sonnet-20240229',
        temperature = 0.7,
        maxTokens = 2000,
        systemPrompt = 'You are a helpful research assistant specializing in startup analysis.',
      } = options;

      const response = await this.anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected content type from Claude');
      }

      logger.info('Claude completion generated', {
        model,
        tokens: response.usage.input_tokens + response.usage.output_tokens,
      });

      return content.text;
    } catch (error) {
      logger.error('Error generating with Claude:', error);
      throw error;
    }
  }

  /**
   * Generate text using the default model
   */
  async generate(
    prompt: string,
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      systemPrompt?: string;
      provider?: 'openai' | 'anthropic';
    }
  ): Promise<string> {
    const provider = options?.provider || this.defaultModel;

    if (provider === 'openai') {
      return this.generateWithOpenAI(prompt, options);
    } else {
      return this.generateWithClaude(prompt, options);
    }
  }

  /**
   * Generate follow-up questions based on context
   */
  async generateFollowUpQuestions(
    context: string,
    questionType: 'why' | 'is_it_true' = 'why'
  ): Promise<string[]> {
    const prompts = {
      why: `基於以下內容，生成5個深入的「為什麼」問題，幫助深入理解背後的原因和動機：

${context}

請只回傳問題列表，每行一個問題。`,
      is_it_true: `基於以下內容，生成5個批判性思考的問題，用於驗證資訊的可靠性和真實性：

${context}

請只回傳問題列表，每行一個問題。`,
    };

    const response = await this.generate(prompts[questionType], {
      temperature: 0.8,
      maxTokens: 500,
      systemPrompt:
        'You are a critical thinking expert who helps users ask deeper questions.',
    });

    // Parse the response into an array of questions
    const questions = response
      .split('\n')
      .map((q) => q.trim())
      .filter((q) => q.length > 0)
      .map((q) => q.replace(/^\d+\.\s*/, '')) // Remove numbering
      .slice(0, 5);

    return questions;
  }

  /**
   * Summarize text content
   */
  async summarize(
    text: string,
    options: {
      maxLength?: number;
      focus?: string;
    } = {}
  ): Promise<string> {
    const { maxLength = 300, focus } = options;

    const prompt = `請總結以下內容${focus ? `，重點關注${focus}` : ''}：

${text}

請提供簡潔的總結（約${maxLength}字以內）。`;

    return this.generate(prompt, {
      temperature: 0.5,
      maxTokens: Math.floor(maxLength * 1.5),
      systemPrompt: 'You are an expert at summarizing complex information concisely.',
    });
  }

  /**
   * Extract key insights from text
   */
  async extractInsights(text: string, category?: string): Promise<string[]> {
    const prompt = `從以下內容中提取3-5個關鍵洞察${category ? `（${category}方面）` : ''}：

${text}

請只回傳洞察列表，每行一個洞察。`;

    const response = await this.generate(prompt, {
      temperature: 0.6,
      maxTokens: 500,
      systemPrompt: 'You are an expert at identifying key insights from research data.',
    });

    const insights = response
      .split('\n')
      .map((i) => i.trim())
      .filter((i) => i.length > 0)
      .map((i) => i.replace(/^\d+\.\s*/, ''))
      .slice(0, 5);

    return insights;
  }

  /**
   * Answer a research question based on collected data
   */
  async answerResearchQuestion(
    question: string,
    context: string,
    category?: string
  ): Promise<{
    answer: string;
    insights: string[];
    confidence: number;
  }> {
    const categoryContext = category
      ? `這是一個關於「${category}」的問題。`
      : '';

    const prompt = `${categoryContext}

問題：${question}

參考資料：
${context}

請基於以上參考資料回答問題，並：
1. 提供詳細且結構化的答案
2. 列出3-5個關鍵洞察
3. 評估答案的可信度（0-1之間）

請以JSON格式回應：
{
  "answer": "詳細答案",
  "insights": ["洞察1", "洞察2", ...],
  "confidence": 0.85
}`;

    const response = await this.generate(prompt, {
      temperature: 0.6,
      maxTokens: 1500,
      systemPrompt:
        'You are a research analyst who provides well-structured answers with clear insights.',
    });

    try {
      // Try to parse JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }
    } catch (error) {
      logger.warn('Failed to parse JSON from AI response, using fallback');
    }

    // Fallback: extract insights manually
    const insights = await this.extractInsights(response, category);

    return {
      answer: response,
      insights,
      confidence: 0.7,
    };
  }
}

// Export singleton instance
export const aiService = new AIService(
  env.ANTHROPIC_API_KEY ? 'anthropic' : 'openai'
);