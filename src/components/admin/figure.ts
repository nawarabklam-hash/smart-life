/**
 * A figure shown over a list (StatCard): null when it cannot be read, which shows "—", so one failed
 * count never takes the whole list down with it.
 */
export const figure = (count: Promise<number>): Promise<number | null> => count.catch(() => null);
