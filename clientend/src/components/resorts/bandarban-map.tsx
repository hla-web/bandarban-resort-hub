"use client";

import { useEffect, useRef, useState } from "react";
import type { LeafletMap } from "leaflet";
import type { Resort } from "@/lib/resorts";

type MapPlace = {
  name: string;
  position: [number, number];
  area: string;
  nearby?: string[];
  detail?: string;
  listing?: Resort;
  exact?: boolean;
};

// Coordinates identify an approximate area only. The attached guide does not
// provide verified entrance coordinates for every listed property or sight.
const guideResorts: MapPlace[] = [
  { name: "SAIRU Hill Resorts Limited", area: "Baro Mile, Y-junction, Chimbuk Road, Shualock", position: [22.105, 92.245], nearby: ["Chimbuk Hill — about 10–11 min by car", "Titanic Viewpoint — about 24 min", "Shoilo Propat Waterfall — about 26–27 min", "Nilachal Tourist Center — about 38–39 min", "Double Hand Viewpoint — about 42 min", "Meghla Tourism Complex — about 47–49 min", "Golden Temple — about 57 min", "Prantik Lake — about 1 hr 4–6 min"], detail: "Approximate driving times from the attached guide; roads and weather can change them." },
  { name: "Ecosense Resort", area: "Nilachal Road, Bandarban Sadar", position: [22.165, 92.205], nearby: ["Nilachal Tourist Center / Nilachal Viewpoint", "Nilachal Love Point", "Meghla Tourist Complex", "Golden Temple", "Prantik Lake"], detail: "The attached guide mentions about 0.9 km to Nilachal Tourist Center and about 1.9 km to Meghla; verify the route." },
  { name: "Nilachol Nilambori Resort", area: "Porjoton Complex, Nilachal Road", position: [22.159, 92.211], nearby: ["Nilachal Hill Viewpoint", "Nilachal sunrise and sunset viewpoints", "Bandarban town panorama", "Meghla Tourist Complex", "Golden Temple"] },
  { name: "Cloudy Inn Resort", area: "Golden Buddha Temple area, Kana Para Road", position: [22.177, 92.196], nearby: ["Golden Temple (Buddha Dhatu Jadi)", "Nilachal Tourist Center", "Meghla Tourist Complex", "Shoilo Propat Waterfall", "Chimbuk Hill"] },
  { name: "Venus Resort Bandarban", area: "Meghla, Lal Mohan Bahadur Bagan", position: [22.190, 92.202], nearby: ["Meghla Tourist Complex", "Meghla Hanging Bridge & Lake", "Golden Temple", "Prantik Lake", "Nilachal"] },
  { name: "Parjatan Motel Bandarban", area: "Meghla / Maghla Talukdarpara", position: [22.187, 92.198], nearby: ["Meghla Tourist Complex", "Meghla Lake & Hanging Bridge", "Golden Temple", "Nilachal", "Prantik Lake"] },
  { name: "Green Peak Resort", area: "Meghla, opposite TTC, Chattogram–Bandarban Highway", position: [22.184, 92.195], nearby: ["Meghla Tourist Complex", "Meghla Hanging Bridge & Lake", "Golden Temple", "Nilachal", "Prantik Lake"] },
  { name: "Hillside Resort, Milonchhori", area: "Bandarban–Thanchi / Chimbuk Road", position: [22.125, 92.232], nearby: ["Milonchhori Hill & Valley View", "Shoilo Propat Waterfall", "Chimbuk Hill", "Nilgiri"] },
  { name: "Bandarban Hill Resort / Bono Nibas Hill Resort", area: "Chimbuk Road", position: [22.111, 92.247], nearby: ["Milonchhori", "Shoilo Propat", "Chimbuk Hill", "Nilgiri", "Bandarban town"] },
  { name: "Labah Tong Hill Resort", area: "Hafezgona, Chimbuk Road", position: [22.087, 92.275], nearby: ["Chimbuk Hill", "Shoilo Propat", "Milonchhori", "Nilgiri"] },
  { name: "Nilgiri Hill Resort", area: "Nilgiri, Bandarban–Thanchi Road", position: [21.981, 92.421], nearby: ["Nilgiri Viewpoint", "Cloud and mountain range views", "Chimbuk Hill", "Thanchi road viewpoints"], detail: "The attached guide notes that access and travel arrangements should be checked before visiting." },
  { name: "Lama Hill Station & Basecamp", area: "Mirinja Valley, Lama", position: [21.744, 92.177], nearby: ["Mirinja Valley Viewpoint", "Mirinja sunrise / sunset viewpoints", "Sukhia Valley", "Fashiakhali", "Quantum Foundation"] },
  { name: "Mirinja Valley Resort & Restaurant", area: "Mirinja Valley, Lama", position: [21.742, 92.180], nearby: ["Mirinja Valley Viewpoint", "Mirinja Falls", "Sukhia Valley", "Fashiakhali", "Quantum Foundation"], detail: "The guide says to verify the route to Mirinja Falls." },
  { name: "Mount Valley Resort", area: "Mirinja Valley, Lama", position: [21.748, 92.184], nearby: ["Mirinja Valley panoramic viewpoint", "Mirinja Tourist Spot", "Fashiakhali", "Quantum Foundation"] },
];

