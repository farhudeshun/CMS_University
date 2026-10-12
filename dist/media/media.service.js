"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const media_entity_1 = require("./media.entity");
const ALLOWED_MIMETYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024;
let MediaService = class MediaService {
    mediaRepository;
    configService;
    constructor(mediaRepository, configService) {
        this.mediaRepository = mediaRepository;
        this.configService = configService;
    }
    get uploadDir() {
        return this.configService.get('uploadDir', './uploads');
    }
    async save(file, uploadedById) {
        if (!file) {
            throw new common_1.BadRequestException('No file provided');
        }
        if (!ALLOWED_MIMETYPES.has(file.mimetype)) {
            throw new common_1.BadRequestException(`File type "${file.mimetype}" is not allowed`);
        }
        if (file.size > MAX_FILE_SIZE) {
            throw new common_1.BadRequestException('File exceeds the 10 MB limit');
        }
        const media = this.mediaRepository.create({
            filename: file.filename,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            url: `/uploads/${file.filename}`,
            uploadedById,
        });
        return this.mediaRepository.save(media);
    }
    findAll() {
        return this.mediaRepository.find({
            relations: { uploadedBy: true },
            order: { createdAt: 'DESC' },
        });
    }
    async remove(id) {
        const media = await this.mediaRepository.findOne({ where: { id } });
        if (!media) {
            throw new common_1.NotFoundException(`Media #${id} not found`);
        }
        await this.mediaRepository.remove(media);
    }
};
exports.MediaService = MediaService;
exports.MediaService = MediaService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(media_entity_1.Media)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService])
], MediaService);
//# sourceMappingURL=media.service.js.map