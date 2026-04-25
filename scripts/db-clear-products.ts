import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";

loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase env. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
}

const client = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function clearProducts() {
  const productsResult = await client.from("products").select("id");
  if (productsResult.error) {
    throw productsResult.error;
  }

  const productIds = (productsResult.data ?? []).map((entry) => entry.id);
  if (productIds.length === 0) {
    console.log("No products found. Nothing to clear.");
    return;
  }

  const orderItemsDelete = await client.from("order_items").delete().in("product_id", productIds);
  if (orderItemsDelete.error) {
    throw orderItemsDelete.error;
  }

  const imagesDelete = await client.from("product_images").delete().in("product_id", productIds);
  if (imagesDelete.error) {
    throw imagesDelete.error;
  }

  const productsDelete = await client.from("products").delete().in("id", productIds);
  if (productsDelete.error) {
    throw productsDelete.error;
  }

  console.log(`Deleted ${productIds.length} products and related product_images/order_items.`);
}

clearProducts().catch((error) => {
  console.error("db:clear-products failed");
  console.error(error);
  process.exit(1);
});
