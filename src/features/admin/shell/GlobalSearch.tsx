"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LoaderCircle, Search, X } from "lucide-react";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Thumb } from "@/components/admin/Thumb";
import { tones } from "@/components/admin/tones";
import { OPEN_SEARCH_EVENT } from "./search-event";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { clientGet } from "@/lib/api/client";
import type { ListResponse } from "@/lib/api/types";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";
import type { Ability } from "@/features/admin/auth/session";
import { visibleNav } from "@/features/admin/nav";

type Schemas = components["schemas"];
type Order = Schemas["AdminOrderListItem"];
type Product = Schemas["AdminProductListItem"];
type Customer = Schemas["AdminCustomerListItem"];

/** Results per group: enough to find the one you want, the rest is one click away in the list. */
const PER_GROUP = 4;

/**
 * Search the whole panel from the top bar of every page (owner's request; Ctrl+K or "/" focuses
 * it): the sections by name, plus orders
 * (number, customer name or phone), products (name, model or barcode) and customers (name, email or
 * phone), each with the API's own list search. Only the groups the admin has the ability for are
 * asked (SRS §6.1). Each group ends with "all results" opening its list with the same search.
 */
export function GlobalSearch({ abilities }: { abilities: Ability[] }) {
  const t = useTranslations("Search");
  const tNav = useTranslations("Nav");
  const router = useRouter();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Ctrl+K (or Cmd+K), or "/" outside a field, jumps to the search from anywhere in the panel.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]");
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    // The "not found" page's search box asks for the same search.
    const onOpen = () => {
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const q = useDebouncedValue(text.trim(), 250);
  const ready = q.length >= 2;

  const can = (ability: Ability) => abilities.includes(ability);
  const orders = useListSearch<Order>("/orders", q, can("orders.manage") && ready);
  const products = useListSearch<Product>("/products", q, can("products.manage") && ready);
  const customers = useListSearch<Customer>("/customers", q, can("customers.view") && ready);

  const needle = text.trim().toLowerCase();
  const sections = needle
    ? visibleNav(abilities).filter((item) => tNav(item.key).toLowerCase().includes(needle))
    : [];
  const loading = ready && (orders.isFetching || products.isFetching || customers.isFetching);
  const found = sections.length + (orders.data?.length ?? 0) + (products.data?.length ?? 0) + (customers.data?.length ?? 0);
  const showPanel = open && needle.length > 0;

  function close() {
    setOpen(false);
  }

  return (
    <div
      ref={box}
      className="relative"
      // Closes when the focus leaves the box (a click outside, Tab away), not when it moves inside it.
      onBlur={(event) => {
        if (!box.current?.contains(event.relatedTarget as Node | null)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setText("");
          close();
        }
      }}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          // Enter opens the first thing found.
          const first = box.current?.querySelector<HTMLAnchorElement>(`#${CSS.escape(listId)} a[data-result]`);
          if (first) router.push(first.getAttribute("href") ?? "/admin");
        }}
      >
        <label className="relative block">
          <span className="sr-only">{t("label")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            ref={input}
            type="search"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder={t("placeholder")}
            autoComplete="off"
            enterKeyHint="search"
            aria-controls={listId}
            className="h-10 w-full rounded-lg border border-line bg-page ps-10 pe-10 text-base md:text-sm transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
          />
          {loading ? (
            <LoaderCircle className="absolute end-3 top-1/2 size-5 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
          ) : text ? (
            <button
              type="button"
              onClick={() => setText("")}
              aria-label={t("clear")}
              className="absolute end-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4.5" aria-hidden />
            </button>
          ) : null}
        </label>
      </form>

      {showPanel ? (
        <div
          id={listId}
          className="animate-rise absolute inset-x-0 top-full z-50 mt-2 max-h-[min(75vh,34rem)] overflow-y-auto rounded-xl border border-line bg-card p-2 shadow-lg"
        >
          {!ready && sections.length === 0 ? <p className="px-3 py-4 text-sm text-soft-foreground">{t("typeMore")}</p> : null}

          {sections.length ? (
            <Group title={t("sections")}>
              {sections.map((item) => (
                <Row key={item.key} href={item.href} onPick={close}>
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tones[item.section].soft)}>
                    <item.icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="font-medium">{tNav(item.key)}</span>
                </Row>
              ))}
            </Group>
          ) : null}

          {orders.data?.length ? (
            <Group title={t("orders")} all={`/admin/orders?q=${encodeURIComponent(q)}`} allLabel={t("all")} onPick={close}>
              {orders.data.map((order) => (
                <Row key={order.id} href={`/admin/orders/${order.id}`} onPick={close}>
                  <bdi dir="ltr" className="text-sm font-semibold text-primary tabular-nums">
                    {order.number}
                  </bdi>
                  <span className="min-w-0 flex-1 truncate">{order.customer_name}</span>
                  <OrderStatusBadge status={order.status} />
                </Row>
              ))}
            </Group>
          ) : null}

          {products.data?.length ? (
            <Group title={t("products")} all={`/admin/products?q=${encodeURIComponent(q)}`} allLabel={t("all")} onPick={close}>
              {products.data.map((product) => (
                <Row key={product.id} href={`/admin/products/${product.id}`} onPick={close}>
                  <Thumb src={product.image?.sm} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{product.name_ar}</span>
                    <span className="block truncate text-xs text-soft-foreground">{product.category.name_ar}</span>
                  </span>
                </Row>
              ))}
            </Group>
          ) : null}

          {customers.data?.length ? (
            <Group title={t("customers")} all={`/admin/customers?q=${encodeURIComponent(q)}`} allLabel={t("all")} onPick={close}>
              {customers.data.map((customer) => (
                <Row key={customer.id} href={`/admin/customers/${customer.id}`} onPick={close}>
                  <InitialAvatar name={customer.name} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{customer.name}</span>
                    <bdi dir="ltr" className="block truncate text-xs text-soft-foreground">
                      {customer.phone ?? customer.email}
                    </bdi>
                  </span>
                  {customer.type === "trader" ? <span className="text-xs font-semibold text-success">{t("trader")}</span> : null}
                </Row>
              ))}
            </Group>
          ) : null}

          {ready && !loading && found === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-soft-foreground">{t("none", { q: text.trim() })}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** One admin list's own search (`?q=`), first results only. Off while the text is too short or without the ability. */
function useListSearch<T>(path: string, q: string, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "global-search", path, q],
    enabled,
    staleTime: 30_000,
    queryFn: async () => (await clientGet<ListResponse<T>>({ bff: "/api/admin", path, query: { q, per_page: PER_GROUP } })).data,
  });
}

function Group({
  title,
  all,
  allLabel,
  onPick,
  children,
}: {
  title: string;
  all?: string;
  allLabel?: string;
  onPick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="py-1">
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <p className="text-xs font-semibold text-soft-foreground">{title}</p>
        {all ? (
          <Link href={all} onClick={onPick} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            {allLabel}
            <ArrowLeft className="size-3.5" aria-hidden />
          </Link>
        ) : null}
      </div>
      <ul>{children}</ul>
    </section>
  );
}

function Row({ href, onPick, children }: { href: string; onPick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        onClick={onPick}
        data-result
        className="flex min-h-12 items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150 hover:bg-row-hover focus-visible:bg-row-hover focus-visible:outline-none"
      >
        {children}
      </Link>
    </li>
  );
}
