import { describe, expect, it } from 'vitest';
import { createAccountSchema } from './account.js';

describe('createAccountSchema', () => {
  it('accepts a matching kind and category, defaulting currency', () => {
    const parsed = createAccountSchema.parse({
      name: ' Visa ',
      kind: 'debt',
      category: 'credit_card',
    });
    expect(parsed).toEqual({
      name: 'Visa',
      kind: 'debt',
      category: 'credit_card',
      currency: 'USD',
    });
  });

  it('rejects a category that does not match the kind', () => {
    const result = createAccountSchema.safeParse({
      name: 'Visa',
      kind: 'asset',
      category: 'credit_card',
    });
    expect(result.success).toBe(false);
  });
});
