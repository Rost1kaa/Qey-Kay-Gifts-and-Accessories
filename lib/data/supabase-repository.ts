import { randomUUID } from "node:crypto";

import { adminEmailSet } from "@/lib/env";
import type {
  CreateCategoryInput,
  CreateProductInput,
  FinalizePaidOrderResult,
  ProductMediaInput,
  Repository,
  UpsertStaticPageInput,
  UpdateCategoryInput,
  UpdateProductInput,
} from "@/lib/data/repository-types";
import { getErrorDiagnostics } from "@/lib/error-diagnostics";
import { normalizeVideoMediaUrl } from "@/lib/media";
import { CDN_MEDIA_DEFAULTS, resolveMediaUrl } from "@/lib/media-url";
import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
import { isManagedStaticPageSlug } from "@/lib/static-pages";
import { getStockValidationMessage, normalizeStock } from "@/lib/stock";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  AppLog,
  Category,
  CategoryTreeNode,
  CreateOrderInput,
  FulfillmentStatus,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithItems,
  Profile,
  Product,
  ProductFilters,
  ProductImage,
  ProductMedia,
  ProductWithImages,
  Review,
  ReviewWithAuthor,
  StaticPage,
  UserRole,
} from "@/lib/types";

function isMissingRelationError(error: unknown, relation: string) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "42P01" &&
    "message" in error &&
    typeof (error as { message?: string }).message === "string" &&
    (error as { message: string }).message.toLowerCase().includes(relation.toLowerCase())
  );
}

function buildCategoryTree(categories: Category[]): CategoryTreeNode[] {
  const byId = new Map<string, CategoryTreeNode>();
  categories.forEach((category) => byId.set(category.id, { ...category, children: [] }));

  const roots: CategoryTreeNode[] = [];
  byId.forEach((category) => {
    if (!category.parent_id) {
      roots.push(category);
      return;
    }
    const parent = byId.get(category.parent_id);
    if (parent) {
      parent.children.push(category);
    }
  });

  return roots;
}

function getClientOrThrow() {
  const client = createSupabaseAdminClient();
  if (!client) {
    throw new Error("Supabase is not configured");
  }
  return client;
}

async function fetchAllProductsAndMeta(): Promise<{
  products: Product[];
  categories: Category[];
  images: ProductImage[];
  media: ProductMedia[];
}> {
  const client = getClientOrThrow();

  const [productsResult, categoriesResult, imagesResult, mediaResult] = await Promise.all([
    client.from("products").select("*").order("created_at", { ascending: false }),
    client.from("categories").select("*"),
    client.from("product_images").select("*").order("sort_order", { ascending: true }),
    client.from("product_media").select("*").order("position", { ascending: true }),
  ]);

  if (productsResult.error) {
    throw productsResult.error;
  }
  if (categoriesResult.error) {
    throw categoriesResult.error;
  }
  if (imagesResult.error) {
    throw imagesResult.error;
  }
  if (mediaResult.error && !isMissingRelationError(mediaResult.error, "product_media")) {
    throw mediaResult.error;
  }

  return {
    products: productsResult.data as Product[],
    categories: categoriesResult.data as Category[],
    images: imagesResult.data as ProductImage[],
    media: ((mediaResult.data ?? []) as ProductMedia[]).map((item) => ({
      ...item,
      url:
        item.type === "video"
          ? normalizeVideoMediaUrl(item.url) ?? resolveMediaUrl(item.url) ?? item.url
          : normalizeImageUrl(item.url) ?? resolveMediaUrl(item.url) ?? item.url,
      type: (item.type === "video" ? "video" : "image") as ProductMedia["type"],
      position: Number(item.position),
    })),
  };
}

function enrichProducts(
  products: Product[],
  categories: Category[],
  images: ProductImage[],
  media: ProductMedia[],
): ProductWithImages[] {
  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  return products.map((product) => ({
    ...product,
    price_gel: Number(product.price_gel),
    stock: Number(product.stock),
    is_new: Boolean((product as Partial<Product>).is_new),
    is_sale: Boolean((product as Partial<Product>).is_sale),
    sale_percent: typeof product.sale_percent === "number" ? Number(product.sale_percent) : null,
    media: media
      .filter((item) => item.product_id === product.id)
      .sort((a, b) => a.position - b.position),
    images: (() => {
      const imageMedia = media
        .filter((item) => item.product_id === product.id && item.type === "image")
        .sort((a, b) => a.position - b.position)
        .map((item, index) => ({
          id: item.id,
          product_id: item.product_id,
          url: item.url,
          sort_order: index,
        }));

      if (imageMedia.length > 0) {
        return imageMedia;
      }

      return images
        .filter((image) => image.product_id === product.id)
        .map((image) => ({
          ...image,
          url: normalizeImageUrl(image.url) ?? resolveMediaUrl(image.url) ?? CDN_MEDIA_DEFAULTS.productImage,
        }))
        .sort((a, b) => a.sort_order - b.sort_order);
    })(),
    category: categoriesById.get(product.category_id),
    subcategory: product.subcategory_id ? categoriesById.get(product.subcategory_id) ?? null : null,
  }));
}

