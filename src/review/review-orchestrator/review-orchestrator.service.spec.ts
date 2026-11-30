import { Test, TestingModule } from '@nestjs/testing';
import { ReviewOrchestratorService } from './review-orchestrator.service.js';
import { ReviewService } from '../review.service.js';
import { ReviewContextBuilderService } from '../review-context-builder/review-context-builder.service.js';
import { LlmService } from '../llm/llm.service.js';
import { ReviewOutputValidatorService } from '../review-output-validator/review-output-validator.service.js';
import type { ReviewContext } from '../review-context-builder/review-context-builder.service.js';
import type { ChangedFile } from '../review.service.js';
import type { ReviewOutput } from '../review-output-validator/review-output-validator.service.js';
import { ReviewCommentBuilderService } from '../review-comment-builder/review-comment-builder.service.js';
import type { PullRequestReviewComment } from '../../github/github.service.js';

describe('ReviewOrchestratorService', () => {
  let service: ReviewOrchestratorService;

  const normalizedFiles: ChangedFile[] = [
    {
      filename: 'src/auth/auth.service.ts',
      status: 'modified',
      additions: 5,
      deletions: 2,
      changes: 7,
      patch: '@@ -1,2 +1,5 @@',
    },
  ];

  const reviewContext: ReviewContext = {
    instructions: 'Review instructions',
    rules: [
      {
        filename: 'security.md',
        content: 'Check for security issues.',
      },
    ],
    outputSchema: {
      type: 'object',
      properties: {
        findings: {
          type: 'array',
        },
      },
    },
    pullRequest: {
      repository: 'work-prasad/enterprise-workflow-platform',
      pullNumber: 1,
      title: 'Update authentication',
    },
    changedFiles: normalizedFiles,
  };

  const validatedOutput: ReviewOutput = {
    findings: [],
  };

  const reviewServiceMock = {
    normalizeChangedFiles: vi.fn(),
    getReviewableFiles: vi.fn(),
  };

  const contextBuilderMock = {
    buildContext: vi.fn(),
  };

  const llmServiceMock = {
    generateStructuredOutput: vi.fn(),
  };

  const outputValidatorMock = {
    parseAndValidateStructure: vi.fn(),
    filterFindingsByChangedLines: vi.fn(),
  };

  const commentBuilderMock = {
    buildComments: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    reviewServiceMock.normalizeChangedFiles.mockReturnValue(normalizedFiles);
    reviewServiceMock.getReviewableFiles.mockReturnValue(normalizedFiles);
    contextBuilderMock.buildContext.mockResolvedValue(reviewContext);

    llmServiceMock.generateStructuredOutput.mockResolvedValue(
      '{"findings":[]}',
    );

    outputValidatorMock.parseAndValidateStructure.mockReturnValue(
      validatedOutput,
    );

    outputValidatorMock.filterFindingsByChangedLines.mockReturnValue(
      validatedOutput,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewOrchestratorService,
        {
          provide: ReviewService,
          useValue: reviewServiceMock,
        },
        {
          provide: ReviewContextBuilderService,
          useValue: contextBuilderMock,
        },
        {
          provide: LlmService,
          useValue: llmServiceMock,
        },
        {
          provide: ReviewOutputValidatorService,
          useValue: outputValidatorMock,
        },
        {
          provide: ReviewCommentBuilderService,
          useValue: commentBuilderMock,
        },
      ],
    }).compile();

    service = module.get<ReviewOrchestratorService>(ReviewOrchestratorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should normalize and filter changed files before building context', async () => {
    const pullRequest = {
      repository: 'work-prasad/enterprise-workflow-platform',
      pullNumber: 1,
      title: 'Update authentication',
    };

    const rawFiles = [{ filename: 'src/auth/auth.service.ts' }];

    const result = await service.prepareReview(pullRequest, rawFiles);

    expect(reviewServiceMock.normalizeChangedFiles).toHaveBeenCalledWith(
      rawFiles,
    );

    expect(reviewServiceMock.getReviewableFiles).toHaveBeenCalledWith(
      normalizedFiles,
    );

    expect(contextBuilderMock.buildContext).toHaveBeenCalledWith(
      pullRequest,
      normalizedFiles,
    );

    expect(result).toBe(reviewContext);
  });

  it('should pass only reviewable files to the context builder', async () => {
    const reviewableFiles = normalizedFiles.slice(0, 1);
    reviewServiceMock.getReviewableFiles.mockReturnValue(reviewableFiles);

    await service.prepareReview(
      {
        repository: 'work-prasad/enterprise-workflow-platform',
        pullNumber: 1,
        title: 'Update authentication',
      },
      [],
    );

    expect(contextBuilderMock.buildContext).toHaveBeenCalledWith(
      expect.any(Object),
      reviewableFiles,
    );
  });

  it('should send prepared context to the LLM and validate its response', async () => {
    const result = await service.executeReview(
      {
        repository: 'work-prasad/enterprise-workflow-platform',
        pullNumber: 1,
        title: 'Update authentication',
      },
      [],
    );

    expect(llmServiceMock.generateStructuredOutput).toHaveBeenCalledWith(
      expect.stringContaining('Review instructions'),
      expect.stringContaining(
        '"repository":"work-prasad/enterprise-workflow-platform"',
      ),
      reviewContext.outputSchema,
    );

    expect(outputValidatorMock.parseAndValidateStructure).toHaveBeenCalledWith(
      '{"findings":[]}',
    );

    expect(
      outputValidatorMock.filterFindingsByChangedLines,
    ).toHaveBeenCalledWith(validatedOutput, normalizedFiles);

    expect(result).toEqual(validatedOutput);
  });

  it('should propagate structural validation errors', async () => {
    outputValidatorMock.parseAndValidateStructure.mockImplementation(() => {
      throw new Error('LLM returned invalid JSON');
    });

    await expect(
      service.executeReview(
        {
          repository: 'work-prasad/enterprise-workflow-platform',
          pullNumber: 1,
          title: 'Update authentication',
        },
        [],
      ),
    ).rejects.toThrow('LLM returned invalid JSON');

    expect(
      outputValidatorMock.filterFindingsByChangedLines,
    ).not.toHaveBeenCalled();
  });

  it('should build GitHub review comments from validated findings', () => {
    const comments: PullRequestReviewComment[] = [
      {
        path: 'src/auth/auth.service.ts',
        body: '**[P2] Missing validation**\n\nValidate the input.',
        line: 15,
      },
    ];

    const output: ReviewOutput = {
      findings: [
        {
          title: '[P2] Missing validation',
          severity: 'P2',
          confidence: 0.95,
          category: 'api_validation',
          filePath: 'src/auth/auth.service.ts',
          line: 15,
          endLine: 15,
          description: 'Validate the input.',
          impact: 'Invalid input may be processed.',
          suggestion: 'Add input validation.',
        },
      ],
    };

    commentBuilderMock.buildComments.mockReturnValue(comments);

    expect(service.buildReviewComments(output)).toEqual(comments);

    expect(commentBuilderMock.buildComments).toHaveBeenCalledWith(
      output.findings,
    );
  });

  it('should execute a prepared review context without preparing it again', async () => {
    const result = await service.executePreparedReview(reviewContext);

    expect(reviewServiceMock.normalizeChangedFiles).not.toHaveBeenCalled();
    expect(reviewServiceMock.getReviewableFiles).not.toHaveBeenCalled();
    expect(contextBuilderMock.buildContext).not.toHaveBeenCalled();

    expect(llmServiceMock.generateStructuredOutput).toHaveBeenCalledWith(
      reviewContext.instructions,
      expect.stringContaining('"pullNumber":1'),
      reviewContext.outputSchema,
    );

    expect(outputValidatorMock.parseAndValidateStructure).toHaveBeenCalledWith(
      '{"findings":[]}',
    );

    expect(
      outputValidatorMock.filterFindingsByChangedLines,
    ).toHaveBeenCalledWith(validatedOutput, normalizedFiles);

    expect(result).toEqual(validatedOutput);
  });
});
