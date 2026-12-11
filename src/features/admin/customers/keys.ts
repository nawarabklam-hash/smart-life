/** Query keys of the customers feature. */
export const customerKeys = {
  districts: (governorateId: number | undefined) => ["admin", "districts", governorateId] as const,
};
