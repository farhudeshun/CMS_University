export type Role = 'admin' | 'editor' | 'author';

export interface User {
  id: number;
  email: string;
  name?: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
}

export interface FieldDefinition {
  name: string;
  label?: string;
  type: string;
  required?: boolean;
  unique?: boolean;
  enumValues?: string[];
  relationCollection?: string;
}

export interface Collection {
  id: number;
  name: string;
  slug: string;
  description: string;
  kind: 'collection' | 'single';
  fields: FieldDefinition[];
}

export interface Entry {
  id: number;
  collectionId: number;
  locale: string;
  slug?: string;
  status: 'draft' | 'published' | 'archived';
  data: Record<string, unknown>;
  publishedData?: Record<string, unknown> | null;
  hasDraftChanges?: boolean;
  author?: { id: number; email: string; name?: string };
  publishedAt?: string | null;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface MediaItem {
  id: number;
  originalName: string;
  mimetype: string;
  size: number;
  url: string;
  alt: string;
  caption: string;
  folderId?: number | null;
  createdAt: string;
}

export interface Revision {
  id: number;
  version: number;
  note: string;
  status: string;
  createdAt: string;
}
