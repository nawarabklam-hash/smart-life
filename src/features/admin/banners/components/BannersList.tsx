"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ellipsis, ImageOff, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { SortableList } from "@/components/admin/SortableList";
import { StateSwitch } from "@/components/admin/StateSwitch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSetBannerActive, useSortBanners } from "../hooks";
import { DeleteBanner } from "./DeleteBanner";
import { bannerHref, type AdminBanner } from "../schemas";

/** A banner in the list: its place, and what its link says (built on the server). */
export type BannerRow = AdminBanner & { name_ar: string; linkText: string; linkMissing: boolean; timing: "scheduled" | "ended" | null };

/**
 * The home banners in their order (SRS §6.11), owner's design: a drag handle, the computer and phone
 * pictures in their own shapes, where it links to, its state, on / off, and ⋯ (edit, delete). The new order shows at once and is saved; if saving fails, the old order comes back.
 */
export function BannersList({ banners }: { banners: BannerRow[] }) {
  const t = useTranslations("Banners");
  const router = useRouter();
  const sort = useSortBanners();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(banners);
  const [source, setSource] = useState(banners);
  if (source !== banners) {
    setSource(banners);
    setItems(banners);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((b) => b.id === id)).filter((b) => b !== undefined));
    setError(undefined);
    sort.mutate(ids, {
      onError: (failure) => {
        setItems(before);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        if (apiError.status === 401) router.refresh();
      },
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}
      <SortableList
        items={items}
        onReorder={reorder}
        className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card"
        itemClassName="flex items-stretch bg-card hover:bg-row-hover"
        renderItem={(banner, handle) => (
          <>
            {handle}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2.5 py-3 pe-3">
              <Link
                href={bannerHref(banner.id)}
                aria-label={t("edit", { name: banner.name_ar })}
                className="flex min-w-0 flex-1 basis-64 items-center gap-3 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <BannerThumb src={banner.images?.desktop_ar?.sm} className="aspect-[16/5] w-28 sm:w-32" />
                <BannerThumb src={banner.images?.mobile_ar?.sm} className="aspect-[4/5] w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{banner.name_ar}</span>
                  <span className={banner.linkMissing ? "block truncate text-sm text-destructive" : "block truncate text-sm text-soft-foreground"}>
                    {banner.linkText}
                  </span>
                </span>
              </Link>
              <div className="ms-auto flex items-center gap-3">
                {banner.is_active !== false && banner.timing ? (
                  <Badge tone={banner.timing === "scheduled" ? "info" : "neutral"} dot>
                    {t(banner.timing)}
                  </Badge>
                ) : (
                  <Badge tone={banner.is_active === false ? "neutral" : "success"} dot>
                    {banner.is_active === false ? t("inactive") : t("active")}
                  </Badge>
                )}
                <ActiveSwitch banner={banner} />
                <RowMenu banner={banner} />
              </div>
            </div>
          </>
        )}
      />
    </div>
  );
}

function ActiveSwitch({ banner }: { banner: BannerRow }) {
  const t = useTranslations("Banners");
  const mutation = useSetBannerActive(banner.id);
  return (
    <StateSwitch
      checked={banner.is_active ?? true}
      label={t("activeLabel", { name: banner.name_ar })}
      onText={t("active")}
      offText={t("inactive")}
      errorText={t("activeError")}
      mutation={mutation}
      hideText
    />
  );
}

/** ⋯ on a row: edit, or delete after a confirm. */
function RowMenu({ banner }: { banner: BannerRow }) {
  const t = useTranslations("Banners");
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  const item = "flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm focus-visible:outline-none";
  return (
    <>
      <Popover open={menu} onOpenChange={setMenu}>
        <PopoverTrigger
          aria-label={t("more", { name: banner.name_ar })}
          className="flex size-9 items-center justify-center rounded-lg text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Ellipsis className="size-5" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-44 gap-0 p-1.5">
          <Link href={bannerHref(banner.id)} onClick={() => setMenu(false)} className={cn(item, "hover:bg-muted focus-visible:bg-muted")}>
            <Pencil className="size-4 text-sec-solid" aria-hidden />
            {t("menuEdit")}
          </Link>
          <button
            type="button"
            onClick={() => {
              setMenu(false);
              setDialog(true);
            }}
            className={cn(item, "text-destructive hover:bg-danger-soft focus-visible:bg-danger-soft")}
          >
            <Trash2 className="size-4" aria-hidden />
            {t("menuDelete")}
          </button>
        </PopoverContent>
      </Popover>
      <DeleteBanner id={banner.id} open={dialog} onOpenChange={setDialog} />
    </>
  );
}

/** A picture of the banner in its own shape, or a placeholder when it fails to load. */
function BannerThumb({ src, className }: { src: string | undefined; className: string }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) {
    return (
      <span className={cn("flex shrink-0 items-center justify-center rounded-md bg-muted", className)}>
        <ImageOff className="size-4 text-muted-foreground" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(src);
      }}
      onError={() => setFailed(src)}
      className={cn("shrink-0 rounded-md bg-muted object-cover ring-1 ring-line", className)}
    />
  );
}
