export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "failed"
  | "canceled"
  | "shipped" // legacy status kept for backward compatibility
  | "delivered"; // legacy status kept for backward compatibility

export type FulfillmentStatus = "new" | "packing" | "shipped" | "delivered" | "canceled";

export type UserRole = "customer" | "admin";
export type StaticPageSlug = "about" | "rules" | "privacy-info";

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

export type ProductMediaType = "image" | "video";

export interface ProductMedia {
  id: string;
  product_id: string;
  url: string;
  type: ProductMediaType;
  position: number;
  created_at: string;
}

export interface ProductWithImages extends Product {
  images: ProductImage[];
  media: ProductMedia[];
  category?: Category;
  subcategory?: Category | null;
}

export interface Order {
  id: string;
  user_id: string | null;
  total_gel: number;
  status: OrderStatus;
  fulfillment: FulfillmentStatus;
  payment_provider: string;
  payment_intent_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  ship_country: string;
  ship_city: string | null;
  ship_address1: string | null;
  ship_address2: string | null;
  ship_notes: string | null;
  admin_note: string | null;
  paid_at: string | null;
  created_at: string;
  // Payment tracking
  payment_status: string;
  payment_metadata: Record<string, unknown>;
  // Inventory deduction guard
  inventory_deducted_at: string | null;
  // Invoice
  invoice_number: string | null;
  invoice_url: string | null;
  invoice_generated_at: string | null;
  // Email delivery tracking
  email_status: string;
  email_sent_at: string | null;
  email_error: string | null;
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

export interface StaticPage {
  id: string;
  slug: StaticPageSlug;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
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
  userId: string;
  items: Array<{ productId: string; qty: number; unitPrice: number }>;
  totalGel: number;
  paymentProvider: string;
  status: OrderStatus;
  customer: {
    full_name: string;
    phone: string;
    country: string;
    city: string;
    address_line1: string;
    address_line2?: string | null;
    notes?: string | null;
  };
}

export interface LocalDatabaseShape {
  categories: Category[];
  products: Product[];
  product_images: ProductImage[];
  product_media: ProductMedia[];
  orders: Order[];
  order_items: OrderItem[];
  page_views: PageView[];
  payment_events: PaymentEvent[];
  app_logs: AppLog[];
  profiles: Profile[];
  reviews: Review[];
}
