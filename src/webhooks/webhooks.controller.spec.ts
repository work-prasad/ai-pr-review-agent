import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';
import { GithubService } from '../github/github.service.js';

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

  beforeEach(async () => {
    vi.clearAllMocks();

    webhooksService = {
      verifySignature: vi.fn(),
      isSupportedPullRequestEvent: vi.fn().mockReturnValue(true),
    };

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
      ],
    }).compile();

    controller = module.get<WebhooksController>(WebhooksController);
  });

  it('should acknowledge a valid GitHub webhook with installation ID', async () => {
    const rawBody = Buffer.from('{"action":"opened"}');

    const request = {
      rawBody,
      body: {
        action: 'opened',
        installation: {
          id: 186143503,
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
      },
    } as RawBodyRequest<Request>;

    const mockPullRequest = {
      number: 1,
      title: 'Test pull request',
      state: 'open',
      html_url:
        'https://github.com/work-prasad/enterprise-workflow-platform/pull/1',
    };

    const mockChangedFiles = [
      {
        filename: 'src/app.service.ts',
        status: 'modified',
        additions: 5,
        deletions: 2,
        changes: 7,
        patch: '@@ -1,2 +1,5 @@',
      },
    ];

    githubServiceMock.getInstallationOctokit.mockResolvedValue({});
    githubServiceMock.getPullRequest.mockResolvedValue(mockPullRequest);
    githubServiceMock.getPullRequestFiles.mockResolvedValue(mockChangedFiles);

    const result = await controller.handleGitHubWebhook(
      request,
      'sha256=valid-signature',
      'pull_request',
    );

    expect(webhooksService.verifySignature).toHaveBeenCalledWith(
      rawBody,
      'sha256=valid-signature',
    );

    expect(result).toEqual({
      received: true,
      event: 'pull_request',
      processed: true,
      installationId: 186143503,
      installationAuthenticated: true,
      pullRequest: {
        number: 1,
        title: 'Test pull request',
        state: 'open',
        htmlUrl:
          'https://github.com/work-prasad/enterprise-workflow-platform/pull/1',
      },
      changedFileCount: 1,
      changedFiles: [
        {
          filename: 'src/app.service.ts',
          status: 'modified',
          additions: 5,
          deletions: 2,
          changes: 7,
          patchAvailable: true,
        },
      ],
    });

    expect(githubServiceMock.getPullRequest).toHaveBeenCalledWith(
      186143503,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
    );

    expect(githubServiceMock.getPullRequestFiles).toHaveBeenCalledWith(
      186143503,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
    );
  });

  it('should reject a pull request webhook without installation ID', async () => {
    const request = {
      rawBody: Buffer.from('{"action":"opened"}'),
      body: {
        action: 'opened',
      },
    } as RawBodyRequest<Request>;

    await expect(
      controller.handleGitHubWebhook(
        request,
        'sha256=valid-signature',
        'pull_request',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(githubServiceMock.getInstallationOctokit).not.toHaveBeenCalled();
  });

  it('should reject a webhook when the signature is invalid', async () => {
    webhooksService.verifySignature.mockImplementation(() => {
      throw new UnauthorizedException('Invalid webhook signature');
    });

    const request = {
      rawBody: Buffer.from('{"action":"opened"}'),
    } as RawBodyRequest<Request>;

    await expect(
      controller.handleGitHubWebhook(request, 'sha256=invalid', 'pull_request'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject requests without a raw body', async () => {
    const request = {} as RawBodyRequest<Request>;

    await expect(
      controller.handleGitHubWebhook(
        request,
        'sha256=valid-signature',
        'pull_request',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(webhooksService.verifySignature).not.toHaveBeenCalled();
  });

  it('should acknowledge but not process unsupported events', async () => {
    webhooksService.isSupportedPullRequestEvent.mockReturnValue(false);

    const request = {
      rawBody: Buffer.from('{"action":"opened"}'),
      body: {
        action: 'opened',
      },
    } as RawBodyRequest<Request>;

    const result = await controller.handleGitHubWebhook(
      request,
      'sha256=valid-signature',
      'issues',
    );

    expect(result).toEqual({
      received: true,
      event: 'issues',
      processed: false,
      installationId: null,
      installationAuthenticated: false,
      pullRequest: null,
      changedFileCount: 0,
      changedFiles: null,
    });

    expect(githubServiceMock.getInstallationOctokit).not.toHaveBeenCalled();
  });
});