function applyFilters(products: ProductWithImages[], filters: ProductFilters = {}) {
  let next = [...products];

  if (filters.categorySlug) {
    next = next.filter((product) => product.category?.slug === filters.categorySlug);
  }
  if (filters.subcategorySlug) {
    next = next.filter((product) => product.subcategory?.slug === filters.subcategorySlug);
  }
  if (typeof filters.featured === "boolean") {
    next = next.filter((product) => product.featured === filters.featured);
  }
  if (typeof filters.isNew === "boolean") {
    next = next.filter((product) => product.is_new === filters.isNew);
  }
  if (typeof filters.isSale === "boolean") {
    next = next.filter((product) => product.is_sale === filters.isSale);
  }
  if (filters.search) {
    const query = filters.search.toLowerCase();
    next = next.filter(
      (product) =>
        product.name_ka.toLowerCase().includes(query) ||
        product.description_ka.toLowerCase().includes(query),
    );
  }
  if (typeof filters.minPrice === "number") {
    next = next.filter((product) => Number(product.price_gel) >= filters.minPrice!);
  }
  if (typeof filters.maxPrice === "number") {
    next = next.filter((product) => Number(product.price_gel) <= filters.maxPrice!);
  }

  if (filters.sort === "price_asc") {
    next.sort((a, b) => Number(a.price_gel) - Number(b.price_gel));
  } else if (filters.sort === "price_desc") {
    next.sort((a, b) => Number(b.price_gel) - Number(a.price_gel));
  } else {
    next.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  return next;
}

function normalizeMediaInputs(media: ProductMediaInput[]): ProductMediaInput[] {
  return media
    .map((item, index) => {
      const rawUrl = item.url.trim();
      if (!rawUrl) {
        return null;
      }

      if (item.type === "image") {
        const normalized = normalizeImageUrl(rawUrl);
        if (!normalized) {
          throw new Error("სურათის ბმული არასწორია.");
        }

        return {
          type: "image",
          url: normalized,
          position: index + 1,
        } satisfies ProductMediaInput;
      }

      const normalizedVideo = normalizeVideoMediaUrl(rawUrl);
      if (!normalizedVideo) {
        throw new Error("ვიდეოს ბმული არასწორია.");
      }

      return {
        type: "video",
        url: normalizedVideo,
        position: index + 1,
      } satisfies ProductMediaInput;
    })
    .filter((item): item is ProductMediaInput => Boolean(item));
}

function normalizeOrder(order: Order): Order {
  const paidAtRaw = (order as Partial<Order>).paid_at;
  const inventoryDeductedAtRaw = (order as Partial<Order>).inventory_deducted_at;
  const invoiceGeneratedAtRaw = (order as Partial<Order>).invoice_generated_at;
  const emailSentAtRaw = (order as Partial<Order>).email_sent_at;
  const paymentMetadataRaw = (order as Partial<Order>).payment_metadata;

  return {
    ...order,
    total_gel: Number(order.total_gel),
    payment_status:
      ((order as Partial<Order>).payment_status as OrderStatus | null | undefined) ??
      getPaymentStatusForOrderStatus(order.status),
    payment_metadata:
      paymentMetadataRaw && typeof paymentMetadataRaw === "object" && !Array.isArray(paymentMetadataRaw)
        ? (paymentMetadataRaw as Record<string, unknown>)
        : {},
    fulfillment: ((order as Partial<Order>).fulfillment ?? "new") as FulfillmentStatus,
    customer_name: (order as Partial<Order>).customer_name ?? null,
    customer_phone: (order as Partial<Order>).customer_phone ?? null,
    ship_country: (order as Partial<Order>).ship_country ?? "საქართველო",
    ship_city: (order as Partial<Order>).ship_city ?? null,
    ship_address1: (order as Partial<Order>).ship_address1 ?? null,
    ship_address2: (order as Partial<Order>).ship_address2 ?? null,
    ship_notes: (order as Partial<Order>).ship_notes ?? null,
    admin_note: (order as Partial<Order>).admin_note ?? null,
    paid_at: typeof paidAtRaw === "string" ? paidAtRaw : null,
    inventory_deducted_at: typeof inventoryDeductedAtRaw === "string" ? inventoryDeductedAtRaw : null,
    invoice_number: (order as Partial<Order>).invoice_number ?? null,
    invoice_url: (order as Partial<Order>).invoice_url ?? null,
    invoice_generated_at: typeof invoiceGeneratedAtRaw === "string" ? invoiceGeneratedAtRaw : null,
    email_status: (order as Partial<Order>).email_status ?? "pending",
    email_sent_at: typeof emailSentAtRaw === "string" ? emailSentAtRaw : null,
    email_error: (order as Partial<Order>).email_error ?? null,
  };
}

type StaticPageRow = Omit<StaticPage, "slug"> & {
  slug: string;
};

function normalizeStaticPage(page: StaticPageRow): StaticPageRow {
  return {
    ...page,
    title: page.title ?? "",
    content: page.content ?? "",
  };
}

function normalizeManagedStaticPage(page: StaticPageRow | null | undefined): StaticPage | null {
  if (!page || !isManagedStaticPageSlug(page.slug)) {
    return null;
  }

  return normalizeStaticPage(page) as StaticPage;
}

function isConstraintViolationForStaticPages(error: { code?: string; message?: string; details?: string | null }) {
  if (error.code !== "23514") {
    return false;
  }

  const haystack = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();
  return haystack.includes("static_pages");
}

async function mapOrder(order: Order): Promise<OrderWithItems> {
  const client = getClientOrThrow();
  const itemsResult = await client.from("order_items").select("*").eq("order_id", order.id);

  if (itemsResult.error) {
    throw itemsResult.error;
  }

  const items = (itemsResult.data ?? []) as OrderItem[];
  const productIds = items.map((item) => item.product_id);

  let products: Product[] = [];
  if (productIds.length > 0) {
    const productsResult = await client.from("products").select("*").in("id", productIds);
    if (productsResult.error) {
      throw productsResult.error;
    }
    products = (productsResult.data ?? []) as Product[];
  }

  const productById = new Map(products.map((product) => [product.id, product]));
  const normalizedOrder = normalizeOrder(order);

  return {
    ...normalizedOrder,
    items: items.map((item) => {
      const product = productById.get(item.product_id);
      if (!product) {
        throw new Error(`Missing product ${item.product_id} for order ${order.id}`);
      }
      return {
        ...item,
        qty: Number(item.qty),
        unit_price_gel: Number(item.unit_price_gel),
        product,
      };
    }),
  };
}

async function mapReviewsWithAuthors(reviews: Review[]): Promise<ReviewWithAuthor[]> {
  if (reviews.length === 0) {
    return [];
  }

  const client = getClientOrThrow();
  const userIds = Array.from(new Set(reviews.map((review) => review.user_id).filter((id): id is string => Boolean(id))));

  let profilesById = new Map<string, { email: string | null; full_name: string | null }>();

  if (userIds.length > 0) {
    const profilesResult = await client
      .from("profiles")
      .select("id,email,full_name")
      .in("id", userIds);

    if (profilesResult.error) {
      throw profilesResult.error;
    }

    profilesById = new Map(
      (profilesResult.data ?? []).map((profile: { id: string; email: string | null; full_name: string | null }) => [
        profile.id,
        { email: profile.email, full_name: profile.full_name },
      ]),
    );
  }

  return reviews.map((review) => {
    const profile = review.user_id ? profilesById.get(review.user_id) : undefined;

    return {
      ...review,
      user_email: profile?.email ?? null,
      user_full_name: profile?.full_name ?? null,
    };
  });
}

interface StockAdjustment {
  productId: string;
  productName: string;
  previousStock: number;
  nextStock: number;
}

const PAID_ORDER_STATUSES: OrderStatus[] = ["paid", "shipped", "delivered"];

function getPaymentStatusForOrderStatus(status: OrderStatus): OrderStatus {
  if (status === "paid" || status === "shipped" || status === "delivered") {
    return "paid";
  }

  if (status === "failed") {
    return "failed";
  }

  if (status === "canceled") {
    return "canceled";
  }

  return "pending_payment";
}

function isPendingPaymentEnumError(error: unknown) {
  const diagnostics = getErrorDiagnostics(error);
  const haystack = `${diagnostics.message} ${String(diagnostics.details ?? "")} ${diagnostics.hint ?? ""}`.toLowerCase();
  return haystack.includes("invalid input value for enum") && haystack.includes("pending_payment");
}

function aggregateOrderQuantities(order: OrderWithItems) {
  return order.items.reduce<Map<string, { qty: number; productName: string }>>((acc, item) => {
    const existing = acc.get(item.product_id);
    const nextQty = (existing?.qty ?? 0) + Number(item.qty);
    acc.set(item.product_id, {
      qty: nextQty,
      productName: existing?.productName ?? item.product.name_ka,
    });
    return acc;
  }, new Map<string, { qty: number; productName: string }>());
}

async function rollbackStockAdjustments(client: ReturnType<typeof getClientOrThrow>, adjustments: StockAdjustment[]) {
  for (const adjustment of [...adjustments].reverse()) {
    const rollback = await client
      .from("products")
      .update({ stock: adjustment.previousStock })
      .eq("id", adjustment.productId)
      .eq("stock", adjustment.nextStock);

    if (rollback.error) {
      console.error("Failed to rollback product stock", {
        productId: adjustment.productId,
        error: rollback.error.message,
      });
    }
  }
}

export const supabaseRepository: Repository = {
  async getCategories() {
    const client = getClientOrThrow();
    const result = await client.from("categories").select("*").order("name_ka", { ascending: true });
    if (result.error) {
      throw result.error;
    }
    return result.data as Category[];
  },

  async getCategoryBySlug(slug) {
    const client = getClientOrThrow();
    const result = await client.from("categories").select("*").eq("slug", slug).maybeSingle();
    if (result.error) {
      throw result.error;
    }
    return (result.data as Category | null) ?? null;
  },

  async getCategoryTree() {
    return buildCategoryTree(await this.getCategories());
  },

  async createCategory(input: CreateCategoryInput) {
    const client = getClientOrThrow();
    const result = await client
      .from("categories")
      .insert({
        name_ka: input.name_ka,
        slug: input.slug,
        parent_id: input.parent_id,
      })
      .select("*")
      .single();

    if (result.error) {
      throw result.error;
    }

    return result.data as Category;
  },

  async updateCategory(id: string, input: UpdateCategoryInput) {
    const client = getClientOrThrow();
    const payload: Record<string, unknown> = {};

    if (input.name_ka !== undefined) {
      payload.name_ka = input.name_ka;
    }
    if (input.slug !== undefined) {
      payload.slug = input.slug;
    }
    if (input.parent_id !== undefined) {
      payload.parent_id = input.parent_id;
    }

    const result = await client
      .from("categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }

    return (result.data as Category | null) ?? null;
  },

  async deleteCategory(id: string) {
    const client = getClientOrThrow();
    const result = await client.from("categories").delete().eq("id", id);
    if (result.error) {
      throw result.error;
    }
  },

  async listProducts(filters = {}) {
    const { products, categories, images, media } = await fetchAllProductsAndMeta();
    return applyFilters(enrichProducts(products, categories, images, media), filters);
  },

  async getProductBySlug(slug) {
    const { products, categories, images, media } = await fetchAllProductsAndMeta();
    const product = products.find((entry) => entry.slug === slug);
    if (!product) {
      return null;
    }
    return enrichProducts([product], categories, images, media)[0] ?? null;
  },

  async getProductById(id) {
    const { products, categories, images, media } = await fetchAllProductsAndMeta();
    const product = products.find((entry) => entry.id === id);
    if (!product) {
      return null;
    }
    return enrichProducts([product], categories, images, media)[0] ?? null;
  },

  async listProductSlugs() {
    const client = getClientOrThrow();
    const result = await client.from("products").select("slug");
    if (result.error) {
      throw result.error;
    }
    return (result.data ?? []) as Array<{ slug: string }>;
  },

  async countProductsByFlag(flag, options = {}) {
    const client = getClientOrThrow();
    let query = client.from("products").select("id", { count: "exact", head: true }).eq(flag, true);

    if (options.excludeId) {
      query = query.neq("id", options.excludeId);
    }

    const result = await query;
    if (result.error) {
      throw result.error;
    }

    return result.count ?? 0;
  },

  async createProduct(input: CreateProductInput) {
    const client = getClientOrThrow();
    const normalizedImageUrl = input.image_url ? normalizeImageUrl(input.image_url) : null;

    if (input.image_url && !normalizedImageUrl) {
      throw new Error("სურათის ბმული არასწორია.");
    }
    const normalizedMedia = input.media ? normalizeMediaInputs(input.media) : [];

    const insertResult = await client
      .from("products")
      .insert({
        name_ka: input.name_ka,
        slug: input.slug,
        description_ka: input.description_ka,
        price_gel: input.price_gel,
        category_id: input.category_id,
        subcategory_id: input.subcategory_id,
        featured: input.featured,
        is_new: input.is_new,
        is_sale: input.is_sale,
        sale_percent: input.sale_percent,
        stock: input.stock,
      })
      .select("id")
      .single();

    if (insertResult.error) {
      throw insertResult.error;
    }

    if (normalizedMedia.length > 0) {
      const mediaInsert = await client.from("product_media").insert(
        normalizedMedia.map((item, index) => ({
          product_id: insertResult.data.id,
          url: item.url,
          type: item.type,
          position: index + 1,
        })),
      );

      if (mediaInsert.error && !isMissingRelationError(mediaInsert.error, "product_media")) {
        throw mediaInsert.error;
      }

      const imageMedia = normalizedMedia.filter((item) => item.type === "image");
      if (imageMedia.length > 0) {
        const imageInsert = await client.from("product_images").insert(
          imageMedia.map((item, index) => ({
            product_id: insertResult.data.id,
            url: item.url,
            sort_order: index,
          })),
        );

        if (imageInsert.error) {
          throw imageInsert.error;
        }
      }
    } else if (normalizedImageUrl) {
      const mediaInsert = await client.from("product_media").insert({
        product_id: insertResult.data.id,
        url: normalizedImageUrl,
        type: "image",
        position: 1,
      });

      if (mediaInsert.error && !isMissingRelationError(mediaInsert.error, "product_media")) {
        throw mediaInsert.error;
      }

      const imageInsert = await client.from("product_images").insert({
        product_id: insertResult.data.id,
        url: normalizedImageUrl,
        sort_order: 0,
      });

      if (imageInsert.error) {
        throw imageInsert.error;
      }
    }

    const created = await this.getProductById(insertResult.data.id);
    if (!created) {
      throw new Error("Failed to load created product");
    }
    return created;
  },

  async updateProduct(id, input: UpdateProductInput) {
    const client = getClientOrThrow();
    const normalizedImageUrl =
      input.image_url === undefined ? undefined : input.image_url ? normalizeImageUrl(input.image_url) : null;
    if (input.image_url && !normalizedImageUrl) {
      throw new Error("სურათის ბმული არასწორია.");
    }
    const normalizedMedia = input.media ? normalizeMediaInputs(input.media) : undefined;

    const payload: Record<string, unknown> = {};

    Object.entries(input).forEach(([key, value]) => {
      if (key === "image_url" || key === "media") {
        return;
      }
      if (value !== undefined) {
        payload[key] = value;
      }
    });

    if (Object.keys(payload).length > 0) {
      const updateResult = await client.from("products").update(payload).eq("id", id);
      if (updateResult.error) {
        throw updateResult.error;
      }
    }

    if (normalizedMedia) {
      await this.updateProductMedia(id, normalizedMedia);
    } else if (normalizedImageUrl) {
      const currentMedia = await client
        .from("product_media")
        .select("id")
        .eq("product_id", id)
        .eq("position", 1)
        .eq("type", "image")
        .maybeSingle();

      if (currentMedia.error && !isMissingRelationError(currentMedia.error, "product_media")) {
        throw currentMedia.error;
      }

      if (currentMedia.data?.id) {
        const updateMedia = await client
          .from("product_media")
          .update({ url: normalizedImageUrl })
          .eq("id", currentMedia.data.id);
        if (updateMedia.error && !isMissingRelationError(updateMedia.error, "product_media")) {
          throw updateMedia.error;
        }
      } else {
        const createMedia = await client
          .from("product_media")
          .insert({ product_id: id, type: "image", url: normalizedImageUrl, position: 1 });
        if (createMedia.error && !isMissingRelationError(createMedia.error, "product_media")) {
          throw createMedia.error;
        }
      }

      const existing = await client
        .from("product_images")
        .select("id")
        .eq("product_id", id)
        .eq("sort_order", 0)
        .maybeSingle();

      if (existing.error) {
        throw existing.error;
      }

      if (existing.data?.id) {
        const updateImage = await client
          .from("product_images")
          .update({ url: normalizedImageUrl })
          .eq("id", existing.data.id);
        if (updateImage.error) {
          throw updateImage.error;
        }
      } else {
        const createImage = await client
          .from("product_images")
          .insert({ product_id: id, sort_order: 0, url: normalizedImageUrl });
        if (createImage.error) {
          throw createImage.error;
        }
      }
    }

    return this.getProductById(id);
  },

  async updateProductMedia(productId, media) {
    const client = getClientOrThrow();
    const normalizedMedia = normalizeMediaInputs(media);

    const removeResult = await client.from("product_media").delete().eq("product_id", productId);
    if (removeResult.error && !isMissingRelationError(removeResult.error, "product_media")) {
      throw removeResult.error;
    }

    if (normalizedMedia.length > 0) {
      const insertResult = await client.from("product_media").insert(
        normalizedMedia.map((item, index) => ({
          product_id: productId,
          url: item.url,
          type: item.type,
          position: index + 1,
        })),
      );

      if (insertResult.error && !isMissingRelationError(insertResult.error, "product_media")) {
        throw insertResult.error;
      }
    }

    const imageMedia = normalizedMedia
      .filter((item) => item.type === "image")
      .sort((a, b) => a.position - b.position);

    const removeMirror = await client.from("product_images").delete().eq("product_id", productId);
    if (removeMirror.error) {
      throw removeMirror.error;
    }
    if (imageMedia.length > 0) {
      const mirrorInsert = await client.from("product_images").insert(
        imageMedia.map((item, index) => ({
          product_id: productId,
          url: item.url,
          sort_order: index,
        })),
      );
      if (mirrorInsert.error) {
        throw mirrorInsert.error;
      }
    }
  },

  async deleteProduct(id) {
    const client = getClientOrThrow();
    const [removeImages, removeMedia, removeProduct] = await Promise.all([
      client.from("product_images").delete().eq("product_id", id),
      client.from("product_media").delete().eq("product_id", id),
      client.from("products").delete().eq("id", id),
    ]);

    if (removeImages.error) {
      throw removeImages.error;
    }
    if (removeMedia.error && !isMissingRelationError(removeMedia.error, "product_media")) {
      throw removeMedia.error;
    }
    if (removeProduct.error) {
      throw removeProduct.error;
    }
  },

  async createOrder(input: CreateOrderInput) {
    const client = getClientOrThrow();
    const orderInsertPayload = {
      user_id: input.userId,
      total_gel: input.totalGel,
      status: input.status,
      payment_status: "pending_payment",
      payment_metadata: {},
      payment_provider: input.paymentProvider,
      customer_name: input.customer.full_name,
      customer_phone: input.customer.phone,
      ship_country: input.customer.country,
      ship_city: input.customer.city,
      ship_address1: input.customer.address_line1,
      ship_address2: input.customer.address_line2 ?? null,
      ship_notes: input.customer.notes ?? null,
      fulfillment: "new",
      paid_at: null,
      inventory_deducted_at: null,
      invoice_number: null,
      invoice_url: null,
      invoice_generated_at: null,
      email_status: "pending",
      email_sent_at: null,
      email_error: null,
    };

    console.info("checkout_order_insert_payload", orderInsertPayload);

    let result = await client
      .from("orders")
      .insert(orderInsertPayload)
      .select("*")
      .single();

    if (result.error && isPendingPaymentEnumError(result.error)) {
      const fallbackPayload = { ...orderInsertPayload };
      delete (fallbackPayload as Partial<typeof orderInsertPayload>).status;

      console.warn("checkout_order_insert_pending_payment_status_retry", {
        originalPayload: orderInsertPayload,
        fallbackPayload,
        supabaseError: getErrorDiagnostics(result.error),
      });

      result = await client.from("orders").insert(fallbackPayload).select("*").single();
    }

    if (result.error) {
      console.error("checkout_order_insert_failed", {
        payload: orderInsertPayload,
        supabaseError: getErrorDiagnostics(result.error),
      });
      throw result.error;
    }

    console.info("checkout_order_insert_succeeded", {
      orderId: result.data.id,
      status: result.data.status,
      payment_status: result.data.payment_status,
      email_status: result.data.email_status,
    });

    return normalizeOrder(result.data as Order);
  },

  async addOrderItems(orderId, items) {
    const client = getClientOrThrow();
    const orderItemRows = items.map((item) => ({
      order_id: orderId,
      product_id: item.productId,
      qty: item.qty,
      unit_price_gel: item.unitPrice,
    }));

    console.info("checkout_order_items_insert_payload", {
      orderId,
      items: orderItemRows,
    });

    const result = await client.from("order_items").insert(orderItemRows);

    if (result.error) {
      console.error("checkout_order_items_insert_failed", {
        orderId,
        items: orderItemRows,
        supabaseError: getErrorDiagnostics(result.error),
      });
      throw result.error;
    }

    console.info("checkout_order_items_insert_succeeded", {
      orderId,
      itemCount: orderItemRows.length,
    });
  },

  async updateOrderPaymentIntent(orderId, paymentIntentId) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({ payment_intent_id: paymentIntentId })
      .eq("id", orderId);

    if (result.error) {
      throw result.error;
    }
  },

  async updateOrderStatus(orderId, status) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        status,
        payment_status: getPaymentStatusForOrderStatus(status),
      })
      .eq("id", orderId);

    if (result.error) {
      throw result.error;
    }
  },

  async markOrderPaid(orderId) {
    const client = getClientOrThrow();
    const existing = await client.from("orders").select("paid_at").eq("id", orderId).maybeSingle();
    if (existing.error) {
      throw existing.error;
    }

    const result = await client
      .from("orders")
      .update({
        status: "paid",
        payment_status: "paid",
        paid_at: existing.data?.paid_at ?? new Date().toISOString(),
        fulfillment: "packing",
      })
      .eq("id", orderId);

    if (result.error) {
      throw result.error;
    }
  },

  async finalizePaidOrder(orderId, options = {}): Promise<FinalizePaidOrderResult> {
    const client = getClientOrThrow();
    const currentOrder = await this.getOrderById(orderId);

    if (!currentOrder) {
      return {
        ok: false,
        alreadyFinalized: false,
        order: null,
        reason: "missing_order",
      };
    }

    if (currentOrder.status === "paid" || currentOrder.paid_at || currentOrder.inventory_deducted_at) {
      return {
        ok: true,
        alreadyFinalized: true,
        order: currentOrder,
      };
    }

    const aggregatedItems = aggregateOrderQuantities(currentOrder);
    const productIds = Array.from(aggregatedItems.keys());
    const productsResult = await client.from("products").select("id,name_ka,stock").in("id", productIds);

    if (productsResult.error) {
      throw productsResult.error;
    }

    const currentProducts = new Map(
      ((productsResult.data ?? []) as Array<Pick<Product, "id" | "name_ka" | "stock">>).map((product) => [
        product.id,
        product,
      ]),
    );

    const adjustments: StockAdjustment[] = [];

    for (const [productId, item] of aggregatedItems.entries()) {
      const product = currentProducts.get(productId);
      const currentStock = normalizeStock(product?.stock);
      const validationMessage = getStockValidationMessage(currentStock, item.qty);

      if (!product || validationMessage) {
        return {
          ok: false,
          alreadyFinalized: false,
          order: currentOrder,
          reason: currentStock <= 0 ? "sold_out" : "insufficient_stock",
          productName: product?.name_ka ?? item.productName,
        };
      }

      adjustments.push({
        productId,
        productName: product.name_ka,
        previousStock: currentStock,
        nextStock: Math.max(0, currentStock - item.qty),
      });
    }

    const completedAdjustments: StockAdjustment[] = [];

    for (const adjustment of adjustments) {
      const updateResult = await client
        .from("products")
        .update({ stock: adjustment.nextStock })
        .eq("id", adjustment.productId)
        .eq("stock", adjustment.previousStock)
        .select("id")
        .maybeSingle();

      if (updateResult.error) {
        await rollbackStockAdjustments(client, completedAdjustments);
        throw updateResult.error;
      }

      if (!updateResult.data) {
        await rollbackStockAdjustments(client, completedAdjustments);

        const latestProductResult = await client
          .from("products")
          .select("name_ka,stock")
          .eq("id", adjustment.productId)
          .maybeSingle();

        if (latestProductResult.error) {
          throw latestProductResult.error;
        }

        const latestStock = normalizeStock(latestProductResult.data?.stock);

        return {
          ok: false,
          alreadyFinalized: false,
          order: await this.getOrderById(orderId),
          reason: latestStock <= 0 ? "sold_out" : "concurrency_conflict",
          productName: latestProductResult.data?.name_ka ?? adjustment.productName,
        };
      }

      completedAdjustments.push(adjustment);
    }

    const paidAt = new Date().toISOString();
    const markPaidResult = await client
      .from("orders")
      .update({
        status: "paid",
        payment_status: "paid",
        paid_at: paidAt,
        inventory_deducted_at: paidAt,
        fulfillment: "packing",
        payment_metadata: options.paymentMetadata ?? currentOrder.payment_metadata ?? {},
      })
      .eq("id", orderId)
      .is("paid_at", null)
      .is("inventory_deducted_at", null)
      .select("id")
      .maybeSingle();

    if (markPaidResult.error) {
      await rollbackStockAdjustments(client, completedAdjustments);
      throw markPaidResult.error;
    }

    if (!markPaidResult.data) {
      await rollbackStockAdjustments(client, completedAdjustments);
      return {
        ok: true,
        alreadyFinalized: true,
        order: await this.getOrderById(orderId),
      };
    }

    return {
      ok: true,
      alreadyFinalized: false,
      order: await this.getOrderById(orderId),
    };
  },

  async reserveOrderInvoiceNumber(orderId, invoiceNumber) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({ invoice_number: invoiceNumber })
      .eq("id", orderId)
      .is("invoice_number", null)
      .select("id")
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }

    return this.getOrderById(orderId);
  },

  async saveOrderInvoice(orderId, input) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        invoice_number: input.invoiceNumber,
        invoice_url: input.invoiceUrl,
        invoice_generated_at: input.invoiceGeneratedAt,
      })
      .eq("id", orderId)
      .is("invoice_url", null)
      .select("id")
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }

    return this.getOrderById(orderId);
  },

  async beginOrderConfirmationEmail(orderId) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        email_status: "sending",
        email_error: null,
      })
      .eq("id", orderId)
      .is("email_sent_at", null)
      .or("email_status.is.null,email_status.in.(pending,skipped,failed)")
      .select("id")
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }

    return {
      reserved: Boolean(result.data),
      order: await this.getOrderById(orderId),
    };
  },

  async markOrderConfirmationEmailSent(orderId) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        email_status: "sent",
        email_sent_at: new Date().toISOString(),
        email_error: null,
      })
      .eq("id", orderId);

    if (result.error) {
      throw result.error;
    }
  },

  async markOrderConfirmationEmailSkipped(orderId, reason) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        email_status: "skipped",
        email_error: reason.slice(0, 2000),
      })
      .eq("id", orderId)
      .is("email_sent_at", null);

    if (result.error) {
      throw result.error;
    }
  },

  async markOrderConfirmationEmailFailed(orderId, message) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .update({
        email_status: "failed",
        email_error: message.slice(0, 2000),
      })
      .eq("id", orderId)
      .is("email_sent_at", null);

    if (result.error) {
      throw result.error;
    }
  },

  async updateOrderForAdmin(orderId, input) {
    const client = getClientOrThrow();
    const payload: Record<string, unknown> = {};

    if (input.fulfillment !== undefined) {
      payload.fulfillment = input.fulfillment;
    }

    if (input.admin_note !== undefined) {
      payload.admin_note = input.admin_note;
    }

    if (Object.keys(payload).length === 0) {
      return this.getOrderById(orderId);
    }

    const result = await client
      .from("orders")
      .update(payload)
      .eq("id", orderId)
      .select("id")
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }

    if (!result.data) {
      return null;
    }

    return this.getOrderById(orderId);
  },

  async getOrderById(orderId) {
    const client = getClientOrThrow();
    const result = await client.from("orders").select("*").eq("id", orderId).maybeSingle();
    if (result.error) {
      throw result.error;
    }
    if (!result.data) {
      return null;
    }
    return mapOrder(result.data as Order);
  },

  async getOrderByPaymentIntent(paymentIntentId) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .select("*")
      .eq("payment_intent_id", paymentIntentId)
      .maybeSingle();

    if (result.error) {
      throw result.error;
    }
    if (!result.data) {
      return null;
    }
    return mapOrder(result.data as Order);
  },

  async listOrdersByUser(userId) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (result.error) {
      throw result.error;
    }

    const mapped = await Promise.all(((result.data ?? []) as Order[]).map((order) => mapOrder(order)));
    return mapped;
  },

  async listRecentOrders(limit = 20) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw result.error;
    }

    const mapped = await Promise.all(((result.data ?? []) as Order[]).map((order) => mapOrder(order)));
    return mapped;
  },

  async listRecentPaidOrders(limit = 20) {
    const client = getClientOrThrow();
    const result = await client
      .from("orders")
      .select("*")
      .in("status", PAID_ORDER_STATUSES)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw result.error;
    }

    const mapped = await Promise.all(((result.data ?? []) as Order[]).map((order) => mapOrder(order)));
    return mapped;
  },

  async insertPaymentEvent(event) {
    const client = getClientOrThrow();
    const eventId = randomUUID();

    const insert = await client
      .from("payment_events")
      .insert({
        id: eventId,
        provider: event.provider,
        event_id: event.event_id,
        payload_json: event.payload_json,
      })
      .select("*")
      .maybeSingle();

    if (insert.error) {
      if (insert.error.code === "23505") {
        return { inserted: false };
      }
      throw insert.error;
    }

    return { inserted: true, record: insert.data ?? undefined };
  },

  async listRecentPaymentEvents(limit = 30) {
    const client = getClientOrThrow();
    const result = await client
      .from("payment_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw result.error;
    }

    return result.data ?? [];
  },

  async trackPageView(view) {
    const client = getClientOrThrow();
    const result = await client.from("page_views").insert(view);
    if (result.error) {
      throw result.error;
    }
  },

  async listDailyPageViews(days) {
    const client = getClientOrThrow();
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days + 1);

    const result = await client
      .from("page_views")
      .select("ts")
      .gte("ts", since.toISOString())
      .order("ts", { ascending: true });

    if (result.error) {
      throw result.error;
    }

    const grouped = new Map<string, number>();
    (result.data ?? []).forEach((entry: { ts: string }) => {
      const day = entry.ts.slice(0, 10);
      grouped.set(day, (grouped.get(day) ?? 0) + 1);
    });

    return Array.from(grouped.entries()).map(([day, views]) => ({ day, views }));
  },

  async listTopPaths(days, limit = 10) {
    const client = getClientOrThrow();
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days + 1);

    const result = await client
      .from("page_views")
      .select("path,ts")
      .gte("ts", since.toISOString());

    if (result.error) {
      throw result.error;
    }

    const grouped = new Map<string, number>();
    (result.data ?? []).forEach((entry: { path: string }) => {
      const normalizedPath = entry.path.split("?")[0] || entry.path;
      grouped.set(normalizedPath, (grouped.get(normalizedPath) ?? 0) + 1);
    });

    return Array.from(grouped.entries())
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  },

  async listTopProductPages(days, limit = 10) {
    const client = getClientOrThrow();
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days + 1);

    const viewsResult = await client
      .from("page_views")
      .select("product_id,ts")
      .gte("ts", since.toISOString())
      .not("product_id", "is", null);

    if (viewsResult.error) {
      throw viewsResult.error;
    }

    const grouped = new Map<string, number>();
    (viewsResult.data ?? []).forEach((entry: { product_id: string | null }) => {
      if (!entry.product_id) {
        return;
      }
      grouped.set(entry.product_id, (grouped.get(entry.product_id) ?? 0) + 1);
    });

    const ranked = Array.from(grouped.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    if (ranked.length === 0) {
      return [];
    }

    const productIds = ranked.map(([productId]) => productId);
    const productsResult = await client
      .from("products")
      .select("id,slug,name_ka")
      .in("id", productIds);

    if (productsResult.error) {
      throw productsResult.error;
    }

    const byId = new Map(
      (productsResult.data ?? []).map((product: { id: string; slug: string; name_ka: string }) => [product.id, product]),
    );

    return ranked
      .map(([productId, views]) => {
        const product = byId.get(productId);
        if (!product) {
          return null;
        }

        return {
          productId,
          slug: product.slug,
          name_ka: product.name_ka,
          views,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  },

  async listTrendingProducts(limit) {
    const client = getClientOrThrow();
    const pageViews = await client.from("page_views").select("product_id").not("product_id", "is", null);
    if (pageViews.error) {
      throw pageViews.error;
    }

    const viewMap = new Map<string, number>();
    (pageViews.data ?? []).forEach((entry: { product_id: string | null }) => {
      if (!entry.product_id) {
        return;
      }
      viewMap.set(entry.product_id, (viewMap.get(entry.product_id) ?? 0) + 1);
    });

    const top = Array.from(viewMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    if (top.length === 0) {
      return [];
    }

    const products = await client.from("products").select("id, slug, name_ka").in(
      "id",
      top.map(([id]) => id),
    );

    if (products.error) {
      throw products.error;
    }

    const byId = new Map((products.data ?? []).map((product) => [product.id, product]));

    return top
      .map(([productId, views]) => {
        const product = byId.get(productId);
        if (!product) {
          return null;
        }
        return {
          productId,
          slug: product.slug,
          name_ka: product.name_ka,
          views,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  },

  async getCounters() {
    const client = getClientOrThrow();
    const [productsCount, categoriesCount, paidOrders] = await Promise.all([
      client.from("products").select("id", { count: "exact", head: true }),
      client.from("categories").select("id", { count: "exact", head: true }),
      client.from("orders").select("total_gel", { count: "exact" }).in("status", PAID_ORDER_STATUSES),
    ]);

    if (productsCount.error) {
      throw productsCount.error;
    }
    if (categoriesCount.error) {
      throw categoriesCount.error;
    }
    if (paidOrders.error) {
      throw paidOrders.error;
    }

    const revenue = (paidOrders.data ?? []).reduce(
      (acc: number, order: { total_gel: number }) => acc + Number(order.total_gel),
      0,
    );

    return {
      products: productsCount.count ?? 0,
      categories: categoriesCount.count ?? 0,
      paidOrders: paidOrders.count ?? 0,
      totalRevenueGel: revenue,
    };
  },

  async log(level: AppLog["level"], message, context = {}) {
    const client = getClientOrThrow();
    const result = await client.from("app_logs").insert({
      level,
      message,
      context_json: context,
    });

    if (result.error) {
      throw result.error;
    }
  },

  async listRecentErrors(limit = 30) {
    const client = getClientOrThrow();
    const result = await client
      .from("app_logs")
      .select("*")
      .eq("level", "error")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      throw result.error;
    }

    return result.data ?? [];
  },

  async listProductsByIds(items) {
    const ids = items.map((item) => item.productId);
    const { products, categories, images, media } = await fetchAllProductsAndMeta();
    return enrichProducts(
      products.filter((product) => ids.includes(product.id)),
      categories,
      images,
      media,
    );
  },

  async getUserRole(userId, email): Promise<UserRole> {
    const client = getClientOrThrow();
    const profile = await client.from("profiles").select("role").eq("id", userId).maybeSingle();

    if (profile.error) {
      throw profile.error;
    }

    if (profile.data?.role === "admin") {
      return "admin";
    }

    if (email && adminEmailSet.has(email.toLowerCase())) {
      return "admin";
    }

    return "customer";
  },

  async getProfileByUserId(userId) {
    const client = getClientOrThrow();
    const result = await client.from("profiles").select("*").eq("id", userId).maybeSingle();

    if (result.error) {
      throw result.error;
    }

    return (result.data as Profile | null) ?? null;
  },

  async upsertProfile(userId, email, input) {
    if (!email) {
      throw new Error("Profile cannot be created without email");
    }

    const client = getClientOrThrow();
    const payload = {
      id: userId,
      email,
      full_name: input.full_name ?? null,
      phone: input.phone ?? null,
      location_text: input.location_text ?? null,
      updated_at: new Date().toISOString(),
    };

    const result = await client
      .from("profiles")
      .upsert(payload, { onConflict: "id" })
      .select("*")
      .single();

    if (result.error) {
      throw result.error;
    }

    return result.data as Profile;
  },

  async listStaticPages() {
    const client = getClientOrThrow();
    const result = await client.from("static_pages").select("*").order("slug", { ascending: true });

    if (result.error) {
      if (isMissingRelationError(result.error, "static_pages")) {
        return [];
      }
      throw result.error;
    }

    return ((result.data ?? []) as StaticPageRow[])
      .map((page) => normalizeManagedStaticPage(page))
      .filter((page): page is StaticPage => Boolean(page));
  },

  async getStaticPageBySlug(slug) {
    const client = getClientOrThrow();
    const result = await client.from("static_pages").select("*").eq("slug", slug).maybeSingle();

    if (result.error) {
      if (isMissingRelationError(result.error, "static_pages")) {
        return null;
      }
      throw result.error;
    }

    return result.data ? normalizeManagedStaticPage(result.data as StaticPageRow) : null;
  },

  async upsertStaticPage(input: UpsertStaticPageInput) {
    const client = getClientOrThrow();
    const result = await client
      .from("static_pages")
      .upsert(
        {
          slug: input.slug,
          title: input.title,
          content: input.content,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" },
      )
      .select("*")
      .single();

    if (result.error) {
      if (isMissingRelationError(result.error, "static_pages")) {
        throw new Error(
          "Static pages schema is missing. Run migration: supabase/migrations/202603300001_static_pages.sql",
        );
      }
      if (result.error.code === "42P10") {
        throw new Error(
          "Static pages slug index is missing. Run migration: supabase/migrations/202604010003_static_pages_slug_unique.sql",
        );
      }
      if (isConstraintViolationForStaticPages(result.error)) {
        throw new Error(
          "Static pages slug schema is outdated. Ensure the slug column allows only managed page slugs.",
        );
      }
      if (result.error.code === "23505") {
        throw new Error("მითითებული slug უკვე გამოიყენება.");
      }

      throw result.error;
    }

    return normalizeManagedStaticPage(result.data as StaticPageRow) as StaticPage;
  },

  async deleteStaticPage(slug) {
    const client = getClientOrThrow();
    const result = await client.from("static_pages").delete().eq("slug", slug);

    if (result.error) {
      if (isMissingRelationError(result.error, "static_pages")) {
        throw new Error(
          "Static pages schema is missing. Run migration: supabase/migrations/202603300001_static_pages.sql",
        );
      }
      throw result.error;
    }
  },

  async getReviewByOrderId(orderId) {
    const client = getClientOrThrow();
    const result = await client.from("reviews").select("*").eq("order_id", orderId).maybeSingle();

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        return null;
      }
      throw result.error;
    }

    return (result.data as Review | null) ?? null;
  },

  async createReview(input) {
    const client = getClientOrThrow();
    const result = await client
      .from("reviews")
      .insert({
        order_id: input.orderId,
        user_id: input.userId,
        rating: input.rating,
        body: input.body,
      })
      .select("*")
      .single();

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        throw new Error(
          "Reviews schema is missing. Run migration: supabase/migrations/202603090001_master_schema.sql",
        );
      }
      throw result.error;
    }

    return result.data as Review;
  },

  async listReviewsByUser(userId) {
    const client = getClientOrThrow();
    const result = await client
      .from("reviews")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        return [];
      }
      throw result.error;
    }

    return (result.data ?? []) as Review[];
  },

  async listPublishedReviews(limit?: number) {
    const client = getClientOrThrow();
    let query = client
      .from("reviews")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (typeof limit === "number") {
      query = query.limit(limit);
    }

    const result = await query;

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        return [];
      }
      throw result.error;
    }

    return mapReviewsWithAuthors((result.data ?? []) as Review[]);
  },

  async listRecentReviews(limit = 100) {
    const client = getClientOrThrow();
    const result = await client
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        return [];
      }
      throw result.error;
    }

    return mapReviewsWithAuthors((result.data ?? []) as Review[]);
  },

  async updateReviewModeration(reviewId, input) {
    const client = getClientOrThrow();
    const payload: Record<string, unknown> = {};

    if (input.is_published !== undefined) {
      payload.is_published = input.is_published;
    }
    if (input.admin_note !== undefined) {
      payload.admin_note = input.admin_note;
    }
    if (input.body !== undefined) {
      payload.body = input.body;
    }
    if (input.rating !== undefined) {
      payload.rating = input.rating;
    }

    if (Object.keys(payload).length === 0) {
      const existing = await client.from("reviews").select("*").eq("id", reviewId).maybeSingle();
      if (existing.error) {
        if (isMissingRelationError(existing.error, "reviews")) {
          throw new Error(
            "Reviews schema is missing. Run migration: supabase/migrations/202603090001_master_schema.sql",
          );
        }
        throw existing.error;
      }
      return (existing.data as Review | null) ?? null;
    }

    const result = await client
      .from("reviews")
      .update(payload)
      .eq("id", reviewId)
      .select("*")
      .maybeSingle();

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        throw new Error(
          "Reviews schema is missing. Run migration: supabase/migrations/202603090001_master_schema.sql",
        );
      }
      throw result.error;
    }

    return (result.data as Review | null) ?? null;
  },

  async deleteReview(reviewId) {
    const client = getClientOrThrow();
    const result = await client.from("reviews").delete().eq("id", reviewId);

    if (result.error) {
      if (isMissingRelationError(result.error, "reviews")) {
        throw new Error(
          "Reviews schema is missing. Run migration: supabase/migrations/202603090001_master_schema.sql",
        );
      }
      throw result.error;
    }
  },
};
