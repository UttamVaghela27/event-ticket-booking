import { z } from 'zod';

/**
 * Builds a route parameter schema validating a positive integer :id.
 */
export function positiveIntIdParamSchema(resourceName: string) {
  return z.object({
    id: z
      .string()
      .regex(/^\d+$/, `${resourceName} id must be a positive integer`)
      .transform(Number)
      .refine((n) => n > 0, `${resourceName} id must be a positive integer`),
  });
}
