# UPLOADS

## Current Mode
- Product images and videos are uploaded directly to **Cloudflare R2**.
- Endpoints:
  - `POST /api/uploads/image`
  - `POST /api/uploads/video`
- Response:
  - `{ "url": "<cdn_url>", "key": "<r2_object_key>" }`

## Object Key Strategy
- Product images: `products/<productId-or-draft>/<timestamp>-<slug>.jpg|png|webp`
- Product videos: `videos/<productId-or-draft>/<timestamp>-<slug>.mp4`
- Hero images: `hero/<name>.jpg|png|webp`
- Logos: `logos/<name>.jpg|png|webp`

## Validation
- Image types: `image/jpeg`, `image/png`, `image/webp`
- Video types: `video/mp4`
- Image max size: `5MB`
- Video max size: `60MB`
- Upload endpoints are admin-only.

## Required Env
- `NEXT_PUBLIC_MEDIA_URL`
- `R2_ACCOUNT_ID`
- `R2_BUCKET`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`

## Runtime Notes
- Uploads do not depend on local filesystem.
- Media delivery URL is always based on `NEXT_PUBLIC_MEDIA_URL`.
- Legacy Cloudinary URLs still render for backward compatibility.

## Manual DB Cleanup (Legacy URLs)
Use these checks to find old rows that should be migrated to R2/CDN:

```sql
-- product_media old Cloudinary/local
select id, product_id, url
from public.product_media
where url ilike '%res.cloudinary.com%'
   or url like '/%';

-- product_images old Cloudinary/local
select id, product_id, url
from public.product_images
where url ilike '%res.cloudinary.com%'
   or url like '/%';
```
