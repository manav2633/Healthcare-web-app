import { z } from 'zod';

export const cmsPageSchema = z.object({
  id: z.number().optional(),
  name: z.string()
    .min(1, 'Page name is required')
    .max(200, 'Page name cannot exceed 200 characters'),
  code: z.string()
    .min(1, 'Code is required')
    .max(100, 'Code cannot exceed 100 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Code can only contain letters, numbers, hyphens, and underscores'),
  description: z.string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional(),
  content: z.string()
    .min(1, 'Content is required'),
  isActive: z.boolean().default(true),
  platformType: z.enum(['1', '2', '3']).default('1'),
});

export type CmsPageFormData = z.infer<typeof cmsPageSchema>;