const attractions: MapPlace[] = [
  { name: "Meghla Tourist Complex", area: "Bandarban Sadar", position: [22.181, 92.197] },
  { name: "Nilachal / Nilachol Hill", area: "Bandarban Sadar", position: [22.157, 92.210] },
  { name: "Buddha Dhatu Jadi (Golden Temple)", area: "Balaghata, Bandarban Sadar", position: [22.171, 92.195] },
  { name: "Prantik Lake", area: "Holudia, Bandarban Sadar", position: [22.103, 92.146] },
  { name: "Shoilo Propat Waterfall", area: "Milonchhori", position: [22.115, 92.235] },
  { name: "Milonchhori", area: "Bandarban Sadar", position: [22.127, 92.229] },
  { name: "Raj Vihar", area: "Bandarban Sadar", position: [22.194, 92.218] },
  { name: "Ujanipara Vihar", area: "Bandarban Sadar", position: [22.198, 92.224] },
  { name: "Chimbuk Hill", area: "Chimbuk–Nilgiri Road", position: [22.045, 92.345] },
  { name: "Nilgiri Viewpoint", area: "Chimbuk–Nilgiri Road", position: [21.976, 92.420] },
  { name: "Titanic Viewpoint", area: "Chimbuk Road", position: [22.072, 92.301] },
  { name: "Double Hand Viewpoint", area: "Chimbuk Road", position: [22.025, 92.360] },
  { name: "Mirinja Tourist Spot / Mirinja Valley", area: "Lama", position: [21.743, 92.177] },
  { name: "Fashiakhali", area: "Lama", position: [21.786, 92.112] },
  { name: "Quantum Foundation", area: "Lama", position: [21.794, 92.155] },
  { name: "Sukhia Valley", area: "Lama", position: [21.725, 92.205] },
  { name: "Boga Lake", area: "Ruma", position: [21.974, 92.503] },
  { name: "Keokradong", area: "Ruma", position: [21.950, 92.535] },
  { name: "Jadipai Waterfall", area: "Ruma", position: [21.940, 92.548] },
  { name: "Rijuk Waterfall", area: "Ruma", position: [21.940, 92.440] },
  { name: "Raikkhong Lake", area: "Ruma", position: [21.900, 92.505] },
  { name: "Jingsiam Fall", area: "Ruma", position: [21.911, 92.532] },
  { name: "Nafakhum Waterfall", area: "Thanchi", position: [21.785, 92.469] },
  { name: "Remakri Waterfall", area: "Thanchi", position: [21.806, 92.452] },
  { name: "Amiakhum Waterfall", area: "Thanchi", position: [21.792, 92.486] },
  { name: "Shatbhai Khum", area: "Thanchi", position: [21.820, 92.444] },
  { name: "Tindu", area: "Thanchi", position: [21.839, 92.416] },
  { name: "Ali’s Cave / Alir Surang", area: "Alikadam", position: [21.673, 92.328] },
  { name: "Sippi Arsuang", area: "Alikadam / Rowangchhari", position: [21.752, 92.373] },
  { name: "Tinap Saitar", area: "Remote trekking area", position: [21.902, 92.373] },
  { name: "Baklai Waterfall", area: "Remote trekking area", position: [21.915, 92.492] },
];

