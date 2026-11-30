
import { Injectable } from '@nestjs/common';
import type { PullRequestReviewComment } from '../../github/github.service.js';
import type { ReviewFinding } from '../review-output-validator/review-output-validator.service.js';

@Injectable()
export class ReviewCommentBuilderService {
  buildComments(findings: ReviewFinding[]): PullRequestReviewComment[] {
    return findings.map((finding) => ({
      path: finding.filePath,
      body: [
        `**${finding.title}**`,
        '',
        finding.description,
        '',
        `**Impact:** ${finding.impact}`,
        '',
        `**Suggestion:** ${finding.suggestion}`,
      ].join('\n'),
      line: finding.endLine,
      ...(finding.endLine > finding.line
        ? { startLine: finding.line }
        : {}),
    }));
  }
}
