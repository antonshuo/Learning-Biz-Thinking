import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const environmentSchema = z.object({
  // Application
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().default('8000'),
  APP_NAME: z.string().default('Startup Research Platform'),
  APP_VERSION: z.string().default('1.0.0'),

  // Frontend
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DATABASE_POOL_MIN: z.string().default('2'),
  DATABASE_POOL_MAX: z.string().default('10'),

  // Redis
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  REDIS_PASSWORD: z.string().optional(),

  // JWT
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),

  // AI Services (optional for development)
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),

  // Search Services
  GOOGLE_SEARCH_API_KEY: z.string().optional(),
  GOOGLE_SEARCH_ENGINE_ID: z.string().optional(),
  NEWS_API_KEY: z.string().optional(),

  // External APIs
  CRUNCHBASE_API_KEY: z.string().optional(),
  ALPHA_VANTAGE_API_KEY: z.string().optional(),

  // Email (Optional)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  // File Storage (Optional)
  AWS_REGION: z.string().optional(),
  AWS_S3_BUCKET: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),

  // Monitoring
  SENTRY_DSN: z.string().url().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().default('900000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('100'),

  // Puppeteer
  PUPPETEER_EXECUTABLE_PATH: z.string().optional(),
  PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: z.string().default('false'),

  // Development
  DEV_SKIP_AUTH: z.string().default('false'),
  DEV_MOCK_AI_RESPONSES: z.string().default('false'),
}).transform(data => ({
  ...data,
  PORT: Number(data.PORT),
  DATABASE_POOL_MIN: Number(data.DATABASE_POOL_MIN),
  DATABASE_POOL_MAX: Number(data.DATABASE_POOL_MAX),
  SMTP_PORT: data.SMTP_PORT ? Number(data.SMTP_PORT) : undefined,
  RATE_LIMIT_WINDOW_MS: Number(data.RATE_LIMIT_WINDOW_MS),
  RATE_LIMIT_MAX_REQUESTS: Number(data.RATE_LIMIT_MAX_REQUESTS),
  PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: data.PUPPETEER_SKIP_CHROMIUM_DOWNLOAD === 'true',
  DEV_SKIP_AUTH: data.DEV_SKIP_AUTH === 'true',
  DEV_MOCK_AI_RESPONSES: data.DEV_MOCK_AI_RESPONSES === 'true',
}));

export type Environment = z.infer<typeof environmentSchema>;

let cachedEnvironment: Environment | null = null;

export function getEnvironment(): Environment {
  if (cachedEnvironment) {
    return cachedEnvironment;
  }

  try {
    cachedEnvironment = environmentSchema.parse(process.env);
    return cachedEnvironment;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Environment validation failed:');
      error.errors.forEach(err => {
        console.error(`  ${err.path.join('.')}: ${err.message}`);
      });
    } else {
      console.error('Environment validation failed:', error);
    }
    process.exit(1);
  }
}

export function validateEnvironment(): void {
  const env = getEnvironment();

  // Additional business logic validation
  if (env.NODE_ENV === 'production') {
    if (!env.SENTRY_DSN) {
      console.warn('Warning: SENTRY_DSN not set in production');
    }

    if (env.DEV_SKIP_AUTH) {
      console.error('Error: DEV_SKIP_AUTH should not be enabled in production');
      process.exit(1);
    }

    if (env.DEV_MOCK_AI_RESPONSES) {
      console.error('Error: DEV_MOCK_AI_RESPONSES should not be enabled in production');
      process.exit(1);
    }
  }

  console.log(`✅ Environment validated for ${env.NODE_ENV}`);
}

// Export environment for easy access
export const env = getEnvironment();