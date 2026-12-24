import {
  Body, Controller, Get, HttpCode, HttpException, Inject, Injectable, Post, Req, Res, UnauthorizedException, UseGuards, ValidationPipe,
  type CanActivate, type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IsString, MaxLength } from 'class-validator';
import type { Request, Response } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { CONFIG, type Config } from './config.js';
import { Db } from './db.js';

const COOKIE = 'kriston_session';
const DAYS = 14;
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

class LoginDto {
  @IsString() @MaxLength(200) email: string;
  @IsString() @MaxLength(200) password: string;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(JwtService) private readonly jwt: JwtService, @Inject(CONFIG) private readonly config: Config) {}

  async canActivate(ctx: ExecutionContext) {
    const header = ctx.switchToHttp().getRequest<Request>().headers.cookie ?? '';
    const token = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    if (!token) throw new UnauthorizedException('Please log in.');
    try {
      await this.jwt.verifyAsync(token, { secret: this.config.signingKey, algorithms: ['HS256'] });
      return true;
    } catch {
      throw new UnauthorizedException('Please log in again.');
    }
  }
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Db) private readonly db: Db,
  ) {}

  private get cookie() {
    return { httpOnly: true, sameSite: 'strict' as const, secure: this.config.production, path: '/' };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body(new ValidationPipe({ expectedType: LoginDto, whitelist: true })) body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
    await this.db.rows(`delete from login_fails where at < now() - interval '15 minutes'`);
    const [{ n }] = await this.db.rows<{ n: number }>('select count(*)::int as n from login_fails where ip = $1', [ip]);
    if (n >= 10) throw new HttpException('Too many tries. Wait 15 minutes, then try again.', 429);

    const okEmail = same(body.email.trim().toLowerCase(), this.config.email);
    const okPassword = same(body.password, this.config.password);
    if (!okEmail || !okPassword) {
      await this.db.rows('insert into login_fails (ip) values ($1)', [ip]);
      throw new UnauthorizedException('That email or password is not right.');
    }
    await this.db.rows('delete from login_fails where ip = $1', [ip]);
    const token = await this.jwt.signAsync({ sub: 'admin' }, { secret: this.config.signingKey, expiresIn: `${DAYS}d`, algorithm: 'HS256' });
    res.cookie(COOKIE, token, { ...this.cookie, maxAge: DAYS * 86_400_000 });
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, this.cookie);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(SessionGuard)
  me() {
    return { ok: true };
  }
}
