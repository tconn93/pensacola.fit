/**
 * Assessment Zod validation schemas.
 */
import { z } from 'zod';

// ── Field Definition Schema ──
export const fieldDefinitionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'text', 'textarea', 'number', 'multiple_choice',
    'checkboxes', 'scale', 'measurement', 'photo',
    'date', 'email', 'phone', 'yes_no',
  ]),
  label: z.string().min(1).max(200),
  required: z.boolean().optional().default(false),
  placeholder: z.string().max(500).optional(),
  options: z.array(z.string()).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  unit: z.string().optional(),
  order: z.number().int().min(0),
});

export type FieldDefinition = z.infer<typeof fieldDefinitionSchema>;

// ── Template CRUD ──
export const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  fields: z.array(fieldDefinitionSchema).min(1),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  fields: z.array(fieldDefinitionSchema).min(1).optional(),
});

// ── Response Submission ──
export const submitResponseSchema = z.object({
  responses: z.record(z.string(), z.unknown()), // fieldId -> answer value
});

// ── Review ──
export const reviewResponseSchema = z.object({
  coachNotes: z.string().max(2000).optional(),
});

// ── Assign Template ──
export const assignTemplateSchema = z.object({
  clientIds: z.array(z.string()).min(1),
});
