export const FIELD_TYPES = [
  'string',
  'text',
  'richtext',
  'integer',
  'float',
  'boolean',
  'date',
  'datetime',
  'enum',
  'json',
  'uid',
  'media',
  'mediaMany',
  'relation',
  'relationMany',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldDefinition {
  name: string;
  label?: string;
  type: FieldType;
  required?: boolean;
  unique?: boolean;
  localized?: boolean;
  enumValues?: string[];
  relationCollection?: string;
  defaultValue?: unknown;
  min?: number;
  max?: number;
}

export const FIELD_NAME_PATTERN = /^[a-z][a-zA-Z0-9_]*$/;
export const COLLECTION_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ENTRY_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_FIELD_NAMES = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'deletedAt',
  'status',
  'locale',
  'publishedAt',
  'scheduledAt',
  'authorId',
]);
