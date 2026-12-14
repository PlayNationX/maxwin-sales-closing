import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('./firebase', () => ({
  saveUsersToCloud: vi.fn().mockResolvedValue(undefined),
  getUsersFromCloud: vi.fn().mockResolvedValue([]),
  deleteUserFromCloud: vi.fn().mockResolvedValue(undefined),
  isCloudConfigured: vi.fn().mockReturnValue(false)
}));

import { authService, DEFAULT_ADMIN_USER } from './authService';

// In-memory mock localStorage for test environment
class MockLocalStorage {
  private store: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.store[key] || null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  clear(): void {
    this.store = {};
  }
}

const mockStorage = new MockLocalStorage();
const mockSessionStorage = new MockLocalStorage();

Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true
});

Object.defineProperty(globalThis, 'sessionStorage', {
  value: mockSessionStorage,
  writable: true,
  configurable: true
});

describe('AuthService & Role-Based Access Control', () => {
  beforeEach(() => {
    mockStorage.clear();
    mockSessionStorage.clear();
    authService.resetToDefaultAdmin();
    authService.logout();
  });

  it('initializes with default admin user', () => {
    const users = authService.getUsers();
    expect(users.length).toBeGreaterThanOrEqual(1);
    const admin = users.find(u => u.username === 'admin');
    expect(admin).toBeDefined();
    expect(admin?.role).toBe('admin');
    expect(admin?.password).toBe('admin123');
  });

  it('authenticates admin successfully with correct credentials', async () => {
    const res = await authService.login('admin', 'admin123');
    expect(res.success).toBe(true);
    expect(res.user?.username).toBe('admin');
    expect(res.user?.role).toBe('admin');

    const currentUser = authService.getCurrentUser();
    expect(currentUser?.username).toBe('admin');
  });

  it('rejects invalid password', async () => {
    const res = await authService.login('admin', 'wrong_pass');
    expect(res.success).toBe(false);
    expect(res.error).toBe('Incorrect password.');
  });

  it('allows admin to add new cashier account and logs in with it', async () => {
    const addRes = await authService.addUser({
      username: 'sabith',
      name: 'Sabith - Cashier',
      password: 'pass_sabith_123',
      role: 'cashier',
      branch_id: 'branch-a-m7'
    });

    expect(addRes.success).toBe(true);
    expect(addRes.user?.username).toBe('sabith');
    expect(addRes.user?.role).toBe('cashier');

    // Attempt login with new cashier account
    const loginRes = await authService.login('sabith', 'pass_sabith_123');
    expect(loginRes.success).toBe(true);
    expect(loginRes.user?.name).toBe('Sabith - Cashier');
    expect(loginRes.user?.role).toBe('cashier');
  });

  it('prevents deleting the sole admin account, but allows deleting default admin once another active admin exists', async () => {
    const users = authService.getUsers();
    const admin = users.find(u => u.username === 'admin');
    expect(admin).toBeDefined();

    // Sole active admin cannot be deleted
    const soleDeleteRes = await authService.deleteUser(admin!.id);
    expect(soleDeleteRes.success).toBe(false);
    expect(soleDeleteRes.message).toContain('last remaining active administrator');

    // Add a second active administrator
    const secondAdminRes = await authService.addUser({
      username: 'sabith_boss',
      name: 'Sabith Boss',
      password: 'boss_password_123',
      role: 'admin',
      branch_id: 'all'
    });
    expect(secondAdminRes.success).toBe(true);

    // Now the default admin account CAN be removed cleanly
    const deleteDefaultRes = await authService.deleteUser(admin!.id);
    expect(deleteDefaultRes.success).toBe(true);
    const afterUsers = authService.getUsers();
    expect(afterUsers.some(u => u.id === admin!.id)).toBe(false);
    expect(afterUsers.some(u => u.username === 'sabith_boss')).toBe(true);
  });

  it('allows complete admin profile management: changing username, name, and password', async () => {
    const users = authService.getUsers();
    const admin = users.find(u => u.role === 'admin');
    expect(admin).toBeDefined();

    // 1. Update admin credentials
    const updateRes = await authService.updateUser(admin!.id, {
      name: 'Sabith (Managing Director)',
      username: 'sabith_admin',
      password: 'new_secret_password_2026'
    });

    expect(updateRes.success).toBe(true);

    // 2. Old credentials should fail
    const oldLogin = await authService.login('admin', 'admin123');
    expect(oldLogin.success).toBe(false);

    // 3. New credentials should succeed
    const newLogin = await authService.login('sabith_admin', 'new_secret_password_2026');
    expect(newLogin.success).toBe(true);
    expect(newLogin.user?.name).toBe('Sabith (Managing Director)');
    expect(newLogin.user?.username).toBe('sabith_admin');
    expect(newLogin.user?.role).toBe('admin');

    // 4. Reset cache and fetch again to simulate reload: MUST NOT revert or duplicate default admin
    (authService as any).usersCache = null;
    const reloadedUsers = authService.getUsers();
    const updatedAdmin = reloadedUsers.find(u => u.username === 'sabith_admin');
    expect(updatedAdmin).toBeDefined();
    expect(updatedAdmin?.username).toBe('sabith_admin');
    expect(updatedAdmin?.name).toBe('Sabith (Managing Director)');
    expect(updatedAdmin?.password).toBe('new_secret_password_2026');
    expect(updatedAdmin?.role).toBe('admin');
    // Ensure default 'admin' username was NOT resurrected alongside the updated admin
    expect(reloadedUsers.some(u => u.username === 'admin')).toBe(false);
  });

  it('guarantees maximum security: session is stored in sessionStorage and NEVER in localStorage', async () => {
    const res = await authService.login('admin', 'admin123');
    expect(res.success).toBe(true);

    // Session MUST be in sessionStorage
    const sessionInTab = mockSessionStorage.getItem('maxwin_current_user_tab_v2');
    expect(sessionInTab).not.toBeNull();
    expect(JSON.parse(sessionInTab!).username).toBe('admin');

    // Session MUST NEVER be in localStorage (so other tabs or closed tabs cannot access it)
    expect(mockStorage.getItem('maxwin_current_user_v1')).toBeNull();
    expect(mockStorage.getItem('maxwin_current_user_tab_v2')).toBeNull();
    expect(mockStorage.getItem('maxwin_current_user')).toBeNull();

    // Simulating opening a new tab or closing tab: empty sessionStorage
    mockSessionStorage.clear();
    const newUserInNewTab = authService.getCurrentUser();
    expect(newUserInNewTab).toBeNull(); // Must ask for login in any new tab or browser reopen!
  });
});
