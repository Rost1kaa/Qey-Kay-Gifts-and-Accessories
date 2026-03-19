export function normalizeStock(stock: number | string | null | undefined) {
  const parsed = Number(stock);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isSoldOut(stock: number | string | null | undefined) {
  return normalizeStock(stock) <= 0;
}

export function getStockValidationMessage(stock: number | string | null | undefined, requestedQty: number) {
  const normalizedStock = normalizeStock(stock);

  if (normalizedStock <= 0) {
    return "პროდუქტი აღარ არის ხელმისაწვდომი";
  }

  if (normalizedStock < requestedQty) {
    return "მარაგი აღარ არის საკმარისი";
  }

  return null;
}
