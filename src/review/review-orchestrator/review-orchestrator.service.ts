import { Injectable } from '@nestjs/common';
import { ReviewService } from '../review.service.js';
import {
  ReviewContextBuilderService,
  type PullRequestContext,
  type ReviewContext,
} from '../review-context-builder/review-context-builder.service.js';
import { LlmService } from '../llm/llm.service.js';
import { ReviewOutputValidatorService } from '../review-output-validator/review-output-validator.service.js';
import type { ReviewOutput } from '../review-output-validator/review-output-validator.service.js';
import { ReviewCommentBuilderService } from '../review-comment-builder/review-comment-builder.service.js';
import type { PullRequestReviewComment } from '../../github/github.service.js';

@Injectable()
export class ReviewOrchestratorService {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly reviewContextBuilder: ReviewContextBuilderService,
    private readonly llmService: LlmService,
    private readonly outputValidator: ReviewOutputValidatorService,
    private readonly commentBuilder: ReviewCommentBuilderService,
  ) {}

  async prepareReview(
    pullRequest: PullRequestContext,
    rawChangedFiles: unknown[],
  ): Promise<ReviewContext> {
    const normalizedFiles =
      this.reviewService.normalizeChangedFiles(rawChangedFiles);

    const reviewableFiles =
      this.reviewService.getReviewableFiles(normalizedFiles);

    return this.reviewContextBuilder.buildContext(pullRequest, reviewableFiles);
  }

  buildReviewComments(output: ReviewOutput): PullRequestReviewComment[] {
    return this.commentBuilder.buildComments(output.findings);
  }

  async executeReview(
    pullRequest: PullRequestContext,
    rawChangedFiles: unknown[],
  ): Promise<ReviewOutput> {
    const context = await this.prepareReview(pullRequest, rawChangedFiles);

    return this.executePreparedReview(context);
  }

  async executePreparedReview(context: ReviewContext): Promise<ReviewOutput> {
    const input = JSON.stringify({
      pullRequest: context.pullRequest,
      changedFiles: context.changedFiles,
      rules: context.rules,
    });

    const rawOutput = await this.llmService.generateStructuredOutput(
      context.instructions,
      input,
      context.outputSchema,
    );

    const validatedOutput =
      this.outputValidator.parseAndValidateStructure(rawOutput);

    return this.outputValidator.filterFindingsByChangedLines(
      validatedOutput,
      context.changedFiles,
    );
  }
}
