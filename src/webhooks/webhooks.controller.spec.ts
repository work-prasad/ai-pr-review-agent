import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';
import { GithubService } from '../github/github.service.js';
import { ReviewOrchestratorService } from '../review/review-orchestrator/review-orchestrator.service.js';

describe('WebhooksController', () => {
  let controller: WebhooksController;

  let webhooksService: {
    verifySignature: ReturnType<typeof vi.fn>;
    isSupportedPullRequestEvent: ReturnType<typeof vi.fn>;
  };

  const githubServiceMock = {
    getInstallationOctokit: vi.fn(),
    getPullRequest: vi.fn(),
    getPullRequestFiles: vi.fn(),
  };

  const reviewOrchestratorMock = {
    prepareReview: vi.fn(),
  };

  const pullRequest = {
    number: 1,
    title: 'Add authentication',
    body: 'Adds JWT authentication.',
    state: 'open',
    html_url:
      'https://github.com/work-prasad/enterprise-workflow-platform/pull/1',
  };

  const rawChangedFiles = [
    {
      filename: 'src/auth/auth.service.ts',
      status: 'modified',
      additions: 5,
      deletions: 2,
      changes: 7,
      patch: '@@ -1,2 +1,5 @@',
    },
  ];

  const preparedContext = {
    instructions: 'Review instructions',
    rules: [],
    outputSchema: {},
    pullRequest: {
      repository: 'work-prasad/enterprise-workflow-platform',
      pullNumber: 1,
      title: 'Add authentication',
      description: 'Adds JWT authentication.',
    },
    changedFiles: rawChangedFiles,
  };

  const validPayload = {
    action: 'opened',
    installation: {
      id: 123,
    },
    repository: {
      name: 'enterprise-workflow-platform',
      owner: {
        login: 'work-prasad',
      },
    },
    pull_request: {
      number: 1,
    },
  };

  const createRequest = (
    body: unknown = validPayload,
    rawBody: Buffer | undefined = Buffer.from('test-payload'),
  ): RawBodyRequest<Request> =>
    ({
      body,
      rawBody,
    }) as RawBodyRequest<Request>;

  beforeEach(async () => {
    vi.clearAllMocks();

    webhooksService = {
      verifySignature: vi.fn(),
      isSupportedPullRequestEvent: vi.fn().mockReturnValue(true),
    };

    githubServiceMock.getPullRequest.mockResolvedValue(pullRequest);
    githubServiceMock.getPullRequestFiles.mockResolvedValue(rawChangedFiles);
    reviewOrchestratorMock.prepareReview.mockResolvedValue(preparedContext);

    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebhooksController],
      providers: [
        {
          provide: WebhooksService,
          useValue: webhooksService,
        },
        {
          provide: GithubService,
          useValue: githubServiceMock,
        },
        {
          provide: ReviewOrchestratorService,
          useValue: reviewOrchestratorMock,
        },
      ],
    }).compile();

    controller = module.get<WebhooksController>(WebhooksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should acknowledge a valid GitHub webhook and prepare review context', async () => {
    const result = await controller.handleGitHubWebhook(
      createRequest(),
      'valid-signature',
      'pull_request',
    );

    expect(webhooksService.verifySignature).toHaveBeenCalledOnce();

    expect(githubServiceMock.getPullRequest).toHaveBeenCalledWith(
      123,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
    );

    expect(githubServiceMock.getPullRequestFiles).toHaveBeenCalledWith(
      123,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
    );

    expect(reviewOrchestratorMock.prepareReview).toHaveBeenCalledWith(
      {
        repository: 'work-prasad/enterprise-workflow-platform',
        pullNumber: 1,
        title: 'Add authentication',
        description: 'Adds JWT authentication.',
      },
      rawChangedFiles,
    );

    expect(result).toEqual({
      received: true,
      event: 'pull_request',
      processed: true,
      installationId: 123,
      installationAuthenticated: true,
      pullRequest: {
        number: 1,
        title: 'Add authentication',
        state: 'open',
        htmlUrl: pullRequest.html_url,
      },
      reviewContextPrepared: true,
      changedFileCount: 1,
      reviewableFileCount: 1,
      changedFiles: [
        {
          filename: 'src/auth/auth.service.ts',
          status: 'modified',
          additions: 5,
          deletions: 2,
          changes: 7,
          patchAvailable: true,
        },
      ],
    });
  });

  it('should reject a pull request webhook without installation ID', async () => {
    const payload = {
      ...validPayload,
      installation: undefined,
    };

    await expect(
      controller.handleGitHubWebhook(
        createRequest(payload),
        'valid-signature',
        'pull_request',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(githubServiceMock.getPullRequest).not.toHaveBeenCalled();
    expect(reviewOrchestratorMock.prepareReview).not.toHaveBeenCalled();
  });

  it('should reject a webhook when the signature is invalid', async () => {
    webhooksService.verifySignature.mockImplementation(() => {
      throw new UnauthorizedException();
    });

    await expect(
      controller.handleGitHubWebhook(
        createRequest(),
        'invalid-signature',
        'pull_request',
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(githubServiceMock.getPullRequest).not.toHaveBeenCalled();
    expect(reviewOrchestratorMock.prepareReview).not.toHaveBeenCalled();
  });

  it('should reject requests without a raw body', async () => {
    const request = {
      body: validPayload,
      rawBody: undefined,
    } as RawBodyRequest<Request>;

    await expect(
      controller.handleGitHubWebhook(
        request,
        'valid-signature',
        'pull_request',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(webhooksService.verifySignature).not.toHaveBeenCalled();
  });

  it('should acknowledge but not process unsupported events', async () => {
    webhooksService.isSupportedPullRequestEvent.mockReturnValue(false);

    const result = await controller.handleGitHubWebhook(
      createRequest(),
      'valid-signature',
      'issues',
    );

    expect(result).toMatchObject({
      received: true,
      event: 'issues',
      processed: false,
      installationId: 123,
      installationAuthenticated: false,
      pullRequest: null,
      reviewContextPrepared: false,
      changedFileCount: 0,
      reviewableFileCount: 0,
      changedFiles: [],
    });

    expect(githubServiceMock.getPullRequest).not.toHaveBeenCalled();
    expect(reviewOrchestratorMock.prepareReview).not.toHaveBeenCalled();
  });

  it('should not expose patches or review instructions in the response', async () => {
    const result = await controller.handleGitHubWebhook(
      createRequest(),
      'valid-signature',
      'pull_request',
    );

    expect(JSON.stringify(result)).not.toContain('Review instructions');
    expect(JSON.stringify(result)).not.toContain('@@ -1,2 +1,5 @@');
  });
});
