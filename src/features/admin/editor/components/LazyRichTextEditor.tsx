"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { RichTextEditor } from "./RichTextEditor";

/**
 * The rich text field, downloaded apart from the page: the editor library is the heaviest part of the
 * admin, and the other fields should not wait for it. The placeholder has the editor's size.
 */
export const LazyRichTextEditor = dynamic<ComponentProps<typeof RichTextEditor>>(() => import("./RichTextEditor").then((module) => module.RichTextEditor), {
  ssr: false,
  loading: () => (
    <div className="overflow-hidden rounded-lg bg-background ring-1 ring-input" aria-hidden>
      <div className="h-11 border-b bg-muted/40" />
      <div className="min-h-64" />
    </div>
  ),
});
