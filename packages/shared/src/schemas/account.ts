import { z } from 'zod';
import { ACCOUNT_CATEGORIES, ACCOUNT_KINDS, isAssetCategory } from '../types/categories.js';
import { currencySchema, isoDateTimeSchema } from './money.js';

export const accountKindSchema = z.enum(ACCOUNT_KINDS);
export const accountCategorySchema = z.enum(ACCOUNT_CATEGORIES);

const accountFields = {
  name: z.string().trim().min(1).max(120),
  kind: accountKindSchema,
  category: accountCategorySchema,
  institution: z.string().trim().max(120).optional(),
  currency: currencySchema.default('USD'),
};

const kindMatchesCategory = (v: { kind: string; category: (typeof ACCOUNT_CATEGORIES)[number] }) =>
  (v.kind === 'asset') === isAssetCategory(v.category);
const kindMismatch = { message: 'Category does not match account kind', path: ['category'] };

export const accountSchema = z
  .object({
    id: z.uuid(),
    ...accountFields,
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .refine(kindMatchesCategory, kindMismatch);
export type Account = z.infer<typeof accountSchema>;

export const createAccountSchema = z
  .object(accountFields)
  .refine(kindMatchesCategory, kindMismatch);
export type CreateAccount = z.infer<typeof createAccountSchema>;

export const updateAccountSchema = z
  .object({
    name: accountFields.name,
    institution: accountFields.institution,
  })
  .partial();
export type UpdateAccount = z.infer<typeof updateAccountSchema>;

export const accountIdParamSchema = z.uuid();
