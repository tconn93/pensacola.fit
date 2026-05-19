/**
 * Zod validation middleware factory.
 * Usage: router.post('/endpoint', validate({ body: mySchema }), handler);
 * Supports body, query, and params validation.
 */
import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema, ZodError } from 'zod';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as any;
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      next();
    } catch (error: any) {
      if (error?.name === 'ZodError') {
        const zodError = error as ZodError;
        return res.status(400).json({
          error: 'Validation failed',
          issues: zodError.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        });
      }
      next(error);
    }
  };
}
