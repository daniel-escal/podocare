import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthResponse } from '@podocare/contracts';
import type { CookieOptions, Request, Response } from 'express';
import { AnyRole, CurrentActor, Public, Roles, type Actor } from '../common/access';
import { config, REFRESH_TOKEN_DAYS } from '../config';
import { PatientsService } from '../patients/patients.service';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  ForgotPasswordDto,
  LoginDto,
  LogoutDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';
import { AuthService, type IssuedSession } from './auth.service';

const COOKIE = 'podocare_refresh';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.cookieSecure,
  path: '/api/v1/auth',
};
const Strict = () => Throttle({ default: { limit: 10, ttl: 60_000 } });

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly patients: PatientsService,
  ) {}

  @Public()
  @Strict()
  @Post('register')
  @ApiOperation({ summary: 'Alta de paciente' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.deliver(await this.auth.register(dto), res, isMobile(req));
  }

  @Public()
  @Strict()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicio de sesión de cualquier rol' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.deliver(await this.auth.login(dto), res, isMobile(req));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renueva la sesión y rota el token' })
  async refresh(
    @Body() dto: RefreshDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // El token vuelve por donde vino. Si llegó en la cookie nunca se devuelve en el cuerpo,
    // aunque la petición diga ser móvil: un script inyectado podría leerlo.
    const inBody = dto.refreshToken !== undefined;
    try {
      return this.deliver(await this.auth.refresh(dto.refreshToken ?? cookieOf(req)), res, inBody);
    } catch (e) {
      if (!inBody) res.clearCookie(COOKIE, cookieOptions);
      throw e;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Body() dto: LogoutDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(dto.refreshToken ?? cookieOf(req), dto.pushToken);
    res.clearCookie(COOKIE, cookieOptions);
  }

  @Public()
  @Strict()
  @Post('forgot-password')
  @HttpCode(204)
  async forgot(@Body() dto: ForgotPasswordDto) {
    await this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Strict()
  @Post('reset-password')
  @HttpCode(204)
  async reset(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto.token, dto.password);
  }

  @ApiBearerAuth()
  @AnyRole()
  @Get('me')
  me(@CurrentActor() actor: Actor) {
    return this.auth.sessionUser(actor.userId);
  }

  @ApiBearerAuth()
  @AnyRole()
  @Strict()
  @Post('change-password')
  @HttpCode(200)
  async change(
    @CurrentActor() actor: Actor,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.deliver(
      await this.auth.changePassword(actor, dto.currentPassword, dto.newPassword),
      res,
      isMobile(req),
    );
  }

  @ApiBearerAuth()
  @Roles('PATIENT')
  @Strict()
  @Post('delete-account')
  @HttpCode(204)
  @ApiOperation({ summary: 'Borra la cuenta y anonimiza la ficha del paciente' })
  async remove(
    @CurrentActor() actor: Actor,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.assertPassword(actor.userId, dto.password);
    await this.patients.anonymize(actor);
    res.clearCookie(COOKIE, cookieOptions);
  }

  private deliver(
    { refreshToken, ...session }: IssuedSession,
    res: Response,
    inBody: boolean,
  ): AuthResponse {
    if (inBody) return { ...session, refreshToken };
    res.cookie(COOKIE, refreshToken, { ...cookieOptions, maxAge: REFRESH_TOKEN_DAYS * 86_400_000 });
    return session;
  }
}

const isMobile = (req: Request) => req.headers['x-client-platform'] === 'mobile';
const cookieOf = (req: Request) => (req.cookies as Record<string, string | undefined>)[COOKIE];
