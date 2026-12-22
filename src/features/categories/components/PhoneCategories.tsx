"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CategoryBrowser, CategoryBrowserSkeleton } from "@/components/layout/CategoryBrowser";
import type { CategoryNode } from "@/lib/api/types";

/**
 * Phones (owner's categories spec): the browser fills the screen under the page's top bar, and the
 * column scrolls on its own between that bar (6.75rem) and the bottom bar (4rem). The selected main
 * category lives in the URL (`?c=slug`, replaced, not a new history step); a missing or unknown slug
 * selects the first one. Reading the URL waits inside <Suspense> (Cache Components): until then the
 * first one is shown selected.
 */
const column = "sticky top-27 h-[calc(100dvh-10.75rem-env(safe-area-inset-bottom,0px))]";

export function PhoneCategories({ categories }: { categories: CategoryNode[] }) {
  return (
    <Suspense fallback={<Browser categories={categories} slug={null} />}>
      <FromUrl categories={categories} />
    </Suspense>
  );
}

function FromUrl({ categories }: { categories: CategoryNode[] }) {
  return <Browser categories={categories} slug={useSearchParams().get("c")} />;
}

function Browser({ categories, slug }: { categories: CategoryNode[]; slug: string | null }) {
  const selected = categories.find((category) => category.slug === slug) ?? categories[0];
  const select = (category: CategoryNode) => {
    const url = new URL(window.location.href);
    url.searchParams.set("c", category.slug);
    // Next keeps useSearchParams in step with the native History API.
    window.history.replaceState(null, "", url);
  };
  return <CategoryBrowser categories={categories} selected={selected} onSelect={select} columnClassName={column} />;
}

export function PhoneCategoriesSkeleton() {
  return <CategoryBrowserSkeleton columnClassName={column} />;
}
