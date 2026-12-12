/** Query keys of the banners feature. */
export const bannerKeys = {
  productSearch: (q: string) => ["admin", "banners", "product-search", q] as const,
};
