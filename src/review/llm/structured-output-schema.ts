
type JsonSchema = Record<string, unknown>;

const UNSUPPORTED_STRING_CONSTRAINTS = [
  'minLength',
  'maxLength',
  'pattern',
];

export function toOpenAiStructuredSchema(
  schema: JsonSchema,
): JsonSchema {
  const converted = JSON.parse(JSON.stringify(schema)) as JsonSchema;

  delete converted.$schema;
  delete converted.$id;
  delete converted.title;
  delete converted.description;

  const processNode = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(processNode);
      return;
    }

    if (typeof node !== 'object' || node === null) {
      return;
    }

    const record = node as JsonSchema;

    for (const key of UNSUPPORTED_STRING_CONSTRAINTS) {
      delete record[key];
    }

    Object.values(record).forEach(processNode);
  };

  processNode(converted);

  return converted;
}
