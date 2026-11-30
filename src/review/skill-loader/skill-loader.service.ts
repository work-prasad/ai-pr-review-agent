
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface SkillRule {
  filename: string;
  content: string;
}

export interface ReviewSkill {
  instructions: string;
  rules: SkillRule[];
  outputSchema: Record<string, unknown>;
}

const SKILL_DIRECTORY = join(
  process.cwd(),
  'skills',
  'pr-review',
);

const RULE_FILES = [
  'correctness-business-logic.md',
  'security.md',
  'authentication-authorization.md',
  'database-data-integrity.md',
  'async-reliability.md',
  'performance-scalability.md',
  'api-validation.md',
  'testing-regression.md',
];

@Injectable()
export class SkillLoaderService {
  async loadSkill(): Promise<ReviewSkill> {
    try {
      const [instructions, ruleContents, schemaContent] =
        await Promise.all([
          readFile(join(SKILL_DIRECTORY, 'SKILL.md'), 'utf8'),

          Promise.all(
            RULE_FILES.map(async (filename) => ({
              filename,
              content: await readFile(
                join(SKILL_DIRECTORY, 'rules', filename),
                'utf8',
              ),
            })),
          ),

          readFile(
            join(SKILL_DIRECTORY, 'schemas', 'review-output.schema.json'),
            'utf8',
          ),
        ]);

      const outputSchema: unknown = JSON.parse(schemaContent);

      if (
        typeof outputSchema !== 'object' ||
        outputSchema === null ||
        Array.isArray(outputSchema)
      ) {
        throw new Error('Review output schema must be a JSON object');
      }

      return {
        instructions,
        rules: ruleContents,
        outputSchema: outputSchema as Record<string, unknown>,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        `Failed to load PR review skill: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  }
}
