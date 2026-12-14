import { UserAccount, UserRole } from '../types';
import {
  saveUsersToCloud,
  getUsersFromCloud,
  deleteUserFromCloud,
  isCloudConfigured
} from './firebase';

const USERS_STORAGE_KEY = 'maxwin_users_v1';
const SESSION_STORAGE_KEY = 'maxwin_current_user_tab_v2';

// Maximum Security: Proactively purge any persistent sessions stored in localStorage
if (typeof localStorage !== 'undefined') {
  try {
    localStorage.removeItem('maxwin_current_user_v1');
    localStorage.removeItem('maxwin_current_user');
    localStorage.removeItem('maxwin_session_user');
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore in non-browser environments
  }
}

export const DEFAULT_ADMIN_USER: UserAccount = {
  id: 'user-admin-root',
  username: 'admin',
  name: 'System Administrator',
  password: 'admin123',
  role: 'admin',
  branch_id: 'all',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z'
};

class AuthService {
  private usersCache: UserAccount[] | null = null;
  private inMemorySession: UserAccount | null = null;

  private isStorageAvailable(): boolean {
    return typeof localStorage !== 'undefined';
  }

  private isSessionStorageAvailable(): boolean {
    return typeof sessionStorage !== 'undefined';
  }

  // --- Initialize / Get All Users ---
  getUsers(): UserAccount[] {
    if (this.usersCache) return this.usersCache;

    if (!this.isStorageAvailable()) {
      return [DEFAULT_ADMIN_USER];
    }

    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      if (!data) {
        this.saveUsersLocally([DEFAULT_ADMIN_USER]);
        this.usersCache = [DEFAULT_ADMIN_USER];
        return [DEFAULT_ADMIN_USER];
      }
      const parsed: UserAccount[] = JSON.parse(data);
      // Ensure at least one admin user exists
      if (!parsed.some(u => u.role === 'admin')) {
        parsed.unshift(DEFAULT_ADMIN_USER);
        this.saveUsersLocally(parsed);
      }
      this.usersCache = parsed;
      return parsed;
    } catch {
      return [DEFAULT_ADMIN_USER];
    }
  }

  private saveUsersLocally(users: UserAccount[]): void {
    this.usersCache = users;
    if (this.isStorageAvailable()) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    }
  }

  // Sync users with Cloud Firestore
  async syncUsersWithCloud(): Promise<UserAccount[]> {
    if (!isCloudConfigured()) {
      return this.getUsers();
    }

    try {
      const cloudUsers = await getUsersFromCloud();
      const localUsers = this.getUsers();

      // Check if local only has default admin user (unmodified)
      const localHasOnlyDefaultAdmin = localUsers.length === 1 &&
        localUsers[0].id === DEFAULT_ADMIN_USER.id &&
        localUsers[0].username === 'admin' &&
        localUsers[0].password === 'admin123' &&
        localUsers[0].name === 'System Administrator';

      if (cloudUsers.length > 0) {
        if (localHasOnlyDefaultAdmin || cloudUsers.some(u => u.role === 'admin' && u.is_active)) {
          // Cloud is authoritative when it contains at least one active admin
          // Preserve newer local last_login timestamps on matching accounts only
          const localById = new Map(localUsers.map(u => [u.id, u]));
          const synced = cloudUsers.map(cu => {
            const lu = localById.get(cu.id);
            if (lu?.last_login && (!cu.last_login || lu.last_login > cu.last_login)) {
              return { ...cu, last_login: lu.last_login };
            }
            return cu;
          });
          this.saveUsersLocally(synced);
          return synced;
        }

        // Fallback merge if cloud has users but no active admin
        const mergedMap = new Map<string, UserAccount>();
        cloudUsers.forEach(u => mergedMap.set(u.id, u));
        localUsers.forEach(u => {
          const existing = mergedMap.get(u.id);
          if (!existing || (u.last_login && (!existing.last_login || u.last_login > existing.last_login))) {
            mergedMap.set(u.id, u);
          }
        });

        if (!Array.from(mergedMap.values()).some(u => u.role === 'admin')) {
          mergedMap.set(DEFAULT_ADMIN_USER.id, DEFAULT_ADMIN_USER);
        }

        const merged = Array.from(mergedMap.values());
        this.saveUsersLocally(merged);
        await saveUsersToCloud(merged).catch(e => console.warn('Cloud user sync upload failed:', e));
        return merged;
      } else {
        // Cloud is empty, push local users to cloud
        await saveUsersToCloud(localUsers).catch(e => console.warn('Cloud user initial push failed:', e));
        return localUsers;
      }
    } catch (e) {
      console.warn('Could not sync users with cloud:', e);
      return this.getUsers();
    }
  }

  // --- Session Management (Maximum Security: Strictly Per-Tab / Per-Window Session) ---
  getCurrentUser(): UserAccount | null {
    // 1. Check tab-isolated sessionStorage (empty on new tab, closed tab, or new browser window)
    if (this.isSessionStorageAvailable()) {
      try {
        const session = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (!session) return null;
        const parsed = JSON.parse(session) as UserAccount;
        // Validate user still exists and is active
        const users = this.getUsers();
        const match = users.find(u => u.id === parsed.id && u.is_active);
        return match || null;
      } catch {
        return null;
      }
    }

    // 2. Fallback to in-memory session (for non-browser test runners)
    if (this.inMemorySession) {
      const users = this.getUsers();
      const match = users.find(u => u.id === this.inMemorySession?.id && u.is_active);
      return match || null;
    }

    return null;
  }

  setCurrentUser(user: UserAccount | null): void {
    // Maximum Security: Proactively ensure localStorage NEVER retains any user session
    if (this.isStorageAvailable()) {
      try {
        localStorage.removeItem('maxwin_current_user_v1');
        localStorage.removeItem('maxwin_current_user');
        localStorage.removeItem('maxwin_session_user');
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }

    if (user) {
      // Don't store plain password in session storage
      const safeUser = { ...user };
      delete safeUser.password;
      this.inMemorySession = safeUser;

      if (this.isSessionStorageAvailable()) {
        try {
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
        } catch {}
      }
    } else {
      this.inMemorySession = null;
      if (this.isSessionStorageAvailable()) {
        try {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } catch {}
      }
    }
  }

  // --- Login ---
  async login(username: string, password: string): Promise<{ success: boolean; user?: UserAccount; error?: string }> {
    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    // Try finding user locally first
    const users = this.getUsers();
    let match = users.find(
      u => u.username.toLowerCase() === cleanUsername && u.is_active
    );

    // If user not found OR password doesn't match locally, ALWAYS try refreshing from cloud!
    if (!match || match.password !== cleanPassword) {
      if (isCloudConfigured()) {
        const cloudUsers = await this.syncUsersWithCloud();
        const cloudMatch = cloudUsers.find(
          u => u.username.toLowerCase() === cleanUsername && u.is_active
        );
        if (cloudMatch && cloudMatch.password === cleanPassword) {
          cloudMatch.last_login = new Date().toISOString();
          this.updateUser(cloudMatch.id, { last_login: cloudMatch.last_login });
          this.setCurrentUser(cloudMatch);
          return { success: true, user: cloudMatch };
        }
      }
    }

    if (!match) {
      return { success: false, error: 'User not found or account is deactivated.' };
    }

    if (match.password !== cleanPassword) {
      return { success: false, error: 'Incorrect password.' };
    }

    // Update last_login
    match.last_login = new Date().toISOString();
    this.updateUser(match.id, { last_login: match.last_login });
    this.setCurrentUser(match);

    return { success: true, user: match };
  }

  // --- Logout ---
  logout(): void {
    this.setCurrentUser(null);
  }

  // --- Admin User Management ---
  async addUser(params: {
    username: string;
    name: string;
    password: string;
    role: UserRole;
    branch_id?: string;
  }): Promise<{ success: boolean; user?: UserAccount; message?: string }> {
    const cleanUsername = params.username.trim().toLowerCase();
    if (!cleanUsername || cleanUsername.length < 3) {
      return { success: false, message: 'Username must be at least 3 characters long.' };
    }
    if (!params.password || params.password.length < 4) {
      return { success: false, message: 'Password must be at least 4 characters long.' };
    }

    const users = this.getUsers();
    if (users.some(u => u.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: `Username "${cleanUsername}" is already taken.` };
    }

    const newUser: UserAccount = {
      id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      username: cleanUsername,
      name: params.name.trim() || cleanUsername,
      password: params.password,
      role: params.role,
      branch_id: params.branch_id || 'all',
      is_active: true,
      created_at: new Date().toISOString()
    };

    const updated = [...users, newUser];
    this.saveUsersLocally(updated);

    if (isCloudConfigured()) {
      await saveUsersToCloud(updated).catch(e => console.warn('Cloud user save failed:', e));
    }

    return { success: true, user: newUser, message: `User "${newUser.name}" added successfully.` };
  }

  async updateUser(id: string, updates: Partial<UserAccount>): Promise<{ success: boolean; message?: string }> {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) {
      return { success: false, message: 'User not found.' };
    }

    const targetUser = users[index];

    // If changing username, validate format and uniqueness
    if (updates.username !== undefined) {
      const cleanUsername = updates.username.trim().toLowerCase();
      if (!cleanUsername || cleanUsername.length < 3) {
        return { success: false, message: 'Username must be at least 3 characters long.' };
      }
      const duplicate = users.find(u => u.id !== id && u.username.toLowerCase() === cleanUsername);
      if (duplicate) {
        return { success: false, message: `Username "${cleanUsername}" is already taken.` };
      }
      updates.username = cleanUsername;
    }

    // If changing name, validate
    if (updates.name !== undefined) {
      const cleanName = updates.name.trim();
      if (!cleanName) {
        return { success: false, message: 'Display name cannot be empty.' };
      }
      updates.name = cleanName;
    }

    // If changing password, validate minimum length
    if (updates.password !== undefined) {
      const cleanPass = updates.password.trim();
      if (!cleanPass || cleanPass.length < 4) {
        return { success: false, message: 'Password must be at least 4 characters long.' };
      }
      updates.password = cleanPass;
    }

    // Prevent deactivating or demoting the only active admin account
    const activeAdmins = users.filter(u => u.role === 'admin' && u.is_active);
    const isOnlyActiveAdmin = targetUser.role === 'admin' && targetUser.is_active && activeAdmins.length <= 1;

    if (isOnlyActiveAdmin) {
      if (updates.role && updates.role !== 'admin') {
        return { success: false, message: 'Cannot demote the default administrator account.' };
      }
      if (updates.is_active === false) {
        return { success: false, message: 'Cannot deactivate the default administrator account.' };
      }
    }

    users[index] = { ...users[index], ...updates };
    this.saveUsersLocally(users);

    if (isCloudConfigured()) {
      await saveUsersToCloud(users).catch(e => console.warn('Cloud user update failed:', e));
    }

    // If current session is this user, update session immediately
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.setCurrentUser(users[index]);
    }

    return { success: true, message: 'User updated successfully.' };
  }

  async deleteUser(id: string): Promise<{ success: boolean; message?: string }> {
    const users = this.getUsers();
    const user = users.find(u => u.id === id);
    if (!user) {
      return { success: false, message: 'User not found.' };
    }

    const remainingActiveAdmins = users.filter(
      u => u.id !== id && u.role === 'admin' && u.is_active
    );
    if (user.role === 'admin' && remainingActiveAdmins.length === 0) {
      return {
        success: false,
        message: 'Cannot delete the last remaining active administrator account. Create another active administrator first.'
      };
    }

    const updated = users.filter(u => u.id !== id);
    this.saveUsersLocally(updated);

    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.logout();
    }

    if (isCloudConfigured()) {
      await deleteUserFromCloud(id).catch(e => console.warn('Cloud user delete failed:', e));
      await saveUsersToCloud(updated).catch(e => console.warn('Cloud users registry update failed:', e));
    }

    return { success: true, message: `User "${user.name}" removed successfully.` };
  }

  // --- Password Verification Helpers ---
  verifyPassword(password: string, username?: string): boolean {
    const cleanPassword = password.trim();
    if (!cleanPassword) return false;

    if (username) {
      const user = this.getUsers().find(
        u => u.username.toLowerCase() === username.trim().toLowerCase() && u.is_active
      );
      return !!user && user.password === cleanPassword;
    }

    // Check against currently logged in user
    const current = this.getCurrentUser();
    if (current) {
      const fullUser = this.getUsers().find(u => u.id === current.id && u.is_active);
      if (fullUser && fullUser.password === cleanPassword) return true;
    }

    // Also accept any active admin password as universal fallback
    const adminUser = this.getUsers().find(u => u.role === 'admin' && u.is_active);
    if (adminUser && adminUser.password === cleanPassword) return true;

    return false;
  }

  verifyAdminPassword(password: string): boolean {
    const cleanPassword = password.trim();
    if (!cleanPassword) return false;
    const admins = this.getUsers().filter(u => u.role === 'admin' && u.is_active);
    return admins.some(a => a.password === cleanPassword);
  }

  resetToDefaultAdmin(): void {
    this.saveUsersLocally([DEFAULT_ADMIN_USER]);
    this.setCurrentUser(DEFAULT_ADMIN_USER);
  }
}

export const authService = new AuthService();
