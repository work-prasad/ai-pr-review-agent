
import { describe, expect, it } from 'vitest';
import { toOpenAiStructuredSchema } from './structured-output-schema.js';

describe('toOpenAiStructuredSchema', () => {
  it('should remove root metadata', () => {
    const schema = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $id: 'example',
      title: 'Example',
      description: 'Example schema',
      type: 'object',
    };

    expect(toOpenAiStructuredSchema(schema)).toEqual({
      type: 'object',
    });
  });

  it('should remove unsupported string constraints recursively', () => {
    const schema = {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          minLength: 1,
          maxLength: 200,
          pattern: '^[a-z]+$',
        },
      },
    };

    expect(toOpenAiStructuredSchema(schema)).toEqual({
      type: 'object',
      properties: {
        title: {
          type: 'string',
        },
      },
    });
  });

  it('should preserve supported constraints and references', () => {
    const schema = {
      type: 'object',
      additionalProperties: false,
      properties: {
        severity: {
          type: 'string',
          enum: ['P1', 'P2'],
        },
        confidence: {
          type: 'number',
          minimum: 0,
          maximum: 1,
        },
        finding: {
          $ref: '#/$defs/finding',
        },
      },
      $defs: {
        finding: {
          type: 'object',
        },
      },
    };

    expect(toOpenAiStructuredSchema(schema)).toEqual(schema);
  });

  it('should not mutate the original schema', () => {
    const schema = {
      type: 'string',
      minLength: 1,
    };

    toOpenAiStructuredSchema(schema);

    expect(schema).toEqual({
      type: 'string',
      minLength: 1,
    });
  });
});
