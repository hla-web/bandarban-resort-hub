import type { Map as MapLibreMap, LngLatLike } from "maplibre-gl";

export type SavedMapView = { center: [number, number]; zoom: number; pitch: number; bearing: number };

export async function createSatelliteMap(container: HTMLElement, center: LngLatLike, zoom: number, view?: SavedMapView): Promise<MapLibreMap> {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
  if (!key) throw new Error("Add NEXT_PUBLIC_MAPTILER_KEY to clientend/.env.local, then restart the customer app. Create a free key at cloud.maptiler.com.");

  const maplibregl = await import("maplibre-gl");
  maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
  const map = new maplibregl.Map({
    container,
    style: `https://api.maptiler.com/maps/hybrid-v2/style.json?key=${encodeURIComponent(key)}`,
    center: view?.center ?? center,
    zoom: view?.zoom ?? zoom,
    pitch: view?.pitch ?? 58,
    bearing: view?.bearing ?? -12,
    minZoom: 6,
    maxZoom: 18,
    maxPitch: 85,
    scrollZoom: true,
    attributionControl: true,
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
  map.once("style.load", () => {
    if (!map.getSource("terrain")) {
      map.addSource("terrain", {
        type: "raster-dem",
        url: `https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=${encodeURIComponent(key)}`,
        tileSize: 512,
        maxzoom: 14,
        encoding: "mapbox",
      });
    }
    map.setTerrain({ source: "terrain", exaggeration: 1.15 });
  });
  return map;
}

export function createMapMarker(className: string, symbol: string): HTMLDivElement {
  const marker = document.createElement("div");
  marker.className = className;
  marker.setAttribute("aria-hidden", "true");
  marker.textContent = symbol;
  return marker;
}
