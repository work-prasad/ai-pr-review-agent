import { Module } from '@nestjs/common';
import { ReviewService } from './review.service.js';
import { SkillLoaderService } from './skill-loader/skill-loader.service.js';
import { ReviewContextBuilderService } from './review-context-builder/review-context-builder.service.js';
import { ReviewOrchestratorService } from './review-orchestrator/review-orchestrator.service.js';
import { LlmService } from './llm/llm.service.js';
import { ReviewOutputValidatorService } from './review-output-validator/review-output-validator.service.js';
import { ReviewCommentBuilderService } from './review-comment-builder/review-comment-builder.service.js';

@Module({
  providers: [ReviewService, SkillLoaderService, ReviewContextBuilderService, ReviewOrchestratorService, LlmService, ReviewOutputValidatorService, ReviewCommentBuilderService],
  exports: [ReviewService, ReviewOrchestratorService],
})
export class ReviewModule {}