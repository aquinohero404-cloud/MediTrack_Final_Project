
import {
  Controller, Post, Body, Injectable,
  UnauthorizedException, CanActivate,
  ExecutionContext, Module, UseGuards,
  Get, Req, ForbiddenException
} from '@nestjs/common';

import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { IsEmail, IsString } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { User } from './entities';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private users: Repository<User>,
    private jwt: JwtService,
    private config: ConfigService
  ) {}

  async login(d: LoginDto) {
    const u = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: d.email })
      .getOne();

    if (
      !u ||
      u.accountStatus !== 'active' ||
      !(await bcrypt.compare(d.password, u.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      access_token: await this.jwt.signAsync({
        sub: u.userId,
        role: u.role,
        email: u.email
      }),
      token_type: 'Bearer',
      user: {
        userId: u.userId,
        fullName: u.fullName,
        role: u.role
      }
    };
  }

  async seed() {
    if (await this.users.count() === 0) {
      const email = this.config.get<string>('ADMIN_EMAIL');
      const password = this.config.get<string>('ADMIN_PASSWORD');

      if (!email || !password || password.length < 12) {
        throw new Error(
          'Configure ADMIN_EMAIL and ADMIN_PASSWORD in .env. Password must be at least 12 characters.'
        );
      }

      await this.users.save(
        this.users.create({
          fullName: 'Administrator',
          email,
          passwordHash: await bcrypt.hash(password, 12),
          role: 'admin'
        })
      );
    }
  }
}

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token required');
    }

    try {
      req.user = await this.jwt.verifyAsync(header.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    if (ctx.switchToHttp().getRequest().user?.role !== 'admin') {
      throw new ForbiddenException('Admin only');
    }

    return true;
  }
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('login')
  login(@Body() d: LoginDto) {
    return this.auth.login(d);
  }

  @UseGuards(JwtGuard)
  @Get('me')
  me(@Req() req) {
    return { data: req.user };
  }
}

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([User]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');

        if (!secret || secret.length < 32) {
          throw new Error('Configure a secure JWT_SECRET in .env');
        }

        return {
          secret,
          signOptions: { expiresIn: '2h' }
        };
      }
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtGuard, AdminGuard],
  exports: [AuthService, JwtGuard, AdminGuard, JwtModule]
})
export class AuthModule {}
