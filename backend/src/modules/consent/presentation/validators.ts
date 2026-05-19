/**
 * Consent record validators.
 */
import { z } from 'zod';

export const consentRecordSchema = z.object({
  type: z.enum(['privacy_policy', 'terms_of_service', 'data_processing', 'marketing']),
  version: z.string().min(1),
  accepted: z.boolean(),
});

export const consentRecordBatchSchema = z.object({
  records: z.array(consentRecordSchema).min(1).max(10),
});
