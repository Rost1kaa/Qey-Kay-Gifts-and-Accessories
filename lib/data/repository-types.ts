import type {
  AppLog,
  CartItemInput,
  Category,
  CategoryTreeNode,
  CreateOrderInput,
  FulfillmentStatus,
  Order,
  OrderStatus,
  OrderWithItems,
  PageView,
  PaymentEvent,
  Profile,
  ProductFilters,
  ProductWithImages,
  Review,
  ReviewWithAuthor,
  StaticPage,
  StaticPageSlug,
  UserRole,
  ProductMediaType,
} from "@/lib/types";

export interface ProductMediaInput {
  url: string;
  type: ProductMediaType;
  position: number;
}

export interface CreateProductInput {
  name_ka: string;
  slug: string;
  description_ka: string;
  price_gel: number;
  category_id: string;
  subcategory_id: string | null;
  featured: boolean;
  is_new: boolean;
  is_sale: boolean;
  sale_percent: number | null;
  stock: number;
  image_url?: string;
  media?: ProductMediaInput[];
}

export interface UpdateProductInput {
  name_ka?: string;
  slug?: string;
  description_ka?: string;
  price_gel?: number;
  category_id?: string;
  subcategory_id?: string | null;
  featured?: boolean;
  is_new?: boolean;
  is_sale?: boolean;
  sale_percent?: number | null;
  stock?: number;
  image_url?: string;
  media?: ProductMediaInput[];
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

export interface TopPathView {
  path: string;
  views: number;
}

export interface TopProductView {
  productId: string;
  slug: string;
  name_ka: string;
  views: number;
}

export interface Counters {
  products: number;
  categories: number;
  paidOrders: number;
  totalRevenueGel: number;
}

export interface UpdateProfileInput {
  full_name?: string | null;
  phone?: string | null;
  location_text?: string | null;
}

export interface UpsertStaticPageInput {
  slug: StaticPageSlug;
  title: string;
  content: string;
}

export interface CreateReviewInput {
  orderId: string;
  userId: string;
  rating: number;
  body: string;
}

export interface ReviewModerationInput {
  is_published?: boolean;
  admin_note?: string | null;
  body?: string;
  rating?: number;
}

export interface FinalizePaidOrderResult {
  ok: boolean;
  alreadyFinalized: boolean;
  order: OrderWithItems | null;
  reason?: "missing_order" | "sold_out" | "insufficient_stock" | "concurrency_conflict";
  productName?: string;
}

export interface FinalizePaidOrderOptions {
  paymentMetadata?: Record<string, unknown>;
}

export interface BeginOrderEmailResult {
  reserved: boolean;
  order: OrderWithItems | null;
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
  countProductsByFlag(flag: "featured" | "is_new", options?: { excludeId?: string }): Promise<number>;

  createProduct(input: CreateProductInput): Promise<ProductWithImages>;
  updateProduct(id: string, input: UpdateProductInput): Promise<ProductWithImages | null>;
  updateProductMedia(productId: string, media: ProductMediaInput[]): Promise<void>;
  deleteProduct(id: string): Promise<void>;

  createOrder(input: CreateOrderInput): Promise<Order>;
  addOrderItems(orderId: string, items: Array<{ productId: string; qty: number; unitPrice: number }>): Promise<void>;
  updateOrderPaymentIntent(orderId: string, paymentIntentId: string): Promise<void>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  markOrderPaid(orderId: string): Promise<void>;
  finalizePaidOrder(orderId: string, options?: FinalizePaidOrderOptions): Promise<FinalizePaidOrderResult>;
  reserveOrderInvoiceNumber(orderId: string, invoiceNumber: string): Promise<OrderWithItems | null>;
  saveOrderInvoice(
    orderId: string,
    input: {
      invoiceNumber: string;
      invoiceUrl: string;
      invoiceGeneratedAt: string;
    },
  ): Promise<OrderWithItems | null>;
  beginOrderConfirmationEmail(orderId: string): Promise<BeginOrderEmailResult>;
  markOrderConfirmationEmailSent(orderId: string, messageId?: string): Promise<void>;
  markOrderConfirmationEmailSkipped(orderId: string, reason: string): Promise<void>;
  markOrderConfirmationEmailFailed(orderId: string, message: string): Promise<void>;
  updateOrderForAdmin(
    orderId: string,
    input: {
      fulfillment?: FulfillmentStatus;
      admin_note?: string | null;
    },
  ): Promise<OrderWithItems | null>;
  getOrderById(orderId: string): Promise<OrderWithItems | null>;
  getOrderByPaymentIntent(paymentIntentId: string): Promise<OrderWithItems | null>;
  listOrdersByUser(userId: string): Promise<OrderWithItems[]>;
  listRecentOrders(limit?: number): Promise<OrderWithItems[]>;
  listRecentPaidOrders(limit?: number): Promise<OrderWithItems[]>;

  insertPaymentEvent(event: Omit<PaymentEvent, "id" | "created_at">): Promise<{ inserted: boolean; record?: PaymentEvent }>;
  listRecentPaymentEvents(limit?: number): Promise<PaymentEvent[]>;

  trackPageView(view: Omit<PageView, "id" | "ts">): Promise<void>;
  listDailyPageViews(days: number): Promise<DailyPageView[]>;
  listTopPaths(days: number, limit?: number): Promise<TopPathView[]>;
  listTopProductPages(days: number, limit?: number): Promise<TopProductView[]>;
  listTrendingProducts(limit: number): Promise<TrendingProduct[]>;
  getCounters(): Promise<Counters>;

  log(level: AppLog["level"], message: string, context?: Record<string, unknown>): Promise<void>;
  listRecentErrors(limit?: number): Promise<AppLog[]>;

  listProductsByIds(items: CartItemInput[]): Promise<ProductWithImages[]>;
  getUserRole(userId: string, email?: string | null): Promise<UserRole>;

  getProfileByUserId(userId: string): Promise<Profile | null>;
  upsertProfile(userId: string, email: string | null, input: UpdateProfileInput): Promise<Profile>;

  listStaticPages(): Promise<StaticPage[]>;
  getStaticPageBySlug(slug: StaticPageSlug): Promise<StaticPage | null>;
  upsertStaticPage(input: UpsertStaticPageInput): Promise<StaticPage>;
  deleteStaticPage(slug: StaticPageSlug): Promise<void>;

  getReviewByOrderId(orderId: string): Promise<Review | null>;
  createReview(input: CreateReviewInput): Promise<Review>;
  listReviewsByUser(userId: string): Promise<Review[]>;
  listPublishedReviews(limit?: number): Promise<ReviewWithAuthor[]>;
  listRecentReviews(limit?: number): Promise<ReviewWithAuthor[]>;
  updateReviewModeration(reviewId: string, input: ReviewModerationInput): Promise<Review | null>;
  deleteReview(reviewId: string): Promise<void>;
}
