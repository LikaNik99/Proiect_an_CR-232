import { apiFetch } from '../../api/http';

export interface UserProgression {
  id: string;
  user_id: string;
  level: number;
  experience: number;
  max_experience: number;
  coins: number;
  last_xp_gain: string;
  created_at: string;
  updated_at: string;
}

export interface UserCoupon {
  id: string;
  user_id: string;
  coupon_id: string;
  coupon_name: string;
  discount_percent: number;
  cost: number;
  rarity: string;
  is_used: boolean;
  purchased_at: string;
  used_at?: string;
}

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  product_name: string;
  product_price: number;
  quantity: number;
  added_at: string;
  updated_at: string;
}

export class ProgressionService {
  // Получить прогрессию пользователя
  static async getUserProgression(userId: string): Promise<UserProgression | null> {
    try {
      const data = await apiFetch('/api/progression', { method: 'GET' });
      return (data && data.progression) || null;
    } catch (error) {
      console.error('Error in getUserProgression:', error);
      return null;
    }
  }

  // Создать начальную прогрессию для нового пользователя
  static async initializeUserProgression(userId: string): Promise<UserProgression | null> {
    try {
      const data = await apiFetch('/api/progression/init', { method: 'POST' });
      return (data && data.progression) || null;
    } catch (error) {
      console.error('Error in initializeUserProgression:', error);
      return null;
    }
  }

  // Обновить опыт пользователя
  static async updateUserExperience(userId: string, experienceGain: number): Promise<UserProgression | null> {
    try {
      const data = await apiFetch('/api/progression/experience', {
        method: 'POST',
        body: JSON.stringify({ amount: experienceGain }),
      });
      return (data && data.progression) || null;
    } catch (error) {
      console.error('Error in updateUserExperience:', error);
      return null;
    }
  }

  // Обновить монеты пользователя
  static async updateUserCoins(userId: string, coinChange: number): Promise<UserProgression | null> {
    try {
      const data = await apiFetch('/api/progression/coins', {
        method: 'POST',
        body: JSON.stringify({ amount: coinChange }),
      });
      return (data && data.progression) || null;
    } catch (error) {
      console.error('Error in updateUserCoins:', error);
      return null;
    }
  }

  // Повысить уровень пользователя (используя функцию базы данных)
  static async levelUpUser(userId: string): Promise<any> {
    try {
      const data = await apiFetch('/api/progression/level-up', { method: 'POST' });
      return (data && data.result) || null;
    } catch (error) {
      console.error('Error in levelUpUser:', error);
      return null;
    }
  }

  // Получить купоны пользователя
  static async getUserCoupons(userId: string, onlyUnused: boolean = false): Promise<UserCoupon[]> {
    try {
      const data = await apiFetch(`/api/coupons?onlyUnused=${onlyUnused ? 'true' : 'false'}`, {
        method: 'GET',
      });
      return (data && data.coupons) || [];
    } catch (error) {
      console.error('Error in getUserCoupons:', error);
      return [];
    }
  }

  // Купить купон
  static async purchaseCoupon(
    userId: string,
    couponId: string,
    couponName: string,
    discountPercent: number,
    cost: number,
    rarity: string
  ): Promise<boolean> {
    try {
      const data = await apiFetch('/api/coupons/purchase', {
        method: 'POST',
        body: JSON.stringify({
          couponId,
          couponName,
          discountPercent,
          cost,
          rarity,
        }),
      });

      return !!(data && data.success);
    } catch (error) {
      console.error('Error in purchaseCoupon:', error);
      return false;
    }
  }

  // Использовать купон
  static async useCoupon(userId: string, couponId: string): Promise<boolean> {
    try {
      const data = await apiFetch('/api/coupons/use', {
        method: 'POST',
        body: JSON.stringify({ couponRowId: couponId }),
      });

      return !!(data && data.success);
    } catch (error) {
      console.error('Error in useCoupon:', error);
      return false;
    }
  }
}
