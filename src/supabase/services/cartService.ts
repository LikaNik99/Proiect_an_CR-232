import { CartItem } from '../../types/common';
import { apiFetch } from '../../api/http';

export class SupabaseCartService {
  // Получить корзину пользователя
  static async getUserCart(userId: string): Promise<CartItem[]> {
    try {
      const data = await apiFetch('/api/cart', { method: 'GET' });
      const items = (data && data.items) || [];

      const cartItems: CartItem[] = items.map((item: any) => ({
        productId: item.product_id,
        name: '',
        price: 0,
        quantity: item.quantity,
        totalPrice: 0,
        weight: 0,
        totalWeight: 0,
      }));

      return cartItems;
    } catch (error) {
      console.error('Error getting user cart:', error);
      return [];
    }
  }

  // Добавить товар в корзину
  static async addToCart(userId: string, item: CartItem): Promise<void> {
    try {
      await apiFetch('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: item.productId, quantity: item.quantity }),
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  // Удалить товар из корзины
  static async removeFromCart(userId: string, productId: string): Promise<void> {
    try {
      await apiFetch(`/api/cart/${productId}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  // Обновить количество товара в корзине
  static async updateCartItemQuantity(userId: string, productId: string, quantity: number): Promise<void> {
    try {
      await apiFetch(`/api/cart/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
    } catch (error) {
      console.error('Error updating cart item quantity:', error);
      throw error;
    }
  }

  // Очистить корзину
  static async clearCart(userId: string): Promise<void> {
    try {
      await apiFetch('/api/cart', { method: 'DELETE' });
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }

  // Получить избранное пользователя
  static async getUserWishlist(userId: string): Promise<string[]> {
    try {
      const data = await apiFetch('/api/wishlist', { method: 'GET' });
      return (data && data.items) || [];
    } catch (error) {
      console.error('Error getting user wishlist:', error);
      return [];
    }
  }

  // Переключить товар в избранном
  static async toggleWishlistItem(userId: string, productId: string): Promise<boolean> {
    try {
      const data = await apiFetch('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      return !!(data && data.isAdded);
    } catch (error) {
      console.error('Error toggling wishlist item:', error);
      throw error;
    }
  }

  // Обновить корзину пользователя (полная замена)
  static async updateUserCart(userId: string, cartItems: CartItem[]): Promise<void> {
    try {
      await this.clearCart(userId);
      for (const item of cartItems) {
        await this.addToCart(userId, item);
      }
    } catch (error) {
      console.error('Error updating user cart:', error);
      throw error;
    }
  }

  // Обновить избранное пользователя (полная замена)
  static async updateUserWishlist(userId: string, productIds: string[]): Promise<void> {
    try {
      const current = await this.getUserWishlist(userId);
      const set = new Set(current);

      for (const pid of current) {
        if (!productIds.includes(pid)) {
          await this.toggleWishlistItem(userId, pid);
        }
      }

      for (const pid of productIds) {
        if (!set.has(pid)) {
          await this.toggleWishlistItem(userId, pid);
        }
      }
    } catch (error) {
      console.error('Error updating user wishlist:', error);
      throw error;
    }
  }
}