function areaPosition(resort: Resort): [number, number] | null {
  if (typeof resort.latitude === "number" && typeof resort.longitude === "number") return [resort.latitude, resort.longitude];
  const area = `${resort.area} ${resort.location}`.toLowerCase();
  if (area.includes("nilgiri")) return [21.976, 92.420];
  if (area.includes("nilachal")) return [22.157, 92.210];
  if (area.includes("chimbuk")) return [22.045, 92.345];
  if (area.includes("milon")) return [22.125, 92.232];
  if (area.includes("lama") || area.includes("mirinja")) return [21.743, 92.177];
  if (area.includes("meghla")) return [22.181, 92.197];
  if (area.includes("thanchi")) return [21.785, 92.469];
  if (area.includes("ruma")) return [21.950, 92.503];
  if (area.includes("bandarban") || area.includes("sadar")) return [22.195, 92.218];
  return null;
}

function popupContent(place: MapPlace, kind: "resort" | "attraction", onSelect: (resort: Resort) => void) {
  const content = document.createElement("div");
  content.className = "bandarban-map-popup";
  const title = document.createElement("strong");
  title.textContent = place.name;
  const area = document.createElement("span");
  area.textContent = place.area;
  const note = document.createElement("small");
  note.textContent = place.exact ? "Property coordinates supplied by the resort manager." : "Approximate area pin · confirm the exact location before travel.";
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
  return content;
}

export default function BandarbanMap({ listings, onSelect }: { listings: Resort[]; onSelect: (resort: Resort) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const savedView = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const [mapError, setMapError] = useState(false);
  onSelectRef.current = onSelect;
  const listingKey = JSON.stringify(listings.map(({ id, name, location, latitude, longitude }) => [id, name, location, latitude, longitude]));

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | undefined;
    import("leaflet").then(({ LeafletMap: Map, TileLayer, Marker, DivIcon }) => {
      if (cancelled || !host.current) return;
      map = new Map(host.current, { center: savedView.current?.center || [21.99, 92.31], zoom: savedView.current?.zoom || 9, minZoom: 7, maxZoom: 17, scrollWheelZoom: false });
      new TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      const normalizedGuide = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
      const linkedGuide = guideResorts.map((place) => {
        const listing = listings.find((candidate) => normalizedGuide(candidate.name) === normalizedGuide(place.name));
        if (!listing) return place;
        const position = areaPosition(listing);
        return { ...place, listing, position: position || place.position, exact: typeof listing.latitude === "number" && typeof listing.longitude === "number" };
      });
      const linkedNames = new Set(linkedGuide.filter((place) => place.listing).map((place) => place.listing!.id));
      const additionalListings: MapPlace[] = listings.flatMap((listing) => {
        if (linkedNames.has(listing.id)) return [];
        const position = areaPosition(listing);
        return position ? [{ name: listing.name, area: listing.location, position, listing, exact: typeof listing.latitude === "number" && typeof listing.longitude === "number" }] : [];
      });

      const addPlaces = (places: MapPlace[], kind: "resort" | "attraction") => {
        places.forEach((place) => {
          const icon = new DivIcon({
            className: `bandarban-marker-shell ${kind}`,
            html: `<span aria-hidden="true">${kind === "resort" ? "⌂" : "✦"}</span>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
          });
          new Marker(place.position, { icon, title: `${place.name} — ${place.area}` })
            .bindPopup(popupContent(place, kind, (resort) => onSelectRef.current(resort)), { maxWidth: 310 })
            .addTo(map!);
        });
      };
      addPlaces([...linkedGuide, ...additionalListings], "resort");
      addPlaces(attractions, "attraction");
    }).catch(() => { if (!cancelled) setMapError(true); });

    return () => {
      cancelled = true;
      if (map) savedView.current = { center: [map.getCenter().lat, map.getCenter().lng], zoom: map.getZoom() };
      map?.remove();
    };
  }, [listingKey]);

  return <div className="bandarban-map-frame">
    {mapError ? <div className="bandarban-map-error" role="status">The map could not load. Check your connection and try again.</div> : <div ref={host} className="bandarban-map" aria-label="Interactive map of Bandarban resorts and tourist attractions" />}
    <div className="bandarban-map-legend" aria-label="Map marker legend"><span><i className="resort-key">⌂</i> Guide resorts & current stays</span><span><i className="attraction-key">✦</i> Tourist spots</span></div>
    <p className="bandarban-map-note">Current stays follow your resort search and filters; opening a stay marker takes you to its details. Pins without manager-supplied coordinates are approximate area placements. Travel times and routes can vary. Guide images are representative, not verified property photos.</p>
  </div>;
}
