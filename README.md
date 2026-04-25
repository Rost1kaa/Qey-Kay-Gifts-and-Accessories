# Qey - საჩუქრები და აქსესუარები

## ქართული
`Qey` არის Next.js + TypeScript-ზე აწყობილი თანამედროვე e-commerce პლატფორმა Georgian UI-ით.

### ტექნოლოგიები
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- React Hook Form + Zod
- Supabase (Postgres, Auth, RLS)
- UniPAY Hosted Checkout (Webhook verification + idempotency)

### სწრაფი გაშვება
1. დამოკიდებულებები:
```bash
npm install
```
2. გარემო ცვლადები:
```bash
cp .env.example .env.local
```
3. პროექტის გაშვება:
```bash
npm run dev
```

### პროექტის ჩონჩხი
```text
.
├─ app/
│  ├─ admin/
│  ├─ api/
│  ├─ auth/
│  ├─ cart/
│  ├─ category/
│  ├─ checkout/
│  ├─ dashboard/
│  ├─ modern-tech/
│  ├─ products/
│  ├─ profile/
│  ├─ wishlist/
│  ├─ globals.css
│  ├─ layout.tsx
│  └─ page.tsx
├─ components/
│  ├─ admin/
│  ├─ auth/
│  ├─ cart/
│  ├─ layout/
│  ├─ products/
│  └─ ui/
├─ docs/
├─ lib/
├─ public/images/
├─ supabase/
│  ├─ migrations/
│  └─ seed.sql
├─ .env.example
└─ README.md
```

### Schema Visualizer (ERD)
```mermaid
erDiagram
  CATEGORIES {
    uuid id PK
    text name_ka
    text slug
    uuid parent_id FK
  }

  PRODUCTS {
    uuid id PK
    text name_ka
    text slug
    text description_ka
    numeric price_gel
    uuid category_id FK
    uuid subcategory_id FK
    boolean featured
    int stock
    timestamptz created_at
  }

  PRODUCT_IMAGES {
    uuid id PK
    uuid product_id FK
    text url
    int sort_order
  }

  ORDERS {
    uuid id PK
    uuid user_id
    numeric total_gel
    text status
    text payment_provider
    text payment_intent_id
    timestamptz created_at
  }

  ORDER_ITEMS {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    int qty
    numeric unit_price_gel
  }

  PAGE_VIEWS {
    uuid id PK
    text path
    uuid product_id FK
    uuid user_id
    text anon_id
    timestamptz ts
  }

  PAYMENT_EVENTS {
    uuid id PK
    text provider
    text event_id UK
    jsonb payload_json
    timestamptz created_at
  }

  CATEGORIES ||--o{ CATEGORIES : parent_of
  CATEGORIES ||--o{ PRODUCTS : has_products
  CATEGORIES ||--o{ PRODUCTS : has_subcategory_products
  PRODUCTS ||--o{ PRODUCT_IMAGES : has_images
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : ordered_as
  PRODUCTS ||--o{ PAGE_VIEWS : viewed_as_product
```

### დოკუმენტაცია
- `docs/ASSUMPTIONS.md`
- `docs/LOCAL_DEV.md`
- `docs/PAYMENTS_UNIPAY.md`
- `docs/ANALYTICS.md`
- `docs/SECURITY.md`
- `docs/UPLOADS.md`
- `docs/PRODUCTION_ENV.md`

---

## English
`Qey` is a modern Georgian-first e-commerce platform built with Next.js + TypeScript.

### Stack
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- React Hook Form + Zod
- Supabase (Postgres, Auth, RLS)
- UniPAY Hosted Checkout (Webhook verification + idempotency)

### Quick Start
1. Install dependencies:
```bash
npm install
```
2. Configure environment:
```bash
cp .env.example .env.local
```
3. Start development server:
```bash
npm run dev
```

### Project Skeleton
See the structure section above (`პროექტის ჩონჩხი`).

### Schema Visualizer
See the `Schema Visualizer (ERD)` section above.
# Qey-Website
# Qey--------
# Qey-Kay-Gifts-and-Accessories
