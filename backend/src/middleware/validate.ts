import { RequestHandler } from 'express';
import { ZodSchema } from 'zod';

/** Validates + sanitizes a request part. Parsed query is exposed as res.locals.query. */
export const validate =
  (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body'): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) return next(result.error);
    if (source === 'body') req.body = result.data;
    if (source === 'query') res.locals.query = result.data;
    next();
  };
