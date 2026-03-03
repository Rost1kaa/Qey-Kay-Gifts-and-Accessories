export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "failed"
  | "canceled"
  | "shipped"
  | "delivered";

export type UserRole = "customer" | "admin";

export interface Category {
  id: string;
  name_ka: string;
  slug: string;
  parent_id: string | null;
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

export interface Product {
  id: string;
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
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  sort_order: number;
}

export interface ProductWithImages extends Product {
  images: ProductImage[];
  category?: Category;
  subcategory?: Category | null;
}

export interface Order {
  id: string;
  user_id: string | null;
  total_gel: number;
  status: OrderStatus;
  payment_provider: string;
  payment_intent_id: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  unit_price_gel: number;
}

export interface OrderWithItems extends Order {
  items: Array<OrderItem & { product: Product }>;
}

export interface PageView {
  id: string;
  path: string;
  product_id: string | null;
  user_id: string | null;
  anon_id: string;
  ts: string;
}

export interface PaymentEvent {
  id: string;
  provider: string;
  event_id: string;
  payload_json: Record<string, unknown>;
  created_at: string;
}

export interface AppLog {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
  context_json: Record<string, unknown>;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  location_text: string | null;
  updated_at: string;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string;
  user_id: string | null;
  rating: number;
  body: string;
  admin_note: string | null;
  is_published: boolean;
  created_at: string;
}

export interface ReviewWithAuthor extends Review {
  user_email: string | null;
  user_full_name: string | null;
}

export interface ProductFilters {
  categorySlug?: string;
  subcategorySlug?: string;
  featured?: boolean;
  isNew?: boolean;
  isSale?: boolean;
  isHit?: boolean;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
}

export interface CartItemInput {
  productId: string;
  qty: number;
}

export interface CreateOrderInput {
  userId: string | null;
  items: Array<{ productId: string; qty: number; unitPrice: number }>;
  totalGel: number;
  paymentProvider: string;
  status: OrderStatus;
}

export interface LocalDatabaseShape {
  categories: Category[];
  products: Product[];
  product_images: ProductImage[];
  orders: Order[];
  order_items: OrderItem[];
  page_views: PageView[];
  payment_events: PaymentEvent[];
  app_logs: AppLog[];
  profiles: Profile[];
  reviews: Review[];
}
