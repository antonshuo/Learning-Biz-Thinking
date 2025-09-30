import axios from 'axios';
import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import { env } from '../config/environment';
import { logger } from '../utils/logger';
import { Company } from '../types';

export interface WebSearchResult {
  title: string;
  url: string;
  description: string;
  source: string;
  publishedDate?: Date;
  credibilityScore: number;
}

export interface NewsArticle {
  title: string;
  url: string;
  description: string;
  content?: string;
  source: string;
  publishedAt: Date;
  credibilityScore: number;
}

export interface WebsiteContent {
  url: string;
  title: string;
  description?: string;
  mainHeadings: string[];
  aboutSection?: string;
  productSections: string[];
  teamSection?: string;
  contactInfo?: string;
  fullText: string;
  scrapedAt: Date;
  wordCount: number;
}

export interface RawResearchData {
  webSearchResults?: WebSearchResult[];
  websiteContent?: WebsiteContent;
  newsArticles?: NewsArticle[];
  socialMediaData?: any;
  financialData?: any;
  collectedAt: Date;
}

/**
 * Data Sources Manager
 * Responsible for collecting data from various sources
 */
export class DataSourcesManager {
  private readonly credibilityScores = {
    high: ['crunchbase.com', 'bloomberg.com', 'reuters.com', 'wsj.com', 'ft.com', 'forbes.com', 'techcrunch.com'],
    medium: ['venturebeat.com', 'theverge.com', 'wired.com', 'arstechnica.com'],
    gov_edu: ['.gov', '.edu']
  };

  /**
   * Web search using Google Custom Search API
   */
  async searchWeb(company: Company, question: string): Promise<WebSearchResult[]> {
    if (!env.GOOGLE_SEARCH_API_KEY || !env.GOOGLE_SEARCH_ENGINE_ID) {
      logger.warn('Google Search API not configured, skipping web search');
      return [];
    }

    const searchQueries = this.generateSearchQueries(company, question);
    const results: WebSearchResult[] = [];

    for (const query of searchQueries.slice(0, 3)) { // Limit to 3 queries to avoid API limits
      try {
        const googleResults = await this.searchGoogle(query);
        results.push(...googleResults);

        // Add small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        logger.warn(`Web search failed for query: ${query}`, error);
      }
    }

    return this.deduplicateResults(results);
  }

  /**
   * Generate search queries based on company and question
   */
  private generateSearchQueries(company: Company, question: string): string[] {
    const companyName = company.name;
    const industry = company.industry || '';

    const keywords = this.extractKeywords(question);

    return [
      `"${companyName}" ${keywords.join(' ')}`,
      `${companyName} business model revenue`,
      `${companyName} funding investment`,
      `${companyName} founders team`,
      `${companyName} ${industry} market`,
      `${companyName} competition analysis`,
      `${companyName} growth strategy`
    ];
  }

  /**
   * Extract keywords from question
   */
  private extractKeywords(question: string): string[] {
    // Simple keyword extraction
    const stopWords = ['什麼', '為什麼', '怎麼', '如何', '是', '的', '了', '在', '有', '這', '那', '會', '能', '要'];
    const words = question.split(/\s+/).filter(word =>
      word.length > 1 && !stopWords.includes(word)
    );
    return words.slice(0, 5); // Take first 5 relevant words
  }

