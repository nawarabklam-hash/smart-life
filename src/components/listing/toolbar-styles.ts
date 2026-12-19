/** The phone toolbar's two buttons (owner's spec): half the width each, 40px pills with a light border. */
export const toolbarButton =
  "inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-control-border bg-surface px-3 text-sm font-semibold text-fg transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** The product grid (owner's spec): 2 a row on phones, 3 from 768px, 4 from 1024px, 5 from 1280px. */
export const productGrid = "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-5";
