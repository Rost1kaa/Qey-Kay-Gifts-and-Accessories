import { z } from "zod";

const imageUrlSchema = z.string().refine((value) => value.startsWith("/") || /^https?:\/\//i.test(value), {
  message: "Invalid image URL",
});

export const checkoutCreateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .min(1),
  anonId: z.string().min(3).max(64).optional(),
});

export const revalidateSchema = z.object({
  productId: z.string().uuid().optional(),
  productSlug: z.string().optional(),
  categorySlug: z.string().optional(),
  path: z.string().optional(),
});

export const productCreateSchema = z.object({
  name_ka: z.string().min(2),
  slug: z.string().min(2),
  description_ka: z.string().min(10),
  price_gel: z.number().positive(),
  category_id: z.string().uuid(),
  subcategory_id: z.string().uuid().nullable().optional(),
  featured: z.boolean(),
  stock: z.number().int().min(0),
  image_url: imageUrlSchema.optional(),
});

export const productUpdateSchema = productCreateSchema.partial();

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const signupSchema = loginSchema.extend({
  fullName: z.string().min(2).max(120).optional(),
});
