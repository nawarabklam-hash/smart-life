/** Query keys of the locations data (store). */
export const locationKeys = {
  districts: (locale: string, governorateId: number | undefined) => ["districts", locale, governorateId] as const,
};
