import { Injectable } from '@nestjs/common';
import { ReviewService, type ChangedFile } from '../review.service.js';

export interface ReviewFinding {
  title: string;
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  confidence: number;
  category:
    | 'correctness_business_logic'
    | 'security'
    | 'authentication_authorization'
    | 'database_integrity'
    | 'async_reliability'
    | 'performance_scalability'
    | 'api_validation'
    | 'testing_regression';
  filePath: string;
  line: number;
  endLine: number;
  description: string;
  impact: string;
  suggestion: string;
}

export interface ReviewOutput {
  findings: ReviewFinding[];
}

@Injectable()
export class ReviewOutputValidatorService {
  constructor(private readonly reviewService: ReviewService) {}

    parseAndValidateStructure(rawOutput: string): ReviewOutput {
    let parsed: unknown;

    try {
      parsed = JSON.parse(rawOutput);
    } catch {
      throw new Error('LLM returned invalid JSON');
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error('Review output must be a JSON object');
    }

    const output = parsed as Record<string, unknown>;

    if (
      Object.keys(output).length !== 1 ||
      !Array.isArray(output.findings)
    ) {
      throw new Error('Review output must contain only a findings array');
    }

    const validSeverities = ['P1', 'P2', 'P3', 'P4'];

    const validCategories = [
      'correctness_business_logic',
      'security',
      'authentication_authorization',
      'database_integrity',
      'async_reliability',
      'performance_scalability',
      'api_validation',
      'testing_regression',
    ];

    const requiredStringFields = [
      'title',
      'filePath',
      'description',
      'impact',
      'suggestion',
    ];

    for (const [index, item] of output.findings.entries()) {
      if (
        typeof item !== 'object' ||
        item === null ||
        Array.isArray(item)
      ) {
        throw new Error(`Finding at index ${index} must be an object`);
      }

      const finding = item as Record<string, unknown>;

      if (
        Object.keys(finding).length !== 10 ||
        ![
          'title',
          'severity',
          'confidence',
          'category',
          'filePath',
          'line',
          'endLine',
          'description',
          'impact',
          'suggestion',
        ].every((key) => Object.hasOwn(finding, key))
      ) {
        throw new Error(`Finding at index ${index} has an invalid structure`);
      }

      for (const field of requiredStringFields) {
        if (
          typeof finding[field] !== 'string' ||
          finding[field].trim().length === 0
        ) {
          throw new Error(
            `Finding at index ${index} has an invalid ${field}`,
          );
        }
      }

      if (
        typeof finding.severity !== 'string' ||
        !validSeverities.includes(finding.severity)
      ) {
        throw new Error(`Finding at index ${index} has an invalid severity`);
      }

      if (
        typeof finding.category !== 'string' ||
        !validCategories.includes(finding.category)
      ) {
        throw new Error(`Finding at index ${index} has an invalid category`);
      }

      if (
        typeof finding.confidence !== 'number' ||
        !Number.isFinite(finding.confidence) ||
        finding.confidence < 0 ||
        finding.confidence > 1
      ) {
        throw new Error(`Finding at index ${index} has invalid confidence`);
      }

      if (
        !Number.isSafeInteger(finding.line) ||
        (finding.line as number) < 1 ||
        !Number.isSafeInteger(finding.endLine) ||
        (finding.endLine as number) < (finding.line as number)
      ) {
        throw new Error(`Finding at index ${index} has an invalid line range`);
      }
    }

    return output as unknown as ReviewOutput;
  }

    filterFindingsByChangedLines(
    output: ReviewOutput,
    changedFiles: ChangedFile[],
  ): ReviewOutput {
    const filesByPath = new Map(
      changedFiles.map((file) => [file.filename, file]),
    );

    const findings = output.findings.filter((finding) => {
      const file = filesByPath.get(finding.filePath);

      if (!file?.patch) {
        return false;
      }

      const changedLines = this.reviewService.getChangedLines(file.patch);

      for (let line = finding.line; line <= finding.endLine; line++) {
        if (!changedLines.has(line)) {
          return false;
        }
      }

      return true;
    });

    return { findings };
  }
}