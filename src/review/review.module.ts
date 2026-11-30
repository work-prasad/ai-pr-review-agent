import { Module } from '@nestjs/common';
import { ReviewService } from './review.service.js';
import { SkillLoaderService } from './skill-loader/skill-loader.service.js';
import { ReviewContextBuilderService } from './review-context-builder/review-context-builder.service.js';
import { ReviewOrchestratorService } from './review-orchestrator/review-orchestrator.service.js';

@Module({
  providers: [ReviewService, SkillLoaderService, ReviewContextBuilderService, ReviewOrchestratorService],
  exports: [ReviewService, ReviewOrchestratorService],
})
export class ReviewModule {}