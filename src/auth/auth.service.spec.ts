import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/decorators/roles.decorator';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { RefreshToken } from './refresh-token.entity';

describe('AuthService', () => {
  let service: AuthService;

  const mockUser = {
    id: 1,
    email: 'user@example.com',
    name: 'Test',
    passwordHash: 'hash',
    role: Role.AUTHOR,
    isActive: true,
  };

  const usersService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };

  const jwtService = {
    sign: jest.fn().mockReturnValue('signed-token'),
  };

  const refreshTokenRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest
              .fn()
              .mockImplementation((key: string, def: unknown) =>
                key === 'jwt.refreshExpiresInDays' ? 7 : def,
              ),
          },
        },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: refreshTokenRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('creates a user and returns tokens', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(mockUser);

      const result = await service.register({
        email: 'user@example.com',
        password: 'password123',
      });

      expect(result.accessToken).toBe('signed-token');
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('user@example.com');
      expect(refreshTokenRepository.save).toHaveBeenCalled();
    });

    it('rejects duplicate emails', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);

      await expect(
        service.register({
          email: 'user@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('rejects invalid credentials', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({ email: 'user@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects wrong password', async () => {
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        passwordHash: await bcrypt.hash('correct-password', 4),
      });

      await expect(
        service.login({ email: 'user@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('returns tokens for valid credentials', async () => {
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        passwordHash: await bcrypt.hash('correct-password', 4),
      });

      const result = await service.login({
        email: 'user@example.com',
        password: 'correct-password',
      });
      expect(result.accessToken).toBe('signed-token');
    });
  });

  describe('refresh', () => {
    it('rejects unknown tokens', async () => {
      refreshTokenRepository.findOne.mockResolvedValue(null);

      await expect(
        service.refresh({ refreshToken: 'unknown' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('revokes all tokens when a revoked token is reused', async () => {
      refreshTokenRepository.findOne.mockResolvedValue({
        id: 1,
        userId: 1,
        revoked: true,
        expiresAt: new Date(Date.now() + 100000),
        user: mockUser,
      });

      await expect(service.refresh({ refreshToken: 'reused' })).rejects.toThrow(
        UnauthorizedException,
      );
      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        { userId: 1, revoked: false },
        { revoked: true },
      );
    });

    it('rejects expired tokens', async () => {
      refreshTokenRepository.findOne.mockResolvedValue({
        id: 1,
        userId: 1,
        revoked: false,
        expiresAt: new Date(Date.now() - 1000),
        user: mockUser,
      });

      await expect(
        service.refresh({ refreshToken: 'expired' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rotates a valid token', async () => {
      refreshTokenRepository.findOne.mockResolvedValue({
        id: 1,
        userId: 1,
        revoked: false,
        expiresAt: new Date(Date.now() + 100000),
        user: mockUser,
      });

      const result = await service.refresh({ refreshToken: 'valid' });
      expect(result.accessToken).toBe('signed-token');
      expect(result.refreshToken).toBeDefined();
      expect(refreshTokenRepository.save).toHaveBeenCalled();
    });
  });
});
