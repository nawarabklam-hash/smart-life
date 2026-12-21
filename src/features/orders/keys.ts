/** Query keys of the orders feature. */
export const orderKeys = {
  all: ["orders"] as const,
  list: (locale: string) => ["orders", "list", locale] as const,
  detail: (locale: string, number: string) => ["orders", "detail", locale, number] as const,
  receipt: (number: string, id: number) => ["orders", "receipt", number, id] as const,
};
