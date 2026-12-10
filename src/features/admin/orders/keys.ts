export const orderKeys = {
  receiptUrl: (orderId: number, receiptId: number) => ["admin", "orders", orderId, "receipts", receiptId, "url"] as const,
};
