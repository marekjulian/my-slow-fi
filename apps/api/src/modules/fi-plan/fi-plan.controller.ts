import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  API_ROUTES,
  fiPlanSettingsSchema,
  type FiPlanSettings,
  type FiProjection,
} from '@my-slow-fi/shared';
import { unwrapOrThrowHttp } from '../../common/result-to-http.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { FiPlanService } from './fi-plan.service.js';

@Controller()
export class FiPlanController {
  constructor(private readonly fiPlan: FiPlanService) {}

  @Get(API_ROUTES.fiPlan)
  async getSettings(): Promise<FiPlanSettings> {
    return unwrapOrThrowHttp(await this.fiPlan.getSettings());
  }

  /** POST because it takes a settings body; it computes, it doesn't store. */
  @Post(API_ROUTES.fiPlanProjection)
  @HttpCode(200)
  project(@Body(new ZodValidationPipe(fiPlanSettingsSchema)) body: FiPlanSettings): FiProjection {
    return unwrapOrThrowHttp(this.fiPlan.project(body));
  }
}
