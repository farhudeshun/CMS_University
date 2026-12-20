import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().default('postgres'),
  DB_PASSWORD: Joi.string().default('postgres'),
  DB_DATABASE: Joi.string().default('cms_service'),

  JWT_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.string().default('change-me-in-production'),
  }),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: Joi.number().integer().min(1).default(7),

  CORS_ORIGIN: Joi.string().default('*'),

  STORAGE_DRIVER: Joi.string().valid('local', 'minio').default('local'),
  UPLOAD_DIR: Joi.string().default('./uploads'),
  MINIO_ENDPOINT: Joi.string().default('localhost'),
  MINIO_PORT: Joi.number().default(9000),
  MINIO_ACCESS_KEY: Joi.string().default('minioadmin'),
  MINIO_SECRET_KEY: Joi.string().default('minioadmin'),
  MINIO_BUCKET: Joi.string().default('cms-media'),
  MINIO_USE_SSL: Joi.boolean().default(false),
  MINIO_PUBLIC_URL: Joi.string()
    .uri({ allowRelative: false })
    .allow('')
    .optional(),
  MINIO_PRESIGN_EXPIRY_SECS: Joi.number().integer().min(60).default(86400),

  ADMIN_EMAIL: Joi.string().email().default('admin@example.com'),
  ADMIN_PASSWORD: Joi.string().min(8).default('admin12345'),
});
