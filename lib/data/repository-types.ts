import type {
  AppLog,
  CartItemInput,
  Category,
  CategoryTreeNode,
  CreateOrderInput,
  Order,
  OrderStatus,
  OrderWithItems,
  PageView,
  PaymentEvent,
  ProductFilters,
  ProductWithImages,
  UserRole,
} from "@/lib/types";

export interface CreateProductInput {
  name_ka: string;
  slug: string;
  description_ka: string;
  price_gel: number;
  category_id: string;
  subcategory_id: string | null;
  featured: boolean;
  stock: number;
  image_url?: string;
}

export interface UpdateProductInput {
  name_ka?: string;
  slug?: string;
  description_ka?: string;
  price_gel?: number;
  category_id?: string;
  subcategory_id?: string | null;
  featured?: boolean;
  stock?: number;
  image_url?: string;
}

export interface CreateCategoryInput {
  name_ka: string;
  slug: string;
  parent_id: string | null;
}

export interface UpdateCategoryInput {
  name_ka?: string;
  slug?: string;
  parent_id?: string | null;
}

export interface TrendingProduct {
  productId: string;
  slug: string;
  name_ka: string;
  views: number;
}

export interface DailyPageView {
  day: string;
  views: number;
}

export interface Counters {
  products: number;
  categories: number;
  paidOrders: number;
  totalRevenueGel: number;
}

export interface Repository {
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | null>;
  getCategoryTree(): Promise<CategoryTreeNode[]>;
  createCategory(input: CreateCategoryInput): Promise<Category>;
  updateCategory(id: string, input: UpdateCategoryInput): Promise<Category | null>;
  deleteCategory(id: string): Promise<void>;

  listProducts(filters?: ProductFilters): Promise<ProductWithImages[]>;
  getProductBySlug(slug: string): Promise<ProductWithImages | null>;
  getProductById(id: string): Promise<ProductWithImages | null>;
  listProductSlugs(): Promise<Array<{ slug: string }>>;

  createProduct(input: CreateProductInput): Promise<ProductWithImages>;
  updateProduct(id: string, input: UpdateProductInput): Promise<ProductWithImages | null>;
  deleteProduct(id: string): Promise<void>;

  createOrder(input: CreateOrderInput): Promise<Order>;
  addOrderItems(orderId: string, items: Array<{ productId: string; qty: number; unitPrice: number }>): Promise<void>;
  updateOrderPaymentIntent(orderId: string, paymentIntentId: string): Promise<void>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  getOrderById(orderId: string): Promise<OrderWithItems | null>;
  getOrderByPaymentIntent(paymentIntentId: string): Promise<OrderWithItems | null>;
  listOrdersByUser(userId: string): Promise<OrderWithItems[]>;
  listRecentOrders(limit?: number): Promise<OrderWithItems[]>;

  insertPaymentEvent(event: Omit<PaymentEvent, "id" | "created_at">): Promise<{ inserted: boolean; record?: PaymentEvent }>;
  listRecentPaymentEvents(limit?: number): Promise<PaymentEvent[]>;

  trackPageView(view: Omit<PageView, "id" | "ts">): Promise<void>;
  listDailyPageViews(days: number): Promise<DailyPageView[]>;
  listTrendingProducts(limit: number): Promise<TrendingProduct[]>;
  getCounters(): Promise<Counters>;

  log(level: AppLog["level"], message: string, context?: Record<string, unknown>): Promise<void>;
  listRecentErrors(limit?: number): Promise<AppLog[]>;

  listProductsByIds(items: CartItemInput[]): Promise<ProductWithImages[]>;
  getUserRole(userId: string, email?: string | null): Promise<UserRole>;
}
