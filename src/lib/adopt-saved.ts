import type { FieldValues, Path, PathValue, UseFormReturn } from "react-hook-form";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Takes the server's values `next` as the form's saved values, except in the fields edited since
 * `from` (a copy of the form when it was sent, or what was last saved): those keep what was typed and
 * count as unsaved. `form.reset(next)` alone would erase what was typed while a save was on its way.
 */
export function adoptSaved<T extends FieldValues>(form: UseFormReturn<T>, next: T, from: T): void {
  const now = structuredClone(form.getValues());
  form.reset(next, { keepValues: true, keepErrors: true });
  for (const key of Object.keys(next) as Path<T>[]) {
    const value = same(now[key], from[key]) ? next[key] : now[key];
    form.setValue(key, value as PathValue<T, Path<T>>, { shouldDirty: true });
  }
}
