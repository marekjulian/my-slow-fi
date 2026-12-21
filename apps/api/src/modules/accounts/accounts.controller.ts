import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import {
  API_ROUTES,
  accountIdParamSchema,
  createAccountSchema,
  updateAccountSchema,
  type Account,
  type CreateAccount,
  type UpdateAccount,
} from '@my-slow-fi/shared';
import { unwrapOrThrowHttp } from '../../common/result-to-http.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { AccountsService } from './accounts.service.js';

const idPipe = new ZodValidationPipe(accountIdParamSchema);

@Controller(API_ROUTES.accounts)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  async list(): Promise<Account[]> {
    return unwrapOrThrowHttp(await this.accounts.list());
  }

  @Get(':id')
  async get(@Param('id', idPipe) id: string): Promise<Account> {
    return unwrapOrThrowHttp(await this.accounts.get(id));
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(createAccountSchema)) body: CreateAccount,
  ): Promise<Account> {
    return unwrapOrThrowHttp(await this.accounts.create(body));
  }

  @Patch(':id')
  async update(
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(updateAccountSchema)) body: UpdateAccount,
  ): Promise<Account> {
    return unwrapOrThrowHttp(await this.accounts.update(id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', idPipe) id: string): Promise<void> {
    unwrapOrThrowHttp(await this.accounts.remove(id));
  }
}
