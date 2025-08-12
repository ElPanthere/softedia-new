import { z } from 'zod';

export const pageSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional().nullable(),
  sort: z.number().int().optional().default(0)
});

export const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  pageId: z.string().min(1),
  icon: z.string().optional().nullable(),
  sort: z.number().int().optional().default(0),
  description: z.string().optional().nullable()
});

export const resourceSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  href: z.string().url(),
  description: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().default([]),
  pageId: z.string().min(1),
  categoryId: z.string().min(1),
  createdAt: z.number().int().optional(),
  updatedAt: z.number().int().optional()
});
