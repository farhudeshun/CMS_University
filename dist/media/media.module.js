"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const auth_module_1 = require("../auth/auth.module");
const webhooks_module_1 = require("../webhooks/webhooks.module");
const file_signature_1 = require("./file-signature");
const media_controller_1 = require("./media.controller");
const media_folder_entity_1 = require("./media-folder.entity");
const media_entity_1 = require("./media.entity");
const media_service_1 = require("./media.service");
const storage_service_1 = require("./storage/storage.service");
const local_storage_service_1 = require("./storage/local-storage.service");
const minio_storage_service_1 = require("./storage/minio-storage.service");
let MediaModule = class MediaModule {
};
exports.MediaModule = MediaModule;
exports.MediaModule = MediaModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([media_entity_1.Media, media_folder_entity_1.MediaFolder]),
            auth_module_1.AuthModule,
            webhooks_module_1.WebhooksModule,
            platform_express_1.MulterModule.register({
                storage: (0, multer_1.memoryStorage)(),
                limits: { fileSize: 10 * 1024 * 1024 },
                fileFilter: (_req, file, cb) => {
                    if (!file_signature_1.ALLOWED_MIMETYPES.has(file.mimetype)) {
                        cb(new Error(`File type "${file.mimetype}" is not allowed`), false);
                        return;
                    }
                    cb(null, true);
                },
            }),
        ],
        controllers: [media_controller_1.MediaController],
        providers: [
            media_service_1.MediaService,
            {
                provide: storage_service_1.StorageService,
                inject: [config_1.ConfigService],
                useFactory: (config) => {
                    const driver = config.get('storage.driver', 'local');
                    return driver === 'minio'
                        ? new minio_storage_service_1.MinioStorageService(config)
                        : new local_storage_service_1.LocalStorageService(config);
                },
            },
        ],
        exports: [storage_service_1.StorageService, media_service_1.MediaService],
    })
], MediaModule);
//# sourceMappingURL=media.module.js.map