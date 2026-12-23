import { SettingsAccessGuard } from './settings-access.guard';

describe('SettingsAccessGuard', () => {
  const guard = new SettingsAccessGuard();

  const contextFor = (role?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { role } : undefined }),
      }),
    }) as never;

  it('allows the existing Admin role as the temporary settings owner adapter', () => {
    expect(guard.canActivate(contextFor('Admin'))).toBe(true);
  });

  it('denies users without the current settings-admin role', () => {
    expect(guard.canActivate(contextFor('Attendant'))).toBe(false);
    expect(guard.canActivate(contextFor())).toBe(false);
  });
});
