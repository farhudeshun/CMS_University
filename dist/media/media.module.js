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
const crypto_1 = require("crypto");
const path_1 = require("path");
const multer_1 = require("multer");
const media_controller_1 = require("./media.controller");
const media_entity_1 = require("./media.entity");
const media_service_1 = require("./media.service");
const ALLOWED_MIMETYPES = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
];
let MediaModule = class MediaModule {
};
exports.MediaModule = MediaModule;
exports.MediaModule = MediaModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([media_entity_1.Media]),
            platform_express_1.MulterModule.registerAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    storage: (0, multer_1.diskStorage)({
                        destination: config.get('uploadDir', './uploads'),
                        filename: (_req, file, cb) => {
                            const safeName = `${Date.now()}-${(0, crypto_1.randomBytes)(6).toString('hex')}${(0, path_1.extname)(file.originalname).toLowerCase()}`;
                            cb(null, safeName);
                        },
                    }),
                    fileFilter: (_req, file, cb) => {
                        if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
                            cb(new common_1.BadRequestException(`File type "${file.mimetype}" is not allowed`), false);
                            return;
                        }
                        cb(null, true);
                    },
                    limits: { fileSize: 10 * 1024 * 1024 },
                }),
            }),
        ],
        controllers: [media_controller_1.MediaController],
        providers: [media_service_1.MediaService],
    })
], MediaModule);
//# sourceMappingURL=media.module.js.map