import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { StorageAdapter } from "@/lib/storage/types";

export class SupabaseStorageAdapter implements StorageAdapter {
  private readonly bucket = "product-images";

  async uploadProductImage(options: {
    filename: string;
    contentType: string;
    body: Buffer;
  }) {
    const client = createSupabaseAdminClient();
    if (!client) {
      throw new Error("Supabase admin client is not configured");
    }

    const objectPath = `products/${Date.now()}-${options.filename.replace(/[^a-zA-Z0-9.-]/g, "-")}`;
    const upload = await client.storage
      .from(this.bucket)
      .upload(objectPath, options.body, { contentType: options.contentType });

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
