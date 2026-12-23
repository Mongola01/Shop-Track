import { IsString, IsInt, Min, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class EnvironmentVariables {
  @IsString()
  DATABASE_URL: string;

  @Transform(({ value }) => (value ? parseInt(value, 10) : 3000))
  @IsInt()
  @Min(1)
  PORT: number;

  @IsString()
  JWT_SECRET: string;

  @IsString()
  @IsOptional()
  JWT_ACCESS_TOKEN_TTL: string;

  @IsString()
  @IsOptional()
  RESEND_API_KEY: string;

  @IsString()
  @IsOptional()
  EMAIL_FROM: string;

  @IsString()
  @IsOptional()
  REDIS_URL: string;

  @IsString()
  @IsOptional()
  ENABLE_EMAIL: string;
}

export const validate = (config: Record<string, unknown>) => {
  const errors: string[] = [];

  if (!config.DATABASE_URL) {
    errors.push('DATABASE_URL is required');
  }
  if (!config.JWT_SECRET || config.JWT_SECRET === 'change-me-in-production') {
    errors.push('JWT_SECRET must be set to a non-default value in production');
  }
  if (!config.RESEND_API_KEY && process.env.ENABLE_EMAIL !== 'false') {
    if (process.env.NODE_ENV === 'production') {
      errors.push(
        'RESEND_API_KEY is required for email delivery in production',
      );
    } else {
      console.warn(
        '⚠️ RESEND_API_KEY is empty. Outbound emails will be logged locally.',
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n  - ${errors.join('\n  - ')}`,
    );
  }

  return config;
};
