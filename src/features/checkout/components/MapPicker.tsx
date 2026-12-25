"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { LoaderCircle, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { MapPoint } from "../schemas";

/** Syria as a whole, before a governorate is chosen. */
const SYRIA: MapPoint = { lat: 34.8, lng: 38.9 };
const COUNTRY_ZOOM = 6;
const AREA_ZOOM = 12;
const PLACE_ZOOM = 17;

/** OpenStreetMap's own tiles: free and keyless, and their licence asks for the credit on the map. */
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function round(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

function pointKey(point: MapPoint | null) {
  return point ? `${point.lat},${point.lng}` : "";
}

/**
 * The delivery point (owner's checkout spec, TD: Leaflet + OpenStreetMap). The pin stays in the
 * middle and the customer moves the map under it. A point counts only once the customer moved the
 * map or pressed "My location" (owner, 2026-12-21): the page's own moves (to the chosen governorate)
 * report nothing. Loaded only when "New address" opens (next/dynamic in AddressSection).
 * The map is drawn left to right in both languages (dir="ltr"), like any map.
 */
export default function MapPicker({
  focus,
  point,
  onPick,
  labels,
  describedBy,
}: {
  /** The chosen governorate's centre: the map goes there when it changes. */
  focus: MapPoint | null;
  /** The point already picked (the map opens on it when shown again). */
  point: MapPoint | null;
  onPick: (point: MapPoint) => void;
  labels: { map: string; myLocation: string; locating: string; locationFailed: string };
  describedBy?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  // True while the page moves the map itself, so that move is not taken as the customer's.
  const quiet = useRef(false);
  const lastFocus = useRef(pointKey(focus));
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);
  const pick = useEffectEvent((next: MapPoint) => onPick(next));

  const moveTo = (target: MapPoint, zoom: number) => {
    const current = map.current;
    if (!current) return;
    quiet.current = true;
    current.setView([target.lat, target.lng], zoom, { animate: false });
    quiet.current = false;
  };

  // Where the map opens. Read when it is drawn, not once: Next hides the page and shows it again, and
  // the map is drawn anew on the point picked meanwhile.
  const opening = useEffectEvent(() => ({
    start: point ?? focus ?? SYRIA,
    zoom: point ? PLACE_ZOOM : focus ? AREA_ZOOM : COUNTRY_ZOOM,
  }));

  useEffect(() => {
    if (!box.current) return;
    const { start, zoom } = opening();
    const created = L.map(box.current, { center: [start.lat, start.lng], zoom });
    L.tileLayer(TILES, { maxZoom: 19, attribution: CREDIT }).addTo(created);
    created.attributionControl.setPrefix(false);
    created.on("moveend", () => {
      if (quiet.current) return;
      const center = created.getCenter();
      pick({ lat: round(center.lat), lng: round(center.lng) });
    });
    map.current = created;
    return () => {
      created.remove();
      map.current = null;
    };
  }, []);

  // A new governorate: go to its centre (the page clears the old point itself).
  useEffect(() => {
    const key = pointKey(focus);
    if (key === lastFocus.current) return;
    lastFocus.current = key;
    if (focus) moveTo(focus, AREA_ZOOM);
  }, [focus]);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setFailed(true);
      return;
    }
    setLocating(true);
    setFailed(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const here = { lat: round(position.coords.latitude), lng: round(position.coords.longitude) };
        moveTo(here, PLACE_ZOOM);
        onPick(here);
      },
      () => {
        setLocating(false);
        setFailed(true);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative isolate h-55 overflow-hidden rounded-xl border border-border" dir="ltr">
        {/* Dark mode: the tiles only, a little dimmer (owner, 2026-12-21); the pin and buttons stay as they are. */}
        <div ref={box} aria-label={labels.map} aria-describedby={describedBy} className="size-full dark:[&_.leaflet-tile-pane]:brightness-85" />
        {/* The pin's tip sits on the map's centre. */}
        <div className="pointer-events-none absolute inset-0 z-1000 grid place-items-center" aria-hidden>
          <MapPin className="size-9 -translate-y-1/2 fill-primary text-on-primary drop-shadow-md" strokeWidth={1.75} />
        </div>
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="absolute end-2 top-2 z-1000 inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] font-bold text-fg shadow-md hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-80"
        >
          {locating ? (
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : (
            <LocateFixed className="size-4 text-primary" aria-hidden />
          )}
          {/* Its own direction for the words; the button keeps the map's, so "end" stays the right corner. */}
          <span dir="auto">{locating ? labels.locating : labels.myLocation}</span>
        </button>
      </div>
      {failed ? (
        <p role="status" className="text-sm text-fg-muted">
          {labels.locationFailed}
        </p>
      ) : null}
    </div>
  );
}
