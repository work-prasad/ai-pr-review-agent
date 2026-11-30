
import { Test, TestingModule } from '@nestjs/testing';
import { ReviewService, type ChangedFile } from './review.service.js';
import { SkillLoaderService } from './skill-loader/skill-loader.service.js';

describe('ReviewService', () => {
  let service: ReviewService;

  const mockSkillLoaderService = {
    loadSkill: vi.fn(),
  };

  beforeEach(async () => {
    mockSkillLoaderService.loadSkill.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewService,
        {
          provide: SkillLoaderService,
          useValue: mockSkillLoaderService,
        },
      ],
    }).compile();

    service = module.get<ReviewService>(ReviewService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should load the review skill', async () => {
    const expectedSkill = {
      instructions: '# PR Review Skill',
      rules: [],
      outputSchema: { type: 'object' },
    };

    mockSkillLoaderService.loadSkill.mockResolvedValue(expectedSkill);

    await expect(service.loadReviewSkill()).resolves.toEqual(expectedSkill);
    expect(mockSkillLoaderService.loadSkill).toHaveBeenCalledOnce();
  });

  it('should normalize changed files', () => {
    const files = [
      {
        filename: 'src/app.service.ts',
        status: 'modified',
        additions: 5,
        deletions: 2,
        changes: 7,
        patch: '@@ -1,2 +1,5 @@',
      },
      {
        filename: 'assets/logo.png',
        status: 'added',
        additions: 0,
        deletions: 0,
        changes: 0,
      },
    ];

    expect(service.normalizeChangedFiles(files)).toEqual([
      {
        filename: 'src/app.service.ts',
        status: 'modified',
        additions: 5,
        deletions: 2,
        changes: 7,
        patch: '@@ -1,2 +1,5 @@',
      },
      {
        filename: 'assets/logo.png',
        status: 'added',
        additions: 0,
        deletions: 0,
        changes: 0,
        patch: undefined,
      },
    ]);
  });

  it('should apply defaults for missing metadata', () => {
    expect(service.normalizeChangedFiles([{}])).toEqual([
      {
        filename: '',
        status: 'unknown',
        additions: 0,
        deletions: 0,
        changes: 0,
        patch: undefined,
      },
    ]);
  });

  it('should return only files with non-empty patches', () => {
    const files: ChangedFile[] = [
      {
        filename: 'src/app.service.ts',
        status: 'modified',
        additions: 5,
        deletions: 2,
        changes: 7,
        patch: '@@ -1,2 +1,5 @@',
      },
      {
        filename: 'assets/logo.png',
        status: 'added',
        additions: 0,
        deletions: 0,
        changes: 0,
      },
      {
        filename: 'src/empty.ts',
        status: 'modified',
        additions: 0,
        deletions: 0,
        changes: 0,
        patch: '   ',
      },
    ];

    expect(service.getReviewableFiles(files)).toEqual([files[0]]);
  });

  it('should accept patches within the character limit', () => {
    const file: ChangedFile = {
      filename: 'src/app.service.ts',
      status: 'modified',
      additions: 1,
      deletions: 0,
      changes: 1,
      patch: 'a'.repeat(20_000),
    };

    expect(service.isPatchWithinLimit(file)).toBe(true);
  });

  it('should reject patches exceeding the character limit', () => {
    const file: ChangedFile = {
      filename: 'src/app.service.ts',
      status: 'modified',
      additions: 1,
      deletions: 0,
      changes: 1,
      patch: 'a'.repeat(20_001),
    };

    expect(service.isPatchWithinLimit(file)).toBe(false);
  });
});
