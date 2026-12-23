import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { loginDto } from './dtos/login.dto';
import { createAdminDto } from './dtos/create-admin.dto';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { ResetPasswordDto } from './dtos/reset-password.dto';
import { RefreshTokenDto } from './dtos/refresh-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { Response } from 'express';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('setup')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({ summary: 'Initial system setup' })
  @ApiResponse({
    status: 201,
    description: 'First admin created successfully.',
  })
  async setup(
    @Body() createAdminDto: createAdminDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.setup(createAdminDto);
    this.setRefreshTokenCookie(res, result.refresh_token);
    return result;
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({ summary: 'User login' })
  @ApiResponse({ status: 200, description: 'Login successful, returns JWT.' })
  async login(
    @Body() loginDto: loginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(loginDto);
    this.setRefreshTokenCookie(res, result.refresh_token);
    return result;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the signed-in user account details' })
  @ApiResponse({ status: 200, description: 'Safe account details.' })
  @ApiResponse({ status: 401, description: 'Missing or invalid access token.' })
  async me(@Req() req) {
    return this.authService.getCurrentUser(req.user.id);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'New access token issued.' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return await this.authService.refreshToken(dto.refresh_token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout and invalidate current session' })
  @ApiResponse({ status: 200, description: 'Logged out successfully.' })
  async logout(@Req() req, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout();
    this.clearRefreshTokenCookie(res);
    return { message: 'Logged out successfully' };
  }

  @Post('forgot-password')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({
    summary: 'Request a password reset token',
    description: "Generates a reset token and sends it to the user's email.",
  })
  @ApiResponse({ status: 200, description: 'Reset token generated.' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return await this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({
    summary: 'Reset password using a token',
    description: 'Update password using the token received via email.',
  })
  @ApiResponse({ status: 200, description: 'Password reset successful.' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return await this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Get('status')
  @ApiOperation({ summary: 'Check if initial admin setup is required' })
  @ApiResponse({ status: 200, description: 'Setup status retrieved.' })
  async status() {
    return await this.authService.status();
  }

  private setRefreshTokenCookie(res: Response, refreshToken: string) {
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }

  private clearRefreshTokenCookie(res: Response) {
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });
  }
}
