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
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const pagination_1 = require("../common/pagination");
const webhooks_service_1 = require("../webhooks/webhooks.service");
const file_signature_1 = require("./file-signature");
const media_folder_entity_1 = require("./media-folder.entity");
const media_entity_1 = require("./media.entity");
const storage_service_1 = require("./storage/storage.service");
const MAX_FILE_SIZE = 10 * 1024 * 1024;
let MediaService = class MediaService {
    mediaRepository;
    folderRepository;
    storage;
    webhooksService;
    constructor(mediaRepository, folderRepository, storage, webhooksService) {
        this.mediaRepository = mediaRepository;
        this.folderRepository = folderRepository;
        this.storage = storage;
        this.webhooksService = webhooksService;
    }
    async save(file, uploadedById, extras = {}) {
        if (!file) {
            throw new common_1.BadRequestException('No file provided');
        }
        if (file.size > MAX_FILE_SIZE) {
            throw new common_1.BadRequestException('File exceeds the 10 MB limit');
        }
        const detected = (0, file_signature_1.detectMime)(file.buffer);
        if (!detected || !file_signature_1.ALLOWED_MIMETYPES.has(detected)) {
            throw new common_1.BadRequestException('File type is not allowed');
        }
        if (extras.folderId) {
            const folder = await this.folderRepository.findOne({
                where: { id: extras.folderId },
            });
            if (!folder)
                throw new common_1.BadRequestException('Folder not found');
        }
        const { key } = await this.storage.upload(file.buffer, file.originalname, detected);
        const dimensions = (0, file_signature_1.readImageSize)(file.buffer, detected);
        const media = this.mediaRepository.create({
            filename: key,
            originalName: file.originalname,
            mimetype: detected,
            size: file.size,
            url: key,
            alt: extras.alt ?? '',
            caption: extras.caption ?? '',
            folderId: extras.folderId,
            checksum: (0, crypto_1.createHash)('sha256').update(file.buffer).digest('hex'),
            width: dimensions.width,
            height: dimensions.height,
            uploadedById,
        });
        const saved = await this.mediaRepository.save(media);
        const response = await this.toResponse(saved);
        await this.webhooksService.dispatch('media.uploaded', { media: response });
        return response;
    }
    async findAll(query) {
        const { page, limit } = (0, pagination_1.parsePageLimit)(query.page, query.limit);
        const qb = this.mediaRepository
            .createQueryBuilder('media')
            .leftJoinAndSelect('media.uploadedBy', 'uploadedBy')
            .orderBy('media.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);
        if (query.folderId) {
            qb.andWhere('media.folderId = :folderId', { folderId: query.folderId });
        }
        if (query.search) {
            qb.andWhere('(media.originalName ILIKE :q OR media.alt ILIKE :q OR media.caption ILIKE :q)', { q: `%${query.search}%` });
        }
        const [items, total] = await qb.getManyAndCount();
        const mapped = await Promise.all(items.map((m) => this.toResponse(m)));
        return (0, pagination_1.paginate)(mapped, total, page, limit);
    }
    async findOne(id) {
        const media = await this.mediaRepository.findOne({
            where: { id },
            relations: { uploadedBy: true },
        });
        if (!media) {
            throw new common_1.NotFoundException(`Media #${id} not found`);
        }
        return this.toResponse(media);
    }
    async update(id, data) {
        const media = await this.mediaRepository.findOne({
            where: { id },
            relations: { uploadedBy: true },
        });
        if (!media)
            throw new common_1.NotFoundException(`Media #${id} not found`);
        if (data.alt !== undefined)
            media.alt = data.alt;
        if (data.caption !== undefined)
            media.caption = data.caption;
        if (data.folderId !== undefined)
            media.folderId = data.folderId;
        return this.toResponse(await this.mediaRepository.save(media));
    }
    async remove(id) {
        const media = await this.mediaRepository.findOne({ where: { id } });
        if (!media) {
            throw new common_1.NotFoundException(`Media #${id} not found`);
        }
        await this.storage.delete(media.filename);
        await this.mediaRepository.softRemove(media);
        await this.webhooksService.dispatch('media.deleted', { id });
    }
    listFolders() {
        return this.folderRepository.find({ order: { name: 'ASC' } });
    }
    async createFolder(input) {
        return this.folderRepository.save(this.folderRepository.create(input));
    }
    async removeFolder(id) {
        const folder = await this.folderRepository.findOne({ where: { id } });
        if (!folder)
            throw new common_1.NotFoundException(`Folder #${id} not found`);
        await this.folderRepository.remove(folder);
    }
    async toResponse(media) {
        return {
            id: media.id,
            originalName: media.originalName,
            mimetype: media.mimetype,
            size: media.size,
            url: await this.storage.getUrl(media.filename),
            alt: media.alt,
            caption: media.caption,
            width: media.width,
            height: media.height,
            folderId: media.folderId,
            uploadedBy: media.uploadedBy
                ? { id: media.uploadedBy.id, email: media.uploadedBy.email }
                : undefined,
            createdAt: media.createdAt,
            updatedAt: media.updatedAt,
        };
    }
};
exports.MediaService = MediaService;
exports.MediaService = MediaService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(media_entity_1.Media)),
    __param(1, (0, typeorm_1.InjectRepository)(media_folder_entity_1.MediaFolder)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        storage_service_1.StorageService,
        webhooks_service_1.WebhooksService])
], MediaService);
//# sourceMappingURL=media.service.js.map