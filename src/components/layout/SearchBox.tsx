"use client";

import { Search, X } from "lucide-react";
import Form from "next/form";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { BarcodeSearch } from "@/features/search/components/BarcodeSearch";
import { useSearchSuggestions } from "@/features/search/hooks";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** `whatsapp`: the store's chat link, for the barcode window's "ask the store". */
type Props = { locale: AppLocale; size: "mobile" | "desktop"; whatsapp: string | null };

export function SearchBox(props: Props) {
  return (
    <Suspense fallback={<SearchField {...props} />}>
      <CurrentSearch {...props} />
    </Suspense>
  );
}

/** The header persists across routes. Restore the query on Back, and clear it on a fresh search. */
function CurrentSearch(props: Props) {
  const path = usePathname();
  const params = useSearchParams();
  const query = path === links.search() ? params.get("q") ?? "" : "";
  return <SearchField key={`${path}:${query}`} {...props} initialText={query} />;
}

/**
 * Suggestions enhance the regular GET form. Enter still searches unless an option is selected.
 * The X empties the box for another word and stays on the page (owner, 2026-12-28).
 * Beside the box, the barcode search (SRS §2.7).
 */
function SearchField({ locale, size, whatsapp, initialText = "" }: Props & { initialText?: string }) {
  const t = useTranslations("Shell.search");
  const product = useTranslations("Product");
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const items = useSearchSuggestions(locale, text, open);
  const expanded = open && items.length > 0;
  const desktop = size === "desktop";

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function finish() {
    input.current?.blur();
    close();
  }

  function clear() {
    setText("");
    close();
    input.current?.focus();
  }

  /** An empty box has nothing to search: stay in it, without the browser's own message (in its language, not ours). */
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // The box itself, not the state: text typed before the page is interactive counts too.
    if (input.current?.value.trim()) return finish();
    event.preventDefault();
    input.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      setOpen(true);
      if (!expanded) return;
      event.preventDefault();
      const last = items.length - 1;
      const next = event.key === "ArrowDown" ? (active + 1) % items.length : active <= 0 ? last : active - 1;
      setActive(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && expanded && items[active]) {
      event.preventDefault();
      list.current?.querySelectorAll("a")[active]?.click();
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Form action={`/${locale}${links.search()}`} role="search" className="relative min-w-0 flex-1" onSubmit={onSubmit}>
        {!desktop && <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" aria-hidden />}
        <input
          ref={input}
          type="search"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? id : undefined}
          aria-activedescendant={expanded && items[active] ? `${id}-${active}` : undefined}
          aria-label={t("label")}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
          name="q"
          maxLength={100}
          enterKeyHint="search"
          placeholder={desktop ? t("placeholderLong") : t("placeholder")}
          className={cn(
            "w-full rounded-full border-[1.5px] border-field-border bg-surface text-base text-fg placeholder:text-fg-muted hover:border-control-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border [&::-webkit-search-cancel-button]:hidden",
            desktop ? "h-10 ps-4 pe-30" : "h-11 ps-12 pe-12",
          )}
        />
        {text && (
          <button
            type="button"
            // Keep the focus in the box: on phones the keyboard would close and open again.
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
            aria-label={t("clear")}
            className={cn(
              "absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              desktop ? "end-22 size-8" : "end-0 size-11",
            )}
          >
            <X className="size-4.5" aria-hidden />
          </button>
        )}
        {desktop && (
          <button
            type="submit"
            className="absolute end-1 top-1/2 h-8 -translate-y-1/2 rounded-full bg-primary px-4 text-sm font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t("submit")}
          </button>
        )}
        {expanded && (
          <div
            id={id}
            ref={list}
            role="listbox"
            aria-label={t("suggestions")}
            onMouseDown={(event) => event.preventDefault()}
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(60dvh,28rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-1.5 shadow-lg"
          >
            {items.map((item, index) => (
              <Link
                key={item.id}
                id={`${id}-${index}`}
                href={links.product(item.slug)}
                prefetch={false}
                role="option"
                aria-selected={index === active}
                tabIndex={-1}
                onClick={finish}
                className="flex items-center gap-3 rounded-xl px-2 py-2 text-start hover:bg-surface-muted aria-selected:bg-brand-soft aria-selected:text-primary-on-soft"
              >
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-muted">
                  {item.image ? <ApiImage image={item.image} alt="" sizes="44px" className="size-full object-contain" /> : <Search aria-hidden className="size-4 text-fg-muted" />}
                </span>
                <span className="min-w-0">
                  <bdi className="block truncate text-sm font-semibold">{item.name}</bdi>
                  {item.is_available ? (
                    <SypPrice value={item.price_syp} short className="text-xs" />
                  ) : (
                    <span className="text-xs text-danger">{product(item.coming_soon ? "unavailableBackSoon" : "unavailable")}</span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Form>
      <BarcodeSearch locale={locale} whatsapp={whatsapp} searchInput={input} className={desktop ? "size-10" : "size-11"} />
    </div>
  );
}
