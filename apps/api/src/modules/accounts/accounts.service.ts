import { Injectable } from '@nestjs/common';
import type { Account, AppErrorOf, CreateAccount, Result, UpdateAccount } from '@my-slow-fi/shared';
import { notImplemented } from '../../common/not-implemented.js';

type AccountsError = AppErrorOf<
  'NOT_FOUND' | 'CONFLICT' | 'NOT_IMPLEMENTED' | 'DEPENDENCY_UNAVAILABLE'
>;

/**
 * Accounts live in Postgres. Blocked on the ORM decision (Prisma or TypeORM);
 * see docs/features/account-crud.md.
 */
@Injectable()
export class AccountsService {
  async list(): Promise<Result<Account[], AccountsError>> {
    return notImplemented('Listing accounts');
  }

  async get(_id: string): Promise<Result<Account, AccountsError>> {
    return notImplemented('Reading an account');
  }

  async create(_input: CreateAccount): Promise<Result<Account, AccountsError>> {
    return notImplemented('Creating an account');
  }

  async update(_id: string, _input: UpdateAccount): Promise<Result<Account, AccountsError>> {
    return notImplemented('Updating an account');
  }

  async remove(_id: string): Promise<Result<void, AccountsError>> {
    return notImplemented('Deleting an account');
  }
}
