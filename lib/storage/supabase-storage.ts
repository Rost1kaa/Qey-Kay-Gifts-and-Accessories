import { randomUUID } from "node:crypto";

import { createSupabaseAdminClient } from "@/lib/supabaseAdmin";
import type { StorageAdapter } from "@/lib/storage/types";

export class SupabaseStorageAdapter implements StorageAdapter {
  private readonly bucket = "product-images";
  private bucketReady = false;

  private async ensureBucket() {
    if (this.bucketReady) {
      return;
    }

    const client = createSupabaseAdminClient();
    const listResult = await client.storage.listBuckets();

    if (listResult.error) {
      throw new Error(`Storage bucket list error: ${listResult.error.message}`);
    }

    const exists = (listResult.data ?? []).some((bucket) => bucket.name === this.bucket);
    if (!exists) {
      const createResult = await client.storage.createBucket(this.bucket, {
        public: true,
        fileSizeLimit: 5 * 1024 * 1024,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      });

      if (createResult.error) {
        throw new Error(
          `Bucket "${this.bucket}" does not exist. Create it in Supabase Storage. Details: ${createResult.error.message}`,
        );
      }
    }

    this.bucketReady = true;
  }

  async uploadProductImage(options: {
    extension: string;
    contentType: string;
    body: Buffer;
  }) {
    await this.ensureBucket();

    const client = createSupabaseAdminClient();

    const now = new Date();
    const year = now.getUTCFullYear().toString();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const objectPath = `products/${year}/${month}/${randomUUID()}.${options.extension}`;

    const upload = await client.storage
      .from(this.bucket)
      .upload(objectPath, options.body, { contentType: options.contentType, upsert: false });

    if (upload.error) {
      throw upload.error;
    }

    const publicUrl = client.storage.from(this.bucket).getPublicUrl(objectPath).data.publicUrl;
    return {
      path: objectPath,
      publicUrl,
    };
  }
}
