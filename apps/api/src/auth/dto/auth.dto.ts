import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const TrimString = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class RegisterDto {
  @TrimString()
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters.' })
  @MaxLength(120, { message: 'Full name cannot exceed 120 characters.' })
  fullName!: string;

  @TrimString()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  @MaxLength(128, { message: 'Password cannot exceed 128 characters.' })
  password!: string;

  @IsIn(['business', 'freelancer', 'BUSINESS', 'FREELANCER'], {
    message: 'Public registration is available only for Business and Freelancer accounts.',
  })
  role!: 'business' | 'freelancer' | 'BUSINESS' | 'FREELANCER';
}

export class LoginDto {
  @TrimString()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(1, { message: 'Password is required.' })
  @MaxLength(128)
  password!: string;
}

export class ForgotPasswordDto {
  @TrimString()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(255)
  email!: string;
}

export class ResetPasswordDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(256)
  token?: string;

  @IsOptional()
  @TrimString()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(255)
  email?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(32)
  code?: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters long.' })
  @MaxLength(128, { message: 'New password cannot exceed 128 characters.' })
  newPassword!: string;
}

export class AcceptInviteDto {
  @IsString()
  @MinLength(8, { message: 'A valid invitation token is required.' })
  @MaxLength(256)
  token!: string;

  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters.' })
  @MaxLength(120)
  fullName!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  @MaxLength(128)
  password!: string;
}

export class UpdateAccountDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters.' })
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters long.' })
  @MaxLength(128)
  newPassword?: string;
}

export class NotificationPrefsDto {
  @IsOptional()
  emailRecs?: boolean;

  @IsOptional()
  emailHiring?: boolean;

  @IsOptional()
  emailMilestones?: boolean;

  @IsOptional()
  emailMarketing?: boolean;
}

export class CloseAccountDto {
  @TrimString()
  @IsString()
  confirmation!: string;
}

export class UnusedPlaceholderKeepTypes {
  @IsOptional()
  @ArrayMaxSize(1)
  _keep?: string[];
}
