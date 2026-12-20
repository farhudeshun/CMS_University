import { BadRequestException } from '@nestjs/common';
import {
  applyFieldDefaults,
  slugify,
  validateEntryData,
} from './field-validator';
import { FieldDefinition } from './field.types';

const fields: FieldDefinition[] = [
  { name: 'title', type: 'string', required: true },
  { name: 'slug', type: 'uid', required: true },
  { name: 'count', type: 'integer', min: 0 },
  { name: 'status', type: 'enum', enumValues: ['open', 'closed'] },
];

describe('field-validator', () => {
  it('slugifies titles', () => {
    expect(slugify('Hello World!')).toBe('hello-world');
  });

  it('rejects unknown fields', () => {
    expect(() =>
      validateEntryData(fields, { title: 'A', extra: true }),
    ).toThrow(BadRequestException);
  });

  it('requires mandatory fields', () => {
    expect(() => validateEntryData(fields, { slug: 'a' })).toThrow(
      BadRequestException,
    );
  });

  it('auto-generates uid from title', () => {
    const result = validateEntryData(fields, { title: 'Hello World' });
    expect(result.slug).toBe('hello-world');
  });

  it('applies defaults', () => {
    const withDefault: FieldDefinition[] = [
      { name: 'title', type: 'string', defaultValue: 'Untitled' },
    ];
    expect(applyFieldDefaults(withDefault, {})).toEqual({ title: 'Untitled' });
  });
});
