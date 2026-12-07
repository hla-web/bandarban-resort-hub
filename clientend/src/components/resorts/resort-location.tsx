"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LeafletMap } from "leaflet";
import { MapPin, Navigation } from "lucide-react";
import type { Resort } from "@/lib/resorts";
import { api } from "@/lib/api";
import { distanceKm, resortCoordinates, type Coordinates } from "@/lib/locations";
import fallbackPlaces from "../../../../shared/map-places.json";

type Place = { id: string; kind: "guide-resort" | "attraction"; name: string; area: string; latitude: number; longitude: number; precision?: "approximate" | "verified"; active?: boolean };

export default function ResortLocation({ resort, showMap = false }: { resort: Resort; showMap?: boolean }) {
  const mapHost = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Place[]>((fallbackPlaces as unknown as Place[]).filter((place) => place.kind === "attraction"));
  const [mapError, setMapError] = useState(false);
  const [directionMessage, setDirectionMessage] = useState("");
  const destination = resortCoordinates(resort.area, resort.location, resort.latitude, resort.longitude);
  const exact = typeof resort.latitude === "number" && typeof resort.longitude === "number";
  const nearby = useMemo(() => {
    const attractions = places.filter((place) => place.kind === "attraction" && place.active !== false).map((place) => ({ ...place, distance: distanceKm(destination, [place.latitude, place.longitude]) })).sort((a, b) => a.distance - b.distance);
    const withinRange = attractions.filter((place) => place.distance <= 25);
    return withinRange.length ? withinRange : attractions.slice(0, 5);
  }, [places, destination[0], destination[1]]);
  const nearbyKey = nearby.map((place) => place.id).join("|");

  useEffect(() => {
    let active = true;
    api<{ places: Place[] }>("/map/places").then((result) => {
      if (active) setPlaces(result.places.filter((place) => place.kind === "attraction"));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!showMap || !mapHost.current) return;
    let cancelled = false;
    let map: LeafletMap | undefined;
    import("leaflet").then(({ LeafletMap: Map, TileLayer, Marker, DivIcon }) => {
      if (cancelled || !mapHost.current) return;
      map = new Map(mapHost.current, { center: destination, zoom: 13, minZoom: 7, maxZoom: 18, scrollWheelZoom: false });
      new TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const resortIcon = new DivIcon({ className: "resort-location-marker resort-pin", html: '<span aria-hidden="true">⌂</span>', iconSize: [38, 38], iconAnchor: [19, 19] });
      const spotIcon = new DivIcon({ className: "resort-location-marker spot-pin", html: '<span aria-hidden="true">✦</span>', iconSize: [30, 30], iconAnchor: [15, 15] });
      const markers: [number, number][] = [destination];
      const resortPopup = document.createElement("strong");
      resortPopup.textContent = `${resort.name}${exact ? " · resort coordinates" : " · approximate area pin"}`;
      new Marker(destination, { icon: resortIcon, title: resort.name }).bindPopup(resortPopup).addTo(map!);
      nearby.forEach((place) => {
        const popup = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = place.name;
        const area = document.createElement("div");
        area.textContent = place.area;
        popup.append(name, area);
        new Marker([place.latitude, place.longitude], { icon: spotIcon, title: place.name }).bindPopup(popup).addTo(map!);
        markers.push([place.latitude, place.longitude]);
      });
      if (markers.length > 1) map.fitBounds(markers, { padding: [28, 28], maxZoom: 13 });
    }).catch(() => { if (!cancelled) setMapError(true); });
    return () => { cancelled = true; map?.remove(); };
  }, [showMap, destination[0], destination[1], resort.name, exact, nearbyKey]);

  function startDirections() {
    setDirectionMessage("");
    const routeTab = window.open("about:blank", "_blank");
    if (!routeTab) { setDirectionMessage("Allow pop-ups to open directions in Google Maps."); return; }
    routeTab.opener = null;
    if (!navigator.geolocation) { routeTab.close(); setDirectionMessage("Location access is not available in this browser."); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const origin: Coordinates = [coords.latitude, coords.longitude];
      const url = new URL("https://www.google.com/maps/dir/");
      url.searchParams.set("api", "1");
      url.searchParams.set("origin", `${origin[0]},${origin[1]}`);
      url.searchParams.set("destination", `${destination[0]},${destination[1]}`);
      url.searchParams.set("travelmode", "driving");
      routeTab.location.href = url.toString();
    }, (error) => {
      routeTab.close();
      setDirectionMessage(error.code === error.PERMISSION_DENIED ? "Allow location access in your browser to get directions from your current position." : "Could not get your current position. Check location settings and try again.");
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  return <section className="resort-nearby" aria-labelledby="nearby-spots-heading">
    {showMap && <div className="resort-location-map-frame">
      <div className="resort-location-map-heading"><div><span className="eyebrow">RESORT LOCATION</span><h3>{resort.name}</h3><p>{resort.location} · {exact ? "Manager supplied coordinates" : "Approximate area location"}</p></div><button className="button" onClick={startDirections}><Navigation size={17}/>Start directions from my location</button></div>
      {mapError ? <div className="bandarban-map-error" role="status">The map could not load. Check your connection and try again.</div> : <div ref={mapHost} className="resort-location-map" aria-label={`Map showing ${resort.name} and nearby tourist spots`} />}
      {directionMessage && <p className="error" role="alert">{directionMessage}</p>}
      <p className="small-note">Map pins and nearby distances are approximate unless coordinates were supplied by the resort manager. Distances are straight-line estimates, not road distances.</p>
    </div>}
    <div className="nearby-spots-list"><h3 id="nearby-spots-heading"><MapPin size={19}/>Nearby spots</h3><p>Tourist places near {resort.name}, sorted by approximate distance.</p>
      {nearby.length ? <ul>{nearby.map((place) => <li key={place.id}><span><strong>{place.name}</strong><small>{place.area}</small></span><span className="nearby-distance">~{place.distance < 10 ? place.distance.toFixed(1) : Math.round(place.distance)} km</span></li>)}</ul> : <p className="small-note">Nearby tourist spots are not available for this area yet.</p>}
    </div>
  </section>;
}
