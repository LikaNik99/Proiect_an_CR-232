import { User, LoginCredentials, RegisterCredentials } from '../../types/common';
import { apiFetch, setAccessToken } from '../../api/http';

export class SupabaseAuthService {
  // Получить текущего пользователя
  static async getCurrentUser(): Promise<User | null> {
    try {
      const data = await apiFetch('/api/me', { method: 'GET' });
      return (data && data.user) || null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Регистрация нового пользователя
  static async registerUser(credentials: RegisterCredentials): Promise<User> {
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      if (data && data.access_token) {
        setAccessToken(data.access_token);
      }

      return data.user as User;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  // Вход пользователя
  static async loginUser(credentials: LoginCredentials): Promise<User> {
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      setAccessToken(data.access_token);
      return data.user as User;
    } catch (error) {
      console.error('Error logging in user:', error);
      throw error;
    }
  }

  // Выход пользователя
  static async logoutUser(): Promise<void> {
    try {
      setAccessToken(null);
    } catch (error) {
      console.error('Error logging out user:', error);
      throw error;
    }
  }

  // Подписаться на изменения аутентификации
  static onAuthStateChange(callback: (user: User | null) => void) {
    const subscription = {
      unsubscribe: () => {
        // no-op
      },
    };

    Promise.resolve()
      .then(async () => {
        const user = await this.getCurrentUser();
        callback(user);
      })
      .catch(() => callback(null));

    return { data: { subscription } } as any;
  }
}