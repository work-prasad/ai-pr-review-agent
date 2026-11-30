
import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { toOpenAiStructuredSchema } from './structured-output-schema.js';

@Injectable()
export class LlmService {
  private client: OpenAI | undefined;

  constructor(private readonly configService: ConfigService) {}

  async generateStructuredOutput(
    instructions: string,
    input: string,
    schema: Record<string, unknown>,
  ): Promise<string> {
    const client = this.getClient();

    const response = await client.responses.create({
      model: this.configService.get<string>(
        'OPENAI_MODEL',
        'gpt-6.2-astra',
      ),
      instructions,
      input,
      text: {
        format: {
          type: 'json_schema',
          name: 'pr_review',
          strict: true,
          schema: toOpenAiStructuredSchema(schema),
        },
      },
    });

    return response.output_text;
  }

  private getClient(): OpenAI {
    if (this.client) {
      return this.client;
    }

    const apiKey = this.configService
      .get<string>('OPENAI_API_KEY')
      ?.trim();

    if (!apiKey || apiKey === 'your_openai_api_key') {
      throw new ServiceUnavailableException(
        'OpenAI API key is not configured',
      );
    }

    this.client = new OpenAI({
      apiKey,
      maxRetries: 1,
      timeout: 30_000,
    });

    return this.client;
  }
}
