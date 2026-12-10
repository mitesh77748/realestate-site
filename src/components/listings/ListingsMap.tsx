"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";

export type MapItem = {
  slug: string;
  title: string;
  priceLabel: string;
  pinLabel: string;
  address: string;
  image: string;
  lat: number;
  lng: number;
};

type Leaflet = typeof import("leaflet");
type MapState = { L: Leaflet; map: LeafletMap; layer: LayerGroup };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function drawMarkers({ L, map, layer }: MapState, items: MapItem[]) {
  layer.clearLayers();
  for (const it of items) {
    const icon = L.divIcon({
      className: "",
      html: `<span class="price-pin">${escape(it.pinLabel)}</span>`,
      iconSize: [0, 0],
    });
    L.marker([it.lat, it.lng], { icon, title: it.title, riseOnHover: true })
      .bindPopup(
        `<a href="/properties/${it.slug}" style="display:block;width:220px;color:inherit;text-decoration:none">
          <img src="${it.image}?auto=format&fit=crop&w=440&q=70" alt="" style="width:100%;height:120px;object-fit:cover;border-radius:10px" />
          <strong style="display:block;margin-top:8px;font-size:15px">${escape(it.priceLabel)}</strong>
          <span style="display:block;font-weight:600">${escape(it.title)}</span>
          <span style="display:block;color:#667085;font-size:12px">${escape(it.address)}</span>
        </a>`,
        { closeButton: false },
      )
      .addTo(layer);
  }
  if (items.length > 1) {
    map.fitBounds(L.latLngBounds(items.map((i) => [i.lat, i.lng])), { padding: [40, 40], maxZoom: 14 });
  } else if (items.length === 1) {
    map.setView([items[0].lat, items[0].lng], 14);
  }
}

/** Map with price pins. Leaflet is loaded in the browser only. */
export function ListingsMap({
  items,
  center,
  zoom = 11,
  className = "",
}: {
  items: MapItem[];
  center: { lat: number; lng: number };
  zoom?: number;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const state = useRef<MapState | null>(null);
  const latest = useRef(items);

  // Create the map once (and again if the page is shown after being hidden).
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current || state.current) return;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView([center.lat, center.lng], zoom);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      state.current = { L, map, layer: L.layerGroup().addTo(map) };
      drawMarkers(state.current, latest.current);
    });
    return () => {
      cancelled = true;
      state.current?.map.remove();
      state.current = null;
    };
  }, [center.lat, center.lng, zoom]);

  // Redraw pins when results change.
  useEffect(() => {
    latest.current = items;
    if (state.current) drawMarkers(state.current, items);
  }, [items]);

  return <div ref={el} className={`z-0 overflow-hidden rounded-2xl bg-sand ${className}`} role="region" aria-label="Map of properties" />;
}
