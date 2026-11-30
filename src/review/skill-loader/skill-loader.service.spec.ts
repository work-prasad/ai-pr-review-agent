
import { Test, TestingModule } from '@nestjs/testing';
import { SkillLoaderService } from './skill-loader.service.js';

describe('SkillLoaderService', () => {
  let service: SkillLoaderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SkillLoaderService],
    }).compile();

    service = module.get<SkillLoaderService>(SkillLoaderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('loadSkill', () => {
    it('should load the main review instructions', async () => {
      const skill = await service.loadSkill();

      expect(skill.instructions).toContain('# PR Review Skill');
      expect(skill.instructions).toContain('## Review Principles');
      expect(skill.instructions).toContain('## Output Contract');
    });

    it('should load all eight specialized rule files', async () => {
      const skill = await service.loadSkill();

      expect(skill.rules).toHaveLength(8);

      expect(skill.rules.map((rule) => rule.filename)).toEqual(
        expect.arrayContaining([
          'correctness-business-logic.md',
          'security.md',
          'authentication-authorization.md',
          'database-data-integrity.md',
          'async-reliability.md',
          'performance-scalability.md',
          'api-validation.md',
          'testing-regression.md',
        ]),
      );

      for (const rule of skill.rules) {
        expect(rule.content.trim().length).toBeGreaterThan(0);
      }
    });

    it('should load the output schema as a parsed JSON object', async () => {
      const skill = await service.loadSkill();

      expect(skill.outputSchema).toBeDefined();
      expect(skill.outputSchema.type).toBe('object');
      expect(skill.outputSchema.required).toContain('findings');
    });

    it('should include all supported finding categories in the schema', async () => {
      const skill = await service.loadSkill();

      const definitions = skill.outputSchema.$defs as Record<
        string,
        Record<string, unknown>
      >;

      const finding = definitions.finding;
      const properties = finding.properties as Record<
        string,
        Record<string, unknown>
      >;

      expect(properties.category.enum).toEqual(
        expect.arrayContaining([
          'correctness_business_logic',
          'security',
          'authentication_authorization',
          'database_integrity',
          'async_reliability',
          'performance_scalability',
          'api_validation',
          'testing_regression',
        ]),
      );
    });
  });
});
