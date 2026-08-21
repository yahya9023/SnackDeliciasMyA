import type { Category, Order, OrderItem, Payment, Product } from "./types";

export type ProductFilters = {
  categoryId?: string;
  availableOnly?: boolean;
  featuredOnly?: boolean;
};

export interface ProductRepository {
  list(filters?: ProductFilters): Promise<Product[]>;
  getById(id: string): Promise<Product | null>;
  create(product: Product): Promise<Product>;
  update(id: string, changes: Partial<Product>): Promise<Product>;
  delete(id: string): Promise<void>;
}

export interface CategoryRepository {
  listActive(): Promise<Category[]>;
  getById(id: string): Promise<Category | null>;
  create(category: Category): Promise<Category>;
  update(id: string, changes: Partial<Category>): Promise<Category>;
  delete(id: string): Promise<void>;
}

export type OrderFilters = {
  status?: Order["status"];
  createdFrom?: string;
  createdTo?: string;
};

export interface OrderRepository {
  list(filters?: OrderFilters): Promise<Order[]>;
  getById(id: string): Promise<Order | null>;
  getItems(orderId: string): Promise<OrderItem[]>;
  create(order: Order, items: OrderItem[]): Promise<Order>;
  updateStatus(id: string, status: Order["status"]): Promise<Order>;
}

export interface PaymentRepository {
  getByOrderId(orderId: string): Promise<Payment | null>;
  create(payment: Payment): Promise<Payment>;
  updateStatus(id: string, status: Payment["status"]): Promise<Payment>;
}
