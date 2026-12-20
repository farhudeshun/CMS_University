/**
 * Abstraction over where media binaries live. Swap drivers with the
 * STORAGE_DRIVER env var ('local' writes to disk, 'minio' uses an
 * S3-compatible MinIO bucket).
 */
export interface StoredObject {
  /** Object key / filename as stored in the backend. */
  key: string;
  size: number;
}

export abstract class StorageService {
  /** Called once at boot; creates buckets/dirs if missing. */
  abstract onModuleInit(): Promise<void>;

  abstract upload(
    buffer: Buffer,
    originalName: string,
    mimetype: string,
  ): Promise<StoredObject>;

  abstract delete(key: string): Promise<void>;

  /** Returns a URL clients can use to fetch the object. */
  abstract getUrl(key: string): Promise<string>;

  /** Cheap liveness probe for the health endpoint. */
  abstract ping(): Promise<boolean>;
}
