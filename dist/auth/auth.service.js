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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const bcrypt = __importStar(require("bcryptjs"));
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const users_service_1 = require("../users/users.service");
const refresh_token_entity_1 = require("./refresh-token.entity");
let AuthService = class AuthService {
    usersService;
    jwtService;
    configService;
    refreshTokenRepository;
    constructor(usersService, jwtService, configService, refreshTokenRepository) {
        this.usersService = usersService;
        this.jwtService = jwtService;
        this.configService = configService;
        this.refreshTokenRepository = refreshTokenRepository;
    }
    async register(dto) {
        const existing = await this.usersService.findByEmail(dto.email);
        if (existing) {
            throw new common_1.ConflictException('Email already registered');
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const user = await this.usersService.create({
            email: dto.email,
            passwordHash,
            name: dto.name,
        });
        return this.issueTokens(user.id, user.email, user.role, user.name);
    }
    async login(dto) {
        const user = await this.usersService.findByEmail(dto.email);
        if (!user ||
            !user.isActive ||
            !(await bcrypt.compare(dto.password, user.passwordHash))) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        return this.issueTokens(user.id, user.email, user.role, user.name);
    }
    async refresh(dto) {
        const tokenHash = this.hashToken(dto.refreshToken);
        const stored = await this.refreshTokenRepository.findOne({
            where: { tokenHash },
            relations: { user: true },
        });
        if (!stored) {
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
        if (stored.revoked) {
            await this.refreshTokenRepository.update({ userId: stored.userId, revoked: false }, { revoked: true });
            throw new common_1.UnauthorizedException('Refresh token reuse detected');
        }
        if (stored.expiresAt.getTime() < Date.now()) {
            throw new common_1.UnauthorizedException('Refresh token expired');
        }
        stored.revoked = true;
        await this.refreshTokenRepository.save(stored);
        const { user } = stored;
        return this.issueTokens(user.id, user.email, user.role, user.name);
    }
    async logout(dto) {
        const tokenHash = this.hashToken(dto.refreshToken);
        await this.refreshTokenRepository.update({ tokenHash }, { revoked: true });
        return { success: true };
    }
    async me(userId) {
        const user = await this.usersService.findById(userId);
        if (!user) {
            throw new common_1.UnauthorizedException();
        }
        return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            createdAt: user.createdAt,
        };
    }
    async issueTokens(id, email, role, name) {
        const accessToken = this.jwtService.sign({ sub: id, email, role });
        const refreshToken = (0, crypto_1.randomBytes)(48).toString('hex');
        const days = this.configService.get('jwt.refreshExpiresInDays', 7);
        const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        await this.refreshTokenRepository.save({
            tokenHash: this.hashToken(refreshToken),
            userId: id,
            expiresAt,
        });
        return {
            accessToken,
            refreshToken,
            user: { id, email, name, role },
        };
    }
    hashToken(token) {
        return (0, crypto_1.createHash)('sha256').update(token).digest('hex');
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, typeorm_1.InjectRepository)(refresh_token_entity_1.RefreshToken)),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        jwt_1.JwtService,
        config_1.ConfigService,
        typeorm_2.Repository])
], AuthService);
//# sourceMappingURL=auth.service.js.map