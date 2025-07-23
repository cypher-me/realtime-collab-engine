import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

const mockUsersService = { findByUsername: jest.fn(), create: jest.fn() };
const mockJwtService = { sign: jest.fn(() => 'mock.jwt.token') };

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  it('should throw UnauthorizedException for unknown user', async () => {
    mockUsersService.findByUsername.mockResolvedValue(null);
    await expect(service.login('unknown', 'pass')).rejects.toThrow(UnauthorizedException);
  });

  it('should return token on successful login', async () => {
    const hash = await bcrypt.hash('pass123', 10);
    mockUsersService.findByUsername.mockResolvedValue({ id: '1', username: 'alice', passwordHash: hash });
    const result = await service.login('alice', 'pass123');
    expect(result.token).toBe('mock.jwt.token');
  });
});
