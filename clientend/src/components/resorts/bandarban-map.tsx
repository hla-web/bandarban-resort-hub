"use client";

import { useEffect, useRef, useState } from "react";
import type { Resort } from "@/lib/resorts";
import { api } from "@/lib/api";
import { areaCoordinates } from "@/lib/locations";
import { createMapMarker, createSatelliteMap, type SavedMapView } from "@/lib/satellite-map";
import fallbackMapPlaces from "../../../../shared/map-places.json";
import fallbackMapGuidance from "../../../../shared/map-guidance.json";

type MapPlace = {
  id: string;
  kind: "guide-resort" | "attraction";
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  precision: "approximate" | "verified";
  nearby: string[];
  detail?: string;
  listing?: Resort;
  exact?: boolean;
};
type MapGuidance = { coverage: string; travel: string; imageNote: string; representativeImageTopics: string[] };

function popupContent(place: MapPlace, kind: "resort" | "attraction", onSelect: (resort: Resort) => void) {
  const content = document.createElement("div");
  content.className = "bandarban-map-popup";
  const title = document.createElement("strong");
  title.textContent = place.name;
  const area = document.createElement("span");
  area.textContent = place.area;
  const note = document.createElement("small");
  note.textContent = place.exact || place.precision === "verified" ? "Location coordinates verified or supplied by the resort manager." : "Approximate area pin · confirm the exact location before travel.";
  content.append(title, area, note);
  if (place.nearby?.length) {
    const heading = document.createElement("b");
    heading.textContent = "Nearby / same travel corridor";
    const list = document.createElement("ul");
    place.nearby.forEach((name) => {
      const item = document.createElement("li");
      item.textContent = name;
      list.append(item);
    });
    content.append(heading, list);
  }
  if (place.detail) {
    const detail = document.createElement("small");
    detail.textContent = place.detail;
    content.append(detail);
  }
  if (kind === "attraction") {
    const type = document.createElement("small");
    type.textContent = "Tourist spot / viewpoint";
    content.append(type);
  }
  if (place.listing) {
    const button = document.createElement("button");
    button.className = "bandarban-map-open-stay";
    button.type = "button";
    button.textContent = "View resort details";
    button.addEventListener("click", () => onSelect(place.listing!));
    content.append(button);
  }
  const directions = document.createElement("a");
  directions.className = "bandarban-map-directions";
  directions.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.latitude},${place.longitude}`)}&travelmode=driving`;
  directions.target = "_blank";
  directions.rel = "noreferrer";
  directions.textContent = "Directions from my location";
  content.append(directions);
  return content;
}

export default function BandarbanMap({ listings, onSelect }: { listings: Resort[]; onSelect: (resort: Resort) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const savedView = useRef<SavedMapView | null>(null);
  const [mapError, setMapError] = useState("");
  const [guidePlaces, setGuidePlaces] = useState<MapPlace[]>(fallbackMapPlaces as unknown as MapPlace[]);
  const [guidance, setGuidance] = useState<MapGuidance>(fallbackMapGuidance as unknown as MapGuidance);
  onSelectRef.current = onSelect;
  useEffect(() => {
    let active = true;
    api<{ places: MapPlace[]; guidance: MapGuidance }>("/map/places").then((result) => {
      if (active) { setGuidePlaces(result.places); setGuidance(result.guidance); }
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const listingKey = JSON.stringify(listings.map(({ id, name, location, latitude, longitude }) => [id, name, location, latitude, longitude]));

  useEffect(() => {
    if (!host.current) return;
    let cancelled = false;
    let map: import("maplibre-gl").Map | undefined;
    const mapHost = host.current;
    createSatelliteMap(mapHost, [92.31, 21.99], 9, savedView.current).then(async (createdMap) => {
      if (cancelled) { createdMap.remove(); return; }
      map = createdMap;
      map.on("error", () => { if (!cancelled) setMapError("Satellite imagery could not load. Check your MapTiler key and internet connection."); });
      const maplibregl = await import("maplibre-gl");
      if (cancelled) return;

      const normalizedGuide = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
      const guideResorts = guidePlaces.filter((place) => place.kind === "guide-resort");
      const attractions = guidePlaces.filter((place) => place.kind === "attraction");
      const linkedGuide = guideResorts.map((place) => {
        const listing = listings.find((candidate) => normalizedGuide(candidate.name) === normalizedGuide(place.name));
        if (!listing) return place;
        const position = typeof listing.latitude === "number" && typeof listing.longitude === "number" ? [listing.latitude, listing.longitude] as [number, number] : areaCoordinates(listing.area, listing.location);
        return { ...place, listing, latitude: position?.[0] ?? place.latitude, longitude: position?.[1] ?? place.longitude, exact: typeof listing.latitude === "number" && typeof listing.longitude === "number" };
      });
      const linkedNames = new Set(linkedGuide.filter((place) => place.listing).map((place) => place.listing!.id));
      const additionalListings: MapPlace[] = listings.flatMap((listing) => {
        if (linkedNames.has(listing.id)) return [];
        const position = typeof listing.latitude === "number" && typeof listing.longitude === "number" ? [listing.latitude, listing.longitude] as [number, number] : areaCoordinates(listing.area, listing.location);
        return position ? [{ id: listing.id, kind: "guide-resort", name: listing.name, area: listing.location, latitude: position[0], longitude: position[1], precision: "approximate", nearby: [], listing, exact: typeof listing.latitude === "number" && typeof listing.longitude === "number" }] : [];
      });

      const addPlaces = (places: MapPlace[], kind: "resort" | "attraction") => {
        places.forEach((place) => {
          const popup = new maplibregl.Popup({ offset: 19, maxWidth: "310px" })
            .setDOMContent(popupContent(place, kind, (resort) => onSelectRef.current(resort)));
          new maplibregl.Marker({ element: createMapMarker(`bandarban-marker-shell ${kind}`, kind === "resort" ? "⌂" : "✦"), anchor: "bottom" })
            .setLngLat([place.longitude, place.latitude]).setPopup(popup).addTo(map!);
        });
      };
      addPlaces([...linkedGuide, ...additionalListings], "resort");
      addPlaces(attractions, "attraction");
    }).catch((error: Error) => { if (!cancelled) setMapError(error.message); });

    return () => {
      cancelled = true;
      if (map) savedView.current = { center: [map.getCenter().lng, map.getCenter().lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
      map?.remove();
    };
  }, [listingKey, guidePlaces]);

  return <div className="bandarban-map-frame">
    {mapError ? <div className="bandarban-map-error" role="status">{mapError}</div> : <div ref={host} className="bandarban-map" aria-label="Interactive 3D satellite map of Bandarban resorts and tourist attractions" />}
    <div className="bandarban-map-legend" aria-label="Map marker legend"><span><i className="resort-key">⌂</i> Guide resorts & current stays</span><span><i className="attraction-key">✦</i> Tourist spots</span></div>
    <p className="bandarban-map-note">Current stays follow your resort search and filters; opening a stay marker takes you to its details. Pins without manager-supplied coordinates are approximate area placements. {guidance.coverage} {guidance.travel} {guidance.imageNote} Image themes in the guide include {guidance.representativeImageTopics.join(", ")}.</p>
  </div>;
}
