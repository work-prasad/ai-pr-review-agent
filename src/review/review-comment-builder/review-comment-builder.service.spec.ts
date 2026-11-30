
import { ReviewCommentBuilderService } from './review-comment-builder.service.js';
import type { ReviewFinding } from '../review-output-validator/review-output-validator.service.js';

describe('ReviewCommentBuilderService', () => {
  let service: ReviewCommentBuilderService;

  beforeEach(() => {
    service = new ReviewCommentBuilderService();
  });

  it('should convert a single-line finding into a GitHub comment', () => {
    const findings: ReviewFinding[] = [
      {
        title: '[P2] Missing validation',
        severity: 'P2',
        confidence: 0.95,
        category: 'api_validation',
        filePath: 'src/app.service.ts',
        line: 15,
        endLine: 15,
        description: 'The input is not validated before processing.',
        impact: 'Invalid input could cause unexpected behavior.',
        suggestion: 'Validate the input before processing.',
      },
    ];

    expect(service.buildComments(findings)).toEqual([
      {
        path: 'src/app.service.ts',
        body: [
          '**[P2] Missing validation**',
          '',
          'The input is not validated before processing.',
          '',
          '**Impact:** Invalid input could cause unexpected behavior.',
          '',
          '**Suggestion:** Validate the input before processing.',
        ].join('\n'),
        line: 15,
      },
    ]);
  });

  it('should convert a multiline finding into a GitHub comment', () => {
    const findings: ReviewFinding[] = [
      {
        title: '[P1] Unsafe transaction handling',
        severity: 'P1',
        confidence: 0.98,
        category: 'database_integrity',
        filePath: 'src/database.service.ts',
        line: 20,
        endLine: 23,
        description: 'The transaction is not rolled back on failure.',
        impact: 'Partial data changes could be committed.',
        suggestion: 'Ensure the transaction rolls back on errors.',
      },
    ];

    expect(service.buildComments(findings)).toEqual([
      {
        path: 'src/database.service.ts',
        body: [
          '**[P1] Unsafe transaction handling**',
          '',
          'The transaction is not rolled back on failure.',
          '',
          '**Impact:** Partial data changes could be committed.',
          '',
          '**Suggestion:** Ensure the transaction rolls back on errors.',
        ].join('\n'),
        line: 23,
        startLine: 20,
      },
    ]);
  });

  it('should return an empty array when there are no findings', () => {
    expect(service.buildComments([])).toEqual([]);
  });
});
