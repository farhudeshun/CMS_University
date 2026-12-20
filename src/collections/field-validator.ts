import { BadRequestException } from '@nestjs/common';
import {
  ENTRY_SLUG_PATTERN,
  FIELD_NAME_PATTERN,
  FieldDefinition,
  RESERVED_FIELD_NAMES,
} from './field.types';

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function assertValidFieldDefinitions(fields: FieldDefinition[]): void {
  const seen = new Set<string>();
  for (const field of fields) {
    if (!FIELD_NAME_PATTERN.test(field.name)) {
      throw new BadRequestException(
        `Field name "${field.name}" must be camelCase or snake starting with a letter`,
      );
    }
    if (RESERVED_FIELD_NAMES.has(field.name)) {
      throw new BadRequestException(`Field name "${field.name}" is reserved`);
    }
    if (seen.has(field.name)) {
      throw new BadRequestException(`Duplicate field "${field.name}"`);
    }
    seen.add(field.name);
    if (
      field.type === 'enum' &&
      (!field.enumValues || field.enumValues.length === 0)
    ) {
      throw new BadRequestException(
        `Enum field "${field.name}" needs enumValues`,
      );
    }
    if (
      (field.type === 'relation' || field.type === 'relationMany') &&
      !field.relationCollection
    ) {
      throw new BadRequestException(
        `Relation field "${field.name}" needs relationCollection`,
      );
    }
  }
}

export function applyFieldDefaults(
  fields: FieldDefinition[],
  data: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...data };
  for (const field of fields) {
    if (next[field.name] === undefined && field.defaultValue !== undefined) {
      next[field.name] = field.defaultValue;
    }
  }
  return next;
}

export function validateEntryData(
  fields: FieldDefinition[],
  data: Record<string, unknown>,
  options: { partial?: boolean } = {},
): Record<string, unknown> {
  const allowed = new Set(fields.map((f) => f.name));
  for (const key of Object.keys(data)) {
    if (!allowed.has(key)) {
      throw new BadRequestException(`Unknown field "${key}"`);
    }
  }

  const next: Record<string, unknown> = { ...data };

  for (const field of fields) {
    const value = next[field.name];
    const missing = value === undefined || value === null || value === '';

    if (missing) {
      if (!options.partial && field.required && field.type !== 'uid') {
        throw new BadRequestException(`Field "${field.name}" is required`);
      }
      continue;
    }

    next[field.name] = coerceAndValidate(field, value);
  }

  const uidField = fields.find((f) => f.type === 'uid');
  if (uidField) {
    const current = next[uidField.name];
    if ((current === undefined || current === '') && !options.partial) {
      const sourceName =
        fields.find((f) => f.name === 'title' || f.name === 'name')?.name ??
        fields.find((f) => f.type === 'string')?.name;
      const source = sourceName ? next[sourceName] : undefined;
      if (typeof source === 'string' && source.trim()) {
        next[uidField.name] = slugify(source);
      }
    }
    const slug = next[uidField.name];
    if (typeof slug === 'string' && slug && !ENTRY_SLUG_PATTERN.test(slug)) {
      throw new BadRequestException(
        `Field "${uidField.name}" must be lowercase kebab-case`,
      );
    }
    if (!options.partial && fieldRequiredUid(uidField) && !slug) {
      throw new BadRequestException(`Field "${uidField.name}" is required`);
    }
  }

  return next;
}

function fieldRequiredUid(field: FieldDefinition): boolean {
  return field.required !== false;
}

function coerceAndValidate(field: FieldDefinition, value: unknown): unknown {
  switch (field.type) {
    case 'string':
    case 'text':
    case 'richtext':
    case 'uid': {
      if (typeof value !== 'string') {
        throw new BadRequestException(`Field "${field.name}" must be a string`);
      }
      if (field.min !== undefined && value.length < field.min) {
        throw new BadRequestException(
          `Field "${field.name}" is shorter than ${field.min}`,
        );
      }
      if (field.max !== undefined && value.length > field.max) {
        throw new BadRequestException(
          `Field "${field.name}" is longer than ${field.max}`,
        );
      }
      return value;
    }
    case 'integer': {
      const n = typeof value === 'number' ? value : Number(value);
      if (!Number.isInteger(n)) {
        throw new BadRequestException(
          `Field "${field.name}" must be an integer`,
        );
      }
      assertNumericBounds(field, n);
      return n;
    }
    case 'float': {
      const n = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(n)) {
        throw new BadRequestException(`Field "${field.name}" must be a number`);
      }
      assertNumericBounds(field, n);
      return n;
    }
    case 'boolean': {
      if (typeof value === 'boolean') return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      throw new BadRequestException(`Field "${field.name}" must be a boolean`);
    }
    case 'date': {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new BadRequestException(
          `Field "${field.name}" must be a YYYY-MM-DD date`,
        );
      }
      return value;
    }
    case 'datetime': {
      if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
        throw new BadRequestException(
          `Field "${field.name}" must be an ISO datetime`,
        );
      }
      return value;
    }
    case 'enum': {
      if (typeof value !== 'string' || !field.enumValues?.includes(value)) {
        throw new BadRequestException(
          `Field "${field.name}" must be one of: ${(field.enumValues ?? []).join(', ')}`,
        );
      }
      return value;
    }
    case 'json':
      return value;
    case 'media':
    case 'relation': {
      const id = typeof value === 'number' ? value : Number(value);
      if (!Number.isInteger(id) || id < 1) {
        throw new BadRequestException(
          `Field "${field.name}" must be a positive integer id`,
        );
      }
      return id;
    }
    case 'mediaMany':
    case 'relationMany': {
      if (!Array.isArray(value)) {
        throw new BadRequestException(
          `Field "${field.name}" must be an array of ids`,
        );
      }
      return value.map((item) => {
        const id = typeof item === 'number' ? item : Number(item);
        if (!Number.isInteger(id) || id < 1) {
          throw new BadRequestException(
            `Field "${field.name}" must contain positive integer ids`,
          );
        }
        return id;
      });
    }
    default:
      throw new BadRequestException(
        `Unsupported field type "${String(field.type)}"`,
      );
  }
}

function assertNumericBounds(field: FieldDefinition, n: number): void {
  if (field.min !== undefined && n < field.min) {
    throw new BadRequestException(
      `Field "${field.name}" must be >= ${field.min}`,
    );
  }
  if (field.max !== undefined && n > field.max) {
    throw new BadRequestException(
      `Field "${field.name}" must be <= ${field.max}`,
    );
  }
}

export function extractSearchText(data: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const value of Object.values(data)) {
    if (typeof value === 'string') parts.push(value);
    else if (typeof value === 'number' || typeof value === 'boolean') {
      parts.push(String(value));
    }
  }
  return parts.join(' ');
}

export function extractSlug(
  fields: FieldDefinition[],
  data: Record<string, unknown>,
): string | undefined {
  const uid = fields.find((f) => f.type === 'uid');
  if (uid && typeof data[uid.name] === 'string') {
    return data[uid.name] as string;
  }
  if (typeof data.slug === 'string') return data.slug;
  return undefined;
}
