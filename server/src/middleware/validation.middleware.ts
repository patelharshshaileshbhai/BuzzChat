import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiResponse, ValidationError } from '../types';

/**
 * Validation middleware factory
 * Creates middleware that validates request body, query, or params against a Zod schema
 */
export const validate = (
    schema: ZodSchema,
    source: 'body' | 'query' | 'params' = 'body'
) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const dataToValidate = req[source];
            const validatedData = schema.parse(dataToValidate);

            // Replace original data with validated/transformed data
            req[source] = validatedData;

            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const validationErrors: ValidationError[] = error.errors.map((err) => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));

                const response: ApiResponse = {
                    success: false,
                    error: 'Validation failed',
                    errors: validationErrors,
                };

                res.status(400).json(response);
                return;
            }

            next(error);
        }
    };
};
