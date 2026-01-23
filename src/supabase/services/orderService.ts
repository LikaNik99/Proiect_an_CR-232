import { apiFetch } from '../../api/http';

export interface Order {
  id: string;
  user_id: string;
  order_number: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  total_amount: number;
  currency: string;
  shipping_address?: string;
  shipping_method?: string;
  payment_method?: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image?: string;
  quantity: number;
  price: number;
  total: number;
  created_at: string;
}

export interface CreateOrderData {
  items: {
    product_id: string;
    product_name: string;
    product_image?: string;
    quantity: number;
    price: number;
  }[];
  shipping_address?: string;
  shipping_method?: string;
  payment_method?: string;
  notes?: string;
}

export class SupabaseOrderService {
  // Создать новый заказ
  static async createOrder(userId: string, orderData: CreateOrderData): Promise<Order> {
    try {
      const data = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });

      return data.order as Order;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  // Получить заказы пользователя
  static async getUserOrders(userId: string): Promise<Order[]> {
    try {
      const data = await apiFetch('/api/orders', { method: 'GET' });
      return (data && data.orders) || [];
    } catch (error) {
      console.error('Error fetching user orders:', error);
      throw error;
    }
  }

  // Получить заказ с товарами
  static async getOrderWithItems(orderId: string): Promise<{order: Order, items: OrderItem[]}> {
    throw new Error('Not implemented');
  }

  // Обновить статус заказа
  static async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    throw new Error('Not implemented');
  }

  // Обновить статус оплаты
  static async updatePaymentStatus(orderId: string, paymentStatus: Order['payment_status']): Promise<void> {
    throw new Error('Not implemented');
  }

  // Получить статистику заказов пользователя
  static async getUserOrderStats(userId: string): Promise<any> {
    throw new Error('Not implemented');
  }

  // Отменить заказ
  static async cancelOrder(orderId: string): Promise<void> {
    try {
      await this.updateOrderStatus(orderId, 'cancelled');
    } catch (error) {
      console.error('Error cancelling order:', error);
      throw error;
    }
  }

  // Создать заказ из корзины
  static async createOrderFromCart(userId: string, cartItems: any[], orderData: Omit<CreateOrderData, 'items'>): Promise<Order> {
    throw new Error('Not implemented');
  }
}
