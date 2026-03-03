export function getDiscountedPrice(priceGel: number, salePercent: number | null, isSale: boolean) {
  if (!isSale || !salePercent) {
    return null;
  }

  const discount = (priceGel * salePercent) / 100;
  return Math.max(priceGel - discount, 0);
}
