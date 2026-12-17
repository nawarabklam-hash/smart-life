/** Query keys of the account feature. */
export const accountKeys = {
  districts: (locale: string, governorateId: number | undefined) => ["districts", locale, governorateId] as const,
};
