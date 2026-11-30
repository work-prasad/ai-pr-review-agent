
import { Test, TestingModule } from '@nestjs/testing';
import { ReviewOrchestratorService } from './review-orchestrator.service.js';
import { ReviewService } from '../review.service.js';
import { ReviewContextBuilderService } from '../review-context-builder/review-context-builder.service.js';
import type { ReviewContext } from '../review-context-builder/review-context-builder.service.js';
import type { ChangedFile } from '../review.service.js';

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
    rules: [],
    outputSchema: {},
    pullRequest: {
      repository: 'work-prasad/enterprise-workflow-platform',
      pullNumber: 1,
      title: 'Update authentication',
    },
    changedFiles: normalizedFiles,
  };

  const reviewServiceMock = {
    normalizeChangedFiles: vi.fn(),
    getReviewableFiles: vi.fn(),
  };

  const contextBuilderMock = {
    buildContext: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    reviewServiceMock.normalizeChangedFiles.mockReturnValue(normalizedFiles);
    reviewServiceMock.getReviewableFiles.mockReturnValue(normalizedFiles);
    contextBuilderMock.buildContext.mockResolvedValue(reviewContext);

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
      ],
    }).compile();

    service = module.get<ReviewOrchestratorService>(
      ReviewOrchestratorService,
    );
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
});
