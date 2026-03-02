# UPLOADS

## Current storage mode
- Product image uploads use host disk storage.
- Upload endpoint: `POST /api/uploads/image`
- Saved path format: `public/uploads/yyyy/mm/<unique>.<ext>`
- Returned URL format: `/uploads/yyyy/mm/<filename>`

## Validation
- Accepted types: `image/jpeg`, `image/png`, `image/webp`
- Max file size: `5MB`
- Endpoint is admin-protected.

## Integration flow
1. Admin selects file in product create/edit form.
2. Client uploads file to `/api/uploads/image`.
3. API returns `{ url }`.
4. Form saves `image_url` into product payload.
5. URL is stored in `product_images.url` in Supabase.

## Deployment note
- Host-disk storage works only when deployment environment has persistent disk.
- Vercel server filesystem is ephemeral; uploaded files are not durable there.
- For Vercel or serverless environments, migrate uploads to object storage (S3-compatible or Supabase Storage).
