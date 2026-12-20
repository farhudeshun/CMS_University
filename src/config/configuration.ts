export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  database: {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_DATABASE ?? 'cms_service',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'change-me-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    refreshExpiresInDays: parseInt(
      process.env.JWT_REFRESH_EXPIRES_DAYS ?? '7',
      10,
    ),
  },
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  storage: {
    driver: process.env.STORAGE_DRIVER ?? 'local',
    uploadDir: process.env.UPLOAD_DIR ?? './uploads',
    minio: {
      endpoint: process.env.MINIO_ENDPOINT ?? 'localhost',
      port: parseInt(process.env.MINIO_PORT ?? '9000', 10),
      accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
      bucket: process.env.MINIO_BUCKET ?? 'cms-media',
      useSsl: process.env.MINIO_USE_SSL === 'true',
      /**
       * Hostname used when generating presigned URLs. Set this when the
       * MinIO endpoint is not reachable by clients under its internal
       * name (e.g. `minio` inside Docker, exposed as localhost:9000).
       */
      publicUrl: process.env.MINIO_PUBLIC_URL ?? '',
      presignExpirySecs: parseInt(
        process.env.MINIO_PRESIGN_EXPIRY_SECS ?? '86400',
        10,
      ),
    },
  },
});
