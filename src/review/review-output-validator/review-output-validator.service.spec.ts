import { Test, TestingModule } from '@nestjs/testing';
import { ReviewOutputValidatorService } from './review-output-validator.service.js';
import { ReviewService } from '../review.service.js';

describe('ReviewOutputValidatorService', () => {
  let service: ReviewOutputValidatorService;

  const reviewServiceMock = {
    getChangedLines: vi.fn(),
  };

  const validFinding = {
    title: '[P2] Prevent unauthorized access',
    severity: 'P2',
    confidence: 0.95,
    category: 'authentication_authorization',
    filePath: 'src/auth/auth.service.ts',
    line: 10,
    endLine: 12,
    description: 'Authorization is not checked.',
    impact: 'Users may access another tenant resource.',
    suggestion: 'Add an authorization check.',
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewOutputValidatorService,
        {
          provide: ReviewService,
          useValue: reviewServiceMock,
        },
      ],
    }).compile();

    service = module.get<ReviewOutputValidatorService>(
      ReviewOutputValidatorService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should accept a valid review output', () => {
    const rawOutput = JSON.stringify({
      findings: [validFinding],
    });

    expect(service.parseAndValidateStructure(rawOutput)).toEqual({
      findings: [validFinding],
    });
  });

  it('should accept an empty findings array', () => {
    expect(
      service.parseAndValidateStructure('{"findings":[]}'),
    ).toEqual({ findings: [] });
  });

  it('should reject invalid JSON', () => {
    expect(() =>
      service.parseAndValidateStructure('{invalid json}'),
    ).toThrow('LLM returned invalid JSON');
  });

  it('should reject a non-object response', () => {
    expect(() =>
      service.parseAndValidateStructure('[]'),
    ).toThrow('Review output must be a JSON object');
  });

  it('should reject a response without a findings array', () => {
    expect(() =>
      service.parseAndValidateStructure('{"results":[]}'),
    ).toThrow('Review output must contain only a findings array');
  });

  it('should reject unexpected root properties', () => {
    expect(() =>
      service.parseAndValidateStructure(
        '{"findings":[],"extra":"value"}',
      ),
    ).toThrow('Review output must contain only a findings array');
  });

  it('should reject a finding with an invalid severity', () => {
    const finding = { ...validFinding, severity: 'P5' };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has an invalid severity');
  });

  it('should reject a finding with an invalid category', () => {
    const finding = { ...validFinding, category: 'style' };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has an invalid category');
  });

  it('should reject confidence outside the valid range', () => {
    const finding = { ...validFinding, confidence: 1.5 };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has invalid confidence');
  });

  it('should reject an invalid line range', () => {
    const finding = { ...validFinding, line: 15, endLine: 12 };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has an invalid line range');
  });

  it('should reject a finding with an empty required string', () => {
    const finding = { ...validFinding, description: '  ' };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has an invalid description');
  });

  it('should reject unexpected finding properties', () => {
    const finding = { ...validFinding, extra: 'unexpected' };

    expect(() =>
      service.parseAndValidateStructure(
        JSON.stringify({ findings: [finding] }),
      ),
    ).toThrow('Finding at index 0 has an invalid structure');
  });

    describe('filterFindingsByChangedLines', () => {
    const changedFiles = [
      {
        filename: 'src/auth/auth.service.ts',
        status: 'modified',
        additions: 2,
        deletions: 0,
        changes: 2,
        patch: [
          '@@ -9,2 +9,4 @@',
          ' existingLine();',
          '+addedLineOne();',
          '+addedLineTwo();',
          ' anotherExistingLine();',
        ].join('\n'),
      },
    ];

    it('should keep findings whose entire range is changed', () => {
      reviewServiceMock.getChangedLines.mockReturnValue(
        new Set([10, 11]),
      );

      const output = {
        findings: [
          {
            title: '[P2] Test finding',
            severity: 'P2' as const,
            confidence: 0.95,
            category: 'security' as const,
            filePath: 'src/auth/auth.service.ts',
            line: 10,
            endLine: 11,
            description: 'Test description.',
            impact: 'Test impact.',
            suggestion: 'Test suggestion.',
          },
        ],
      };

      expect(
        service.filterFindingsByChangedLines(output, changedFiles),
      ).toEqual(output);

      expect(reviewServiceMock.getChangedLines).toHaveBeenCalledWith(
        changedFiles[0].patch,
      );
    });

    it('should discard findings that reference an unknown file', () => {
      const output = {
        findings: [
          {
            title: '[P2] Test finding',
            severity: 'P2' as const,
            confidence: 0.95,
            category: 'security' as const,
            filePath: 'src/unknown.ts',
            line: 10,
            endLine: 10,
            description: 'Test description.',
            impact: 'Test impact.',
            suggestion: 'Test suggestion.',
          },
        ],
      };

      expect(
        service.filterFindingsByChangedLines(output, changedFiles),
      ).toEqual({ findings: [] });
    });

    it('should discard findings on unchanged lines', () => {
      reviewServiceMock.getChangedLines.mockReturnValue(
        new Set([10, 11]),
      );

      const output = {
        findings: [
          {
            title: '[P2] Test finding',
            severity: 'P2' as const,
            confidence: 0.95,
            category: 'security' as const,
            filePath: 'src/auth/auth.service.ts',
            line: 9,
            endLine: 9,
            description: 'Test description.',
            impact: 'Test impact.',
            suggestion: 'Test suggestion.',
          },
        ],
      };

      expect(
        service.filterFindingsByChangedLines(output, changedFiles),
      ).toEqual({ findings: [] });
    });

    it('should discard findings whose range includes unchanged lines', () => {
      reviewServiceMock.getChangedLines.mockReturnValue(
        new Set([10, 11]),
      );

      const output = {
        findings: [
          {
            title: '[P2] Test finding',
            severity: 'P2' as const,
            confidence: 0.95,
            category: 'security' as const,
            filePath: 'src/auth/auth.service.ts',
            line: 10,
            endLine: 12,
            description: 'Test description.',
            impact: 'Test impact.',
            suggestion: 'Test suggestion.',
          },
        ],
      };

      expect(
        service.filterFindingsByChangedLines(output, changedFiles),
      ).toEqual({ findings: [] });
    });
  });
});