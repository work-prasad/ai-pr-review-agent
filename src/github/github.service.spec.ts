import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { GithubService } from './github.service.js';

vi.mock('node:fs', () => ({
  readFileSync: vi.fn(),
}));

describe('GithubService', () => {
  let service: GithubService;

  const configServiceMock = {
    getOrThrow: vi.fn((key: string) => {
      if (key === 'GITHUB_APP_ID') {
        return '123456';
      }

      if (key === 'GITHUB_PRIVATE_KEY_PATH') {
        return '/fake/private-key.pem';
      }

      throw new Error(`Unexpected config key: ${key}`);
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    vi.mocked(readFileSync).mockReturnValue('test-private-key');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GithubService,
        {
          provide: ConfigService,
          useValue: configServiceMock,
        },
      ],
    }).compile();

    service = module.get<GithubService>(GithubService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return an installation-authenticated Octokit client', async () => {
    const mockOctokit = {} as never;

    const getInstallationOctokitSpy = vi
      .spyOn(service.getApp(), 'getInstallationOctokit')
      .mockResolvedValue(mockOctokit);

    await expect(service.getInstallationOctokit(186143503)).resolves.toBe(
      mockOctokit,
    );

    expect(getInstallationOctokitSpy).toHaveBeenCalledWith(186143503);
  });

  it('should reject an installation ID of zero', () => {
    expect(() => service.getInstallationOctokit(0)).toThrow(
      'Installation ID must be a valid positive integer',
    );
  });

  it('should reject a negative installation ID', () => {
    expect(() => service.getInstallationOctokit(-123)).toThrow(
      'Installation ID must be a valid positive integer',
    );
  });

  it('should fetch pull request details from GitHub', async () => {
    const mockPullRequest = {
      number: 1,
      title: 'Test pull request',
      state: 'open',
      html_url:
        'https://github.com/work-prasad/enterprise-workflow-platform/pull/1',
    };

    const mockOctokit = {
      request: vi.fn().mockResolvedValue({
        data: mockPullRequest,
      }),
    };

    vi.spyOn(service, 'getInstallationOctokit').mockResolvedValue(
      mockOctokit as never,
    );

    await expect(
      service.getPullRequest(
        186143503,
        'work-prasad',
        'enterprise-workflow-platform',
        1,
      ),
    ).resolves.toEqual(mockPullRequest);

    expect(mockOctokit.request).toHaveBeenCalledWith(
      'GET /repos/{owner}/{repo}/pulls/{pull_number}',
      {
        owner: 'work-prasad',
        repo: 'enterprise-workflow-platform',
        pull_number: 1,
      },
    );
  });

  it('should fetch changed files from a pull request', async () => {
    const mockFiles = [
      {
        filename: 'src/app.service.ts',
        status: 'modified',
        additions: 5,
        deletions: 2,
        changes: 7,
        patch: '@@ -1,2 +1,5 @@',
      },
    ];

    const mockOctokit = {
      request: vi.fn().mockResolvedValue({
        data: mockFiles,
      }),
    };

    vi.spyOn(service, 'getInstallationOctokit').mockResolvedValue(
      mockOctokit as never,
    );

    await expect(
      service.getPullRequestFiles(
        186143503,
        'work-prasad',
        'enterprise-workflow-platform',
        1,
      ),
    ).resolves.toEqual(mockFiles);

    expect(mockOctokit.request).toHaveBeenCalledWith(
      'GET /repos/{owner}/{repo}/pulls/{pull_number}/files',
      {
        owner: 'work-prasad',
        repo: 'enterprise-workflow-platform',
        pull_number: 1,
        per_page: 100,
        page: 1,
      },
    );
  });

  it('should fetch all pages when a pull request has more than 100 changed files', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({
      filename: `src/file-${index}.ts`,
    }));

    const secondPage = [
      {
        filename: 'src/file-100.ts',
      },
    ];

    const mockOctokit = {
      request: vi
        .fn()
        .mockResolvedValueOnce({ data: firstPage })
        .mockResolvedValueOnce({ data: secondPage }),
    };

    vi.spyOn(service, 'getInstallationOctokit').mockResolvedValue(
      mockOctokit as never,
    );

    const result = await service.getPullRequestFiles(
      186143503,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
    );

    expect(result).toHaveLength(101);

    expect(mockOctokit.request).toHaveBeenCalledTimes(2);

    expect(mockOctokit.request).toHaveBeenNthCalledWith(
      2,
      'GET /repos/{owner}/{repo}/pulls/{pull_number}/files',
      {
        owner: 'work-prasad',
        repo: 'enterprise-workflow-platform',
        pull_number: 1,
        per_page: 100,
        page: 2,
      },
    );
  });


  it('should skip creating a GitHub review when there are no comments', async () => {
    const getInstallationOctokitSpy = vi.spyOn(
      service,
      'getInstallationOctokit',
    );

    await expect(
      service.createPullRequestReview(
        186143503,
        'work-prasad',
        'enterprise-workflow-platform',
        1,
        'abc123',
        [],
      ),
    ).resolves.toBeNull();

    expect(getInstallationOctokitSpy).not.toHaveBeenCalled();
  });

  it('should create a GitHub pull request review with an inline comment', async () => {
    const mockOctokit = {
      request: vi.fn().mockResolvedValue({
        data: { id: 123 },
      }),
    };

    vi.spyOn(service, 'getInstallationOctokit').mockResolvedValue(
      mockOctokit as never,
    );

    await service.createPullRequestReview(
      186143503,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
      'abc123',
      [
        {
          path: 'src/app.service.ts',
          body: '**[P2] Missing validation**\n\nValidate the input before processing.',
          line: 15,
        },
      ],
    );

    expect(mockOctokit.request).toHaveBeenCalledWith(
      'POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews',
      {
        owner: 'work-prasad',
        repo: 'enterprise-workflow-platform',
        pull_number: 1,
        commit_id: 'abc123',
        event: 'COMMENT',
        comments: [
          {
            path: 'src/app.service.ts',
            body: '**[P2] Missing validation**\n\nValidate the input before processing.',
            line: 15,
            side: 'RIGHT',
          },
        ],
      },
    );
  });

  it('should support multiline inline review comments', async () => {
    const mockOctokit = {
      request: vi.fn().mockResolvedValue({
        data: { id: 124 },
      }),
    };

    vi.spyOn(service, 'getInstallationOctokit').mockResolvedValue(
      mockOctokit as never,
    );

    await service.createPullRequestReview(
      186143503,
      'work-prasad',
      'enterprise-workflow-platform',
      1,
      'abc123',
      [
        {
          path: 'src/app.service.ts',
          body: 'This entire block needs attention.',
          line: 18,
          startLine: 15,
        },
      ],
    );

    expect(mockOctokit.request).toHaveBeenCalledWith(
      'POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews',
      {
        owner: 'work-prasad',
        repo: 'enterprise-workflow-platform',
        pull_number: 1,
        commit_id: 'abc123',
        event: 'COMMENT',
        comments: [
          {
            path: 'src/app.service.ts',
            body: 'This entire block needs attention.',
            line: 18,
            side: 'RIGHT',
            start_line: 15,
            start_side: 'RIGHT',
          },
        ],
      },
    );
  });

});
