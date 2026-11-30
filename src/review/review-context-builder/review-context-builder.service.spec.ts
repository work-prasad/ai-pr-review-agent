
import { Test, TestingModule } from '@nestjs/testing';
import { ReviewContextBuilderService } from './review-context-builder.service.js';
import { SkillLoaderService } from '../skill-loader/skill-loader.service.js';
import type { ReviewSkill } from '../skill-loader/skill-loader.service.js';
import type { ChangedFile } from '../review.service.js';

describe('ReviewContextBuilderService', () => {
  let service: ReviewContextBuilderService;

  const mockSkill: ReviewSkill = {
    instructions: '# PR Review Skill',
    rules: [
      {
        filename: 'security.md',
        content: 'Check for security vulnerabilities.',
      },
    ],
    outputSchema: {
      type: 'object',
      required: ['findings'],
    },
  };

  const skillLoaderMock = {
    loadSkill: vi.fn(),
  };

  beforeEach(async () => {
    skillLoaderMock.loadSkill.mockReset();
    skillLoaderMock.loadSkill.mockResolvedValue(mockSkill);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewContextBuilderService,
        {
          provide: SkillLoaderService,
          useValue: skillLoaderMock,
        },
      ],
    }).compile();

    service = module.get<ReviewContextBuilderService>(
      ReviewContextBuilderService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should load the review skill', async () => {
    const context = await service.buildContext(
      {
        repository: 'work-prasad/enterprise-workflow-platform',
        pullNumber: 1,
        title: 'Test pull request',
      },
      [],
    );

    expect(skillLoaderMock.loadSkill).toHaveBeenCalledOnce();
    expect(context.instructions).toBe(mockSkill.instructions);
    expect(context.rules).toEqual(mockSkill.rules);
    expect(context.outputSchema).toEqual(mockSkill.outputSchema);
  });

  it('should preserve pull request metadata', async () => {
    const pullRequest = {
      repository: 'work-prasad/enterprise-workflow-platform',
      pullNumber: 1,
      title: 'Add authentication',
      description: 'Adds JWT authentication.',
    };

    const context = await service.buildContext(pullRequest, []);

    expect(context.pullRequest).toEqual(pullRequest);
  });

  it('should preserve changed files', async () => {
    const changedFiles: ChangedFile[] = [
      {
        filename: 'src/auth/auth.service.ts',
        status: 'modified',
        additions: 10,
        deletions: 2,
        changes: 12,
        patch: '@@ -1,2 +1,10 @@',
      },
    ];

    const context = await service.buildContext(
      {
        repository: 'work-prasad/enterprise-workflow-platform',
        pullNumber: 1,
        title: 'Update authentication',
      },
      changedFiles,
    );

    expect(context.changedFiles).toEqual(changedFiles);
  });
});
