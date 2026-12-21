/** Domain enums. The Zod schemas in ../schemas build on these lists. */

export const ACCOUNT_KINDS = ['asset', 'debt'] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const ASSET_CATEGORIES = [
  'cash',
  'brokerage',
  'retirement',
  'hsa',
  'real_estate',
  'vehicle',
  'other_asset',
] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const DEBT_CATEGORIES = [
  'credit_card',
  'mortgage',
  'auto_loan',
  'student_loan',
  'personal_loan',
  'other_debt',
] as const;
export type DebtCategory = (typeof DEBT_CATEGORIES)[number];

export const ACCOUNT_CATEGORIES = [...ASSET_CATEGORIES, ...DEBT_CATEGORIES] as const;
export type AccountCategory = AssetCategory | DebtCategory;

export const isAssetCategory = (c: AccountCategory): c is AssetCategory =>
  (ASSET_CATEGORIES as readonly string[]).includes(c);
