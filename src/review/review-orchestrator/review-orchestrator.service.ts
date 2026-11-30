
import { Injectable } from '@nestjs/common';
import { ReviewService } from '../review.service.js';
import {
  ReviewContextBuilderService,
  type PullRequestContext,
  type ReviewContext,
} from '../review-context-builder/review-context-builder.service.js';

@Injectable()
export class ReviewOrchestratorService {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly reviewContextBuilder: ReviewContextBuilderService,
  ) {}

  async prepareReview(
    pullRequest: PullRequestContext,
    rawChangedFiles: unknown[],
  ): Promise<ReviewContext> {
    const normalizedFiles =
      this.reviewService.normalizeChangedFiles(rawChangedFiles);

    const reviewableFiles =
      this.reviewService.getReviewableFiles(normalizedFiles);

    return this.reviewContextBuilder.buildContext(
      pullRequest,
      reviewableFiles,
    );
  }
}
