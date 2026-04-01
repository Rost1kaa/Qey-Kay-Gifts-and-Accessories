import { z } from "zod";

import { getStaticPagePathValidationError, normalizeStaticPagePath, STATIC_PAGE_SLUGS } from "@/lib/static-pages";

const imageUrlSchema = z.string().refine((value) => value.startsWith("/") || /^https?:\/\//i.test(value), {
  message: "სურათის URL არასწორია.",
});

const productMediaInputSchema = z.object({
  url: z.string().min(1),
  type: z.enum(["image", "video"]),
  position: z.number().int().min(1),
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
  customer: z.object({
    full_name: z.string().trim().min(2, "სახელი სავალდებულოა."),
    phone: z
      .string()
      .trim()
      .min(9, "ტელეფონის ნომერი სავალდებულოა.")
      .regex(/^[0-9+()\-\s]+$/, "ტელეფონის ფორმატი არასწორია."),
    country: z.literal("საქართველო"),
    city: z.string().trim().min(2, "ქალაქი სავალდებულოა."),
    address_line1: z.string().trim().min(4, "მისამართი სავალდებულოა."),
    address_line2: z.string().trim().max(200).optional().or(z.literal("")),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
  }),
});

export const adminOrderUpdateSchema = z.object({
  fulfillment: z.enum(["new", "packing", "shipped", "delivered", "canceled"]).optional(),
  admin_note: z.string().trim().max(500).nullable().optional(),
});

export const revalidateSchema = z.object({
  productId: z.string().uuid().optional(),
  productSlug: z.string().optional(),
  categorySlug: z.string().optional(),
  path: z.string().optional(),
});

const productBaseSchema = z.object({
  name_ka: z.string().min(2),
  slug: z.string().min(2).optional(),
  description_ka: z.string().min(10),
  price_gel: z.number().positive(),
  category_id: z.string().uuid(),
  subcategory_id: z.string().uuid().nullable().optional(),
  featured: z.boolean(),
  is_new: z.boolean().default(false),
  is_sale: z.boolean().default(false),
  sale_percent: z.number().int().min(1).max(90).nullable().optional(),
  stock: z.number().int().min(0),
  image_url: imageUrlSchema.optional(),
  media: z.array(productMediaInputSchema).max(40).optional(),
});

export const productCreateSchema = productBaseSchema.superRefine((value, ctx) => {
  if (value.is_sale && !value.sale_percent) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "ფასდაკლების პროცენტი სავალდებულოა.",
      path: ["sale_percent"],
    });
  }
});

export const productUpdateSchema = productBaseSchema.partial().superRefine((value, ctx) => {
  if (value.is_sale === true && !value.sale_percent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ფასდაკლების პროცენტი სავალდებულოა.",
        path: ["sale_percent"],
      });
  }
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const signupSchema = loginSchema.extend({
  firstName: z.string().trim().min(2, "სახელი სავალდებულოა.").max(60),
  lastName: z.string().trim().min(2, "გვარი სავალდებულოა.").max(60),
});

export const staticPageUpsertSchema = z
  .object({
    slug: z.enum(STATIC_PAGE_SLUGS),
    title: z.string().trim().min(2, "სათაური სავალდებულოა.").max(160),
    path: z.string().trim().min(2, "საჯარო მისამართი სავალდებულოა.").max(160).transform(normalizeStaticPagePath),
    content: z.string().trim().max(20000),
  })
  .superRefine((value, ctx) => {
    const pathError = getStaticPagePathValidationError(value.slug, value.path);

    if (pathError) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["path"],
        message: pathError,
      });
    }
  });

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120).nullable().optional(),
  phone: z.string().trim().min(6).max(32).nullable().optional(),
  location_text: z.string().trim().min(2).max(160).nullable().optional(),
  email: z.string().email().optional(),
});

export const passwordUpdateSchema = z
  .object({
    currentPassword: z.string().min(6),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "პაროლები არ ემთხვევა.",
    path: ["confirmPassword"],
  });

export const reviewCreateSchema = z.object({
  orderId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(8).max(1000),
});

export const reviewModerationSchema = z.object({
  is_published: z.boolean().optional(),
  admin_note: z.string().trim().max(500).nullable().optional(),
  body: z.string().trim().min(8).max(1000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
});

export const contactFormSchema = z.object({
  firstName: z.string().trim().min(2, "სახელი სავალდებულოა."),
  lastName: z.string().trim().min(2, "გვარი სავალდებულოა."),
  email: z.string().trim().email("ელფოსტა არასწორია."),
  message: z.string().trim().min(8, "ტექსტი სავალდებულოა.").max(2000, "ტექსტი ძალიან გრძელია."),
});
