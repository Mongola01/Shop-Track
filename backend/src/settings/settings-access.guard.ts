import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class SettingsAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<{ user?: { role?: string } }>();
    return request.user?.role === 'Admin';
  }
}
