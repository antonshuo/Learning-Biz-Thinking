import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { logger } from '../utils/logger';
import { ApiResponse, ValidationError } from '../types';

/**
 * Request body validation middleware
 */
export function validateRequest(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      logger.warn('Request validation failed', {
        path: req.path,
        method: req.method,
        errors: validationErrors,
        body: req.body
      });

      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        details: validationErrors
      };

      res.status(400).json(response);
      return;
    }

    // Replace request body with validated data
    req.body = value;
    next();
  };
}

/**
 * Query parameters validation middleware
 */
export function validateQuery(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      logger.warn('Query validation failed', {
        path: req.path,
        method: req.method,
        errors: validationErrors,
        query: req.query
      });

      const response: ApiResponse = {
        success: false,
        error: 'Query validation failed',
        details: validationErrors
      };

      res.status(400).json(response);
      return;
    }

    req.query = value;
    next();
  };
}

/**
 * Path parameters validation middleware
 */
export function validateParams(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params);

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      logger.warn('Params validation failed', {
        path: req.path,
        method: req.method,
        errors: validationErrors,
        params: req.params
      });

      const response: ApiResponse = {
        success: false,
        error: 'Invalid parameters',
        details: validationErrors
      };

      res.status(400).json(response);
      return;
    }

    req.params = value;
    next();
  };
}

// Common validation schemas
export const commonSchemas = {
  uuid: Joi.string().uuid({ version: 'uuidv4' }),
  email: Joi.string().email(),
  password: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  pagination: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(10),
    offset: Joi.number().integer().min(0).default(0)
  }),
  timestamp: Joi.date().iso(),
  url: Joi.string().uri(),
  nonEmptyString: Joi.string().trim().min(1)
};

// Request-specific validation schemas
export const authSchemas = {
  register: Joi.object({
    email: commonSchemas.email.required(),
    password: commonSchemas.password.required(),
    first_name: commonSchemas.nonEmptyString.required(),
    last_name: commonSchemas.nonEmptyString.required()
  }),

  login: Joi.object({
    email: commonSchemas.email.required(),
    password: Joi.string().required()
  }),

  refreshToken: Joi.object({
    refresh_token: Joi.string().required()
  })
};

export const companySchemas = {
  search: Joi.object({
    industry: Joi.string().optional(),
    funding_stage: Joi.array().items(
      Joi.string().valid('pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'ipo', 'acquired')
    ).optional(),
    founded_after: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    founded_before: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    employee_count_min: Joi.number().integer().min(0).optional(),
    employee_count_max: Joi.number().integer().min(0).optional(),
    headquarters: Joi.array().items(Joi.string()).optional(),
    limit: Joi.number().integer().min(1).max(100).default(10),
    offset: Joi.number().integer().min(0).default(0)
  }),

  params: Joi.object({
    id: commonSchemas.uuid.required()
  })
};

export const sessionSchemas = {
  create: Joi.object({
    company_id: commonSchemas.uuid.required(),
    title: commonSchemas.nonEmptyString.optional(),
    industry: Joi.string().optional(),
    description: Joi.string().optional()
  }),

  update: Joi.object({
    title: commonSchemas.nonEmptyString.optional(),
    industry: Joi.string().optional(),
    description: Joi.string().optional(),
    status: Joi.string().valid('active', 'archived', 'shared').optional()
  }),

  params: Joi.object({
    sessionId: commonSchemas.uuid.required()
  })
};

export const cardSchemas = {
  create: Joi.object({
    session_id: commonSchemas.uuid.required(),
    type: Joi.string().valid('company_info', 'question', 'answer', 'user_note', 'ai_suggestion', 'timeline', 'comparison').required(),
    title: commonSchemas.nonEmptyString.optional(),
    content: Joi.object().required(),
    position: Joi.object({
      x: Joi.number().required(),
      y: Joi.number().required()
    }).optional(),
    framework_category: Joi.string().valid('what', 'why', 'how', 'who').optional(),
    parent_card_id: commonSchemas.uuid.optional()
  }),

  update: Joi.object({
    title: commonSchemas.nonEmptyString.optional(),
    content: Joi.object().optional(),
    position: Joi.object({
      x: Joi.number().required(),
      y: Joi.number().required()
    }).optional(),
    framework_category: Joi.string().valid('what', 'why', 'how', 'who').optional()
  }),

  batchUpdate: Joi.object({
    updates: Joi.array().items(
      Joi.object({
        id: commonSchemas.uuid.required(),
        title: commonSchemas.nonEmptyString.optional(),
        content: Joi.object().optional(),
        position: Joi.object({
          x: Joi.number().required(),
          y: Joi.number().required()
        }).optional(),
        framework_category: Joi.string().valid('what', 'why', 'how', 'who').optional()
      })
    ).min(1).required()
  }),

  params: Joi.object({
    cardId: commonSchemas.uuid.required()
  }),

  query: Joi.object({
    session_id: commonSchemas.uuid.required()
  })
};

export const researchSchemas = {
  investigate: Joi.object({
    session_id: commonSchemas.uuid.required(),
    question_id: commonSchemas.uuid.optional(),
    company_id: commonSchemas.uuid.required(),
    custom_question: Joi.string().optional(),
    research_depth: Joi.string().valid('basic', 'deep').default('basic'),
    sources: Joi.object({
      web_search: Joi.boolean().default(true),
      company_website: Joi.boolean().default(true),
      news_apis: Joi.boolean().default(true),
      financial_data: Joi.boolean().default(false),
      social_media: Joi.boolean().default(false)
    }).optional()
  }).custom((value, helpers) => {
    // Ensure either question_id or custom_question is provided
    if (!value.question_id && !value.custom_question) {
      return helpers.error('any.custom', {
        message: 'Either question_id or custom_question must be provided'
      });
    }
    return value;
  }),

  followUp: Joi.object({
    parent_query_id: commonSchemas.uuid.required(),
    follow_up_question: commonSchemas.nonEmptyString.required()
  }),

  params: Joi.object({
    queryId: commonSchemas.uuid.required()
  })
};