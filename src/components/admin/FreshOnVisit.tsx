"use client";

import { Fragment, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * Starts its children fresh on every visit by link or push, while browser back/forward still
 * restores them. With Cache Components, Next keeps recent pages hidden instead of unmounting them,
 * so a "new item" form would otherwise come back filled with what was typed last time.
 * `bfcacheId` changes only on a fresh push/replace of the route segment.
 */
export function FreshOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