  /**
   * Search using Google Custom Search API
   */
  private async searchGoogle(query: string): Promise<WebSearchResult[]> {
    try {
      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: env.GOOGLE_SEARCH_API_KEY,
          cx: env.GOOGLE_SEARCH_ENGINE_ID,
          q: query,
          num: 10
        },
        timeout: 10000
      });

      return (response.data.items || []).map((item: any) => ({
        title: item.title,
        url: item.link,
        description: item.snippet,
        source: 'google',
        publishedDate: null,
        credibilityScore: this.calculateCredibilityScore(item.link)
      }));
    } catch (error) {
      logger.error('Google search error:', error);
      return [];
    }
  }

  /**
   * Scrape company website
   */
  async scrapeCompanyWebsite(company: Company): Promise<WebsiteContent | null> {
    if (!company.website) {
      return null;
    }

    try {
      logger.info(`Scraping company website: ${company.website}`);

      const browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ],
        executablePath: env.PUPPETEER_EXECUTABLE_PATH
      });

      const page = await browser.newPage();

      // Set user agent
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      );

      // Set viewport
      await page.setViewport({ width: 1920, height: 1080 });

      // Navigate to website
      await page.goto(company.website, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // Extract content
      const content = await page.evaluate(() => {
        const getTextContent = (selector: string): string | null => {
          const element = document.querySelector(selector);
          return element ? element.textContent?.trim() || null : null;
        };

        const getAllTextContent = (selector: string): string[] => {
          const elements = document.querySelectorAll(selector);
          return Array.from(elements)
            .map(el => el.textContent?.trim())
            .filter(Boolean) as string[];
        };

        return {
          title: document.title,
          description: getTextContent('meta[name="description"]'),
          mainHeadings: getAllTextContent('h1, h2'),
          aboutSection: getTextContent('[class*="about"], [id*="about"], [data-testid*="about"]'),
          productSections: getAllTextContent('[class*="product"], [class*="service"], [class*="feature"]'),
          teamSection: getTextContent('[class*="team"], [id*="team"], [data-testid*="team"]'),
          contactInfo: getTextContent('[class*="contact"], [id*="contact"], [data-testid*="contact"]'),
          fullText: document.body.innerText?.slice(0, 15000) || '' // Limit to 15k chars
        };
      });

      await browser.close();

      const websiteContent: WebsiteContent = {
        url: company.website,
        title: content.title,
        description: content.description || undefined,
        mainHeadings: content.mainHeadings,
        aboutSection: content.aboutSection || undefined,
        productSections: content.productSections,
        teamSection: content.teamSection || undefined,
        contactInfo: content.contactInfo || undefined,
        fullText: content.fullText,
        scrapedAt: new Date(),
        wordCount: content.fullText.split(' ').length
      };

      logger.info(`Successfully scraped ${company.website}`, {
        wordCount: websiteContent.wordCount,
        headingsCount: websiteContent.mainHeadings.length
      });

      return websiteContent;
    } catch (error) {
      logger.error(`Failed to scrape ${company.website}:`, error);
      return null;
    }
  }

  /**
   * Search news using NewsAPI
   */
  async searchNews(company: Company, question: string): Promise<NewsArticle[]> {
    if (!env.NEWS_API_KEY) {
      logger.warn('NewsAPI key not configured, skipping news search');
      return [];
    }

    const searchTerms = `${company.name} ${this.extractKeywords(question).join(' ')}`;

    try {
      const response = await axios.get('https://newsapi.org/v2/everything', {
        params: {
          q: searchTerms,
          apiKey: env.NEWS_API_KEY,
          language: 'en',
          sortBy: 'relevancy',
          pageSize: 20,
          from: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString() // Last 90 days
        },
        timeout: 10000
      });

      return (response.data.articles || []).map((article: any) => ({
        title: article.title,
        url: article.url,
        description: article.description || '',
        content: article.content,
        source: article.source.name,
        publishedAt: new Date(article.publishedAt),
        credibilityScore: this.calculateNewsCredibility(article.source.name)
      }));
    } catch (error) {
      logger.error('NewsAPI search error:', error);
      return [];
    }
  }

  /**
   * Calculate credibility score for a URL
   */
  private calculateCredibilityScore(url: string): number {
    try {
      const domain = new URL(url).hostname.toLowerCase();

      if (this.credibilityScores.high.some(d => domain.includes(d))) {
        return 0.9;
      }

      if (this.credibilityScores.medium.some(d => domain.includes(d))) {
        return 0.7;
      }

      if (this.credibilityScores.gov_edu.some(d => domain.includes(d))) {
        return 0.95;
      }

      return 0.5; // Default credibility
    } catch {
      return 0.3; // Invalid URL
    }
  }

  /**
   * Calculate news source credibility
   */
  private calculateNewsCredibility(sourceName: string): number {
    const highCredibilitySources = [
      'Reuters', 'Bloomberg', 'Wall Street Journal',
      'Financial Times', 'Associated Press', 'BBC News'
    ];

    const mediumCredibilitySources = [
      'TechCrunch', 'VentureBeat', 'The Verge',
      'Wired', 'Ars Technica', 'Fortune'
    ];

    if (highCredibilitySources.includes(sourceName)) return 0.9;
    if (mediumCredibilitySources.includes(sourceName)) return 0.7;

    return 0.6;
  }

  /**
   * Remove duplicate search results
   */
  private deduplicateResults(results: WebSearchResult[]): WebSearchResult[] {
    const seen = new Set<string>();
    return results.filter(result => {
      const key = result.url;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Get financial data (placeholder for now)
   */
  async getFinancialData(company: Company): Promise<any> {
    // This would integrate with financial data APIs
    // For now, return null
    return null;
  }

  /**
   * Search social media (placeholder for now)
   */
  async searchSocialMedia(company: Company): Promise<any> {
    // This would integrate with social media APIs
    // For now, return null
    return null;
  }
}