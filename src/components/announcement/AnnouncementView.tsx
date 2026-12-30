"use client";

import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import type { AnnouncementDirection } from "@/lib/announcement";
import type { Locale } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export type AnnouncementMessage = { text: string; target: { href: string; external: boolean } | null };

/**
 * The announcement bar's look (owner, 2026-12-30), the same in the store and in the panel's preview:
 * a fixed badge at the start, the moving messages, a fixed × at the end. Colours come from the panel
 * (API data), so they are the one inline style.
 *
 * The movement is one CSS transform (styles/ticker.css): the messages are repeated until they cover
 * the space plus one more copy, and the row moves by exactly one copy, so the loop has no gap or jump.
 * Its length in seconds is the copy's width / speed, so the speed is the same for any text and screen.
 * The row starts from the side its text begins at (right for Arabic moving right).
 *
 * "Reduce motion", or a link reached with the keyboard: the row stands still and scrolls by hand.
 */
export function AnnouncementView({
  messages,
  badge,
  background,
  color,
  speed,
  gap,
  direction,
  pauseOnHover,
  locale,
  label,
  close,
}: {
  messages: AnnouncementMessage[];
  badge: string | null;
  background: string;
  color: string;
  speed: number;
  gap: number;
  /** As seen in the Arabic store; English is mirrored. */
  direction: AnnouncementDirection;
  pauseOnHover: boolean;
  locale: Locale;
  label: string;
  /** The × button; without `onClose` it is only drawn (the panel's preview). */
  close?: { label: string; onClose?: () => void };
}) {
  const windowRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLUListElement>(null);
  const [size, setSize] = useState<{ window: number; copy: number } | null>(null);
  const [still, setStill] = useState(false);
  const toRight = (direction === "to_right") === (locale === "ar");

  useEffect(() => {
    const box = windowRef.current;
    const copy = copyRef.current;
    if (!box || !copy) return;
    // Measures again when the screen turns, the font arrives or the messages change.
    const observer = new ResizeObserver(() => {
      const next = { window: box.clientWidth, copy: copy.getBoundingClientRect().width };
      setSize((now) => (now && now.window === next.window && Math.abs(now.copy - next.copy) < 0.5 ? now : next));
    });
    observer.observe(box);
    observer.observe(copy);
    return () => observer.disconnect();
  }, []);

  const moving = size !== null && size.copy > 0 && !still;
  const copies = moving ? Math.ceil(size.window / size.copy) + 1 : 1;
  const track: CSSProperties | undefined = moving
    ? ({ "--ticker-shift": `${toRight ? size.copy : -size.copy}px`, "--ticker-time": `${size.copy / speed}s` } as CSSProperties)
    : undefined;

  const stopForKeyboard = (event: FocusEvent<HTMLDivElement>) => {
    const link = event.target;
    if (!link.matches(":focus-visible")) return;
    setStill(true);
    requestAnimationFrame(() => link.scrollIntoView({ inline: "center", block: "nearest" }));
  };

  return (
    <section
      aria-label={label}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      style={{ backgroundColor: background, color }}
      className="flex h-12 w-full items-center gap-3 overflow-hidden px-4 text-sm print:hidden"
    >
      {badge ? (
        <span className="flex h-7 max-w-1/2 shrink-0 items-center gap-2 rounded-full bg-current/14 px-3 font-bold">
          <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
          <span className="truncate">{badge}</span>
        </span>
      ) : null}
      <div
        ref={windowRef}
        dir={toRight ? "rtl" : "ltr"}
        onFocus={stopForKeyboard}
        onBlur={() => setStill(false)}
        className={cn(
          "flex min-w-0 flex-1 items-center self-stretch [scrollbar-width:none]",
          pauseOnHover && "ticker-pause",
          still ? "overflow-x-auto" : "overflow-x-clip motion-reduce:overflow-x-auto",
        )}
      >
        <div style={track} className={cn("flex w-max shrink-0", moving && "ticker-track")}>
          {Array.from({ length: copies }, (_, index) => (
            <ul key={index} ref={index === 0 ? copyRef : undefined} aria-hidden={index > 0 || undefined} className={cn("flex shrink-0", index > 0 && "motion-reduce:hidden")}>
              {messages.map((message, place) => (
                // The distance between messages comes from the panel, like the colours.
                <li key={place} style={{ paddingInlineEnd: gap }} className="shrink-0 whitespace-nowrap">
                  <Message message={message} repeated={index > 0} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {close ? (
        <button
          type="button"
          aria-label={close.label}
          onClick={close.onClose}
          disabled={!close.onClose}
          className="-me-3 grid size-11 shrink-0 place-items-center rounded-full enabled:hover:bg-current/14 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current"
        >
          <X className="size-4.5" aria-hidden />
        </button>
      ) : null}
    </section>
  );
}

/** One message, always as plain text. A repeated copy is out of the keyboard's way. */
function Message({ message, repeated }: { message: AnnouncementMessage; repeated: boolean }) {
  const text = <bdi>{message.text}</bdi>;
  if (!message.target) return text;
  const props = {
    href: message.target.href,
    tabIndex: repeated ? -1 : undefined,
    className: "rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-current",
  };
  return message.target.external ? (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  ) : (
    <Link {...props} prefetch={false}>
      {text}
    </Link>
  );
}
