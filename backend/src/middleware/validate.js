import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body (or req.query / req.params) against a Zod schema.
 */
export function validate(schema, target = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, formatted));
    }
    req[target] = result.data;
    return next();
  };
}
