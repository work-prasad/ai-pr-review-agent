
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { LlmService } from './llm.service.js';

const { createMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
}));

vi.mock('openai', () => ({
  default: class {
    responses = {
      create: createMock,
    };
  },
}));

describe('LlmService', () => {
  let service: LlmService;

  const configService = {
    get: vi.fn(),
  };

  const schema = {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        minLength: 1,
      },
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    configService.get.mockImplementation(
      (key: string, defaultValue?: string) => {
        if (key === 'OPENAI_API_KEY') {
          return 'test-api-key';
        }

        if (key === 'OPENAI_MODEL') {
          return 'test-model';
        }

        return defaultValue;
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LlmService,
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<LlmService>(LlmService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should reject requests when the API key is missing', async () => {
    configService.get.mockReturnValue(undefined);

    await expect(
      service.generateStructuredOutput(
        'Review instructions',
        'Test input',
        schema,
      ),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('should reject the example placeholder API key', async () => {
    configService.get.mockReturnValue('your_openai_api_key');

    await expect(
      service.generateStructuredOutput(
        'Review instructions',
        'Test input',
        schema,
      ),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('should send a strict structured output request to OpenAI', async () => {
    createMock.mockResolvedValue({
      output_text: '{"findings":[]}',
    });

    const result = await service.generateStructuredOutput(
      'Review instructions',
      'PR changes to review',
      schema,
    );

    expect(result).toBe('{"findings":[]}');

    expect(createMock).toHaveBeenCalledWith({
      model: 'test-model',
      instructions: 'Review instructions',
      input: 'PR changes to review',
      text: {
        format: {
          type: 'json_schema',
          name: 'pr_review',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
              },
            },
          },
        },
      },
    });
  });
});
