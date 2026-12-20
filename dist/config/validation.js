"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.envValidationSchema = void 0;
const Joi = __importStar(require("joi"));
exports.envValidationSchema = Joi.object({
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
//# sourceMappingURL=validation.js.map