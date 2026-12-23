import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';

export class RegisterDto extends createZodDto(c.registerSchema) {}
export class LoginDto extends createZodDto(c.loginSchema) {}
export class RefreshDto extends createZodDto(c.refreshSchema) {}
export class LogoutDto extends createZodDto(c.logoutSchema) {}
export class ForgotPasswordDto extends createZodDto(c.forgotPasswordSchema) {}
export class ResetPasswordDto extends createZodDto(c.resetPasswordSchema) {}
export class ChangePasswordDto extends createZodDto(c.changePasswordSchema) {}
export class DeleteAccountDto extends createZodDto(c.deleteAccountSchema) {}
