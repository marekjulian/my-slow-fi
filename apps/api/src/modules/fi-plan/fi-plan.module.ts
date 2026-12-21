import { Module } from '@nestjs/common';
import { FiPlanController } from './fi-plan.controller.js';
import { FiPlanService } from './fi-plan.service.js';

@Module({
  controllers: [FiPlanController],
  providers: [FiPlanService],
})
export class FiPlanModule {}
