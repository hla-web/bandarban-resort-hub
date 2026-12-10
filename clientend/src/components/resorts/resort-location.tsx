"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LeafletMap } from "leaflet";
import { MapPin, Navigation } from "lucide-react";
import type { Resort } from "@/lib/resorts";
import { api } from "@/lib/api";
import { distanceKm, resortCoordinates } from "@/lib/locations";
import fallbackPlaces from "../../../../shared/map-places.json";

type Place = { id: string; kind: "guide-resort" | "attraction"; name: string; area: string; latitude: number; longitude: number; precision?: "approximate" | "verified"; active?: boolean; visitorStatus?: "open" | "closed" | "unknown" };
type Route = { distance: number; duration: number; coordinates: [number, number][] };
type Coordinates = [number, number];

function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `about ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `about ${hours} hr ${remainder} min` : `about ${hours} hr`;
}

function routeBearing(from: Coordinates, to: Coordinates) {
  const radians = Math.PI / 180;
  const lat1 = from[0] * radians;
  const lat2 = to[0] * radians;
  const longitudeDelta = (to[1] - from[1]) * radians;
  return (Math.atan2(Math.sin(longitudeDelta) * Math.cos(lat2), Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(longitudeDelta)) * 180 / Math.PI + 360) % 360;
}

function googleMapsDirections(coordinates: Coordinates, origin?: Coordinates) {
  const params = new URLSearchParams({ api: "1", destination: `${coordinates[0]},${coordinates[1]}`, travelmode: "driving" });
  if (origin) params.set("origin", `${origin[0]},${origin[1]}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

async function fetchRoute(from: Coordinates, to: Coordinates, signal: AbortSignal): Promise<Route> {
  const coordinates = `${from[1]},${from[0]};${to[1]},${to[0]}`;
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`, { signal });
  if (!response.ok) throw new Error("Route service is unavailable.");
  const result = await response.json() as { code: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
  if (result.code !== "Ok" || !result.routes?.[0]) throw new Error("No driving route was found for these locations.");
  return { distance: result.routes[0].distance, duration: result.routes[0].duration, coordinates: result.routes[0].geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude] as [number, number]) };
}

export default function ResortLocation({ resort, showMap = false }: { resort: Resort; showMap?: boolean }) {
  const mapHost = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Place[]>((fallbackPlaces as unknown as Place[]).filter((place) => place.kind === "attraction"));
  const [mapError, setMapError] = useState(false);
  const [selectedSpotId, setSelectedSpotId] = useState("");
  const [routeTarget, setRouteTarget] = useState<"resort" | "spot">("resort");
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState("");
  const [routeStatus, setRouteStatus] = useState("");
  const [routes, setRoutes] = useState<{ user: Route | null; resort: Route | null }>({ user: null, resort: null });
  const [routeLoading, setRouteLoading] = useState(false);
  const destination = resortCoordinates(resort.area, resort.location, resort.latitude, resort.longitude);
  const exact = typeof resort.latitude === "number" && typeof resort.longitude === "number";
  const nearby = useMemo(() => {
    const attractions = places.filter((place) => place.kind === "attraction" && place.active !== false).map((place) => ({ ...place, distance: distanceKm(destination, [place.latitude, place.longitude]) })).sort((a, b) => a.distance - b.distance);
    const withinRange = attractions.filter((place) => place.distance <= 25);
    return withinRange.length ? withinRange : attractions.slice(0, 5);
  }, [places, destination[0], destination[1]]);
  const nearbyKey = nearby.map((place) => place.id).join("|");
  const selectedSpot = nearby.find((place) => place.id === selectedSpotId) || nearby[0];

  useEffect(() => {
    if (!selectedSpot && selectedSpotId) setSelectedSpotId("");
    else if (selectedSpot && !nearby.some((place) => place.id === selectedSpotId)) setSelectedSpotId(selectedSpot.id);
  }, [nearbyKey, selectedSpot, selectedSpotId]);

  useEffect(() => {
    if (!userLocation) return;
    const controller = new AbortController();
    const target = routeTarget === "spot" && selectedSpot ? [selectedSpot.latitude, selectedSpot.longitude] as Coordinates : destination;
    setRouteLoading(true);
    setRouteStatus("");
    setRoutes({ user: null, resort: null });
    const userRoute = fetchRoute(userLocation, target, controller.signal);
    const resortRoute = selectedSpot ? fetchRoute(destination, [selectedSpot.latitude, selectedSpot.longitude], controller.signal) : Promise.resolve(null);
    Promise.all([userRoute, resortRoute]).then(([user, resort]) => setRoutes({ user, resort })).catch((error: unknown) => {
      if (!controller.signal.aborted) setRouteStatus(error instanceof Error ? error.message : "Could not calculate the route.");
    }).finally(() => { if (!controller.signal.aborted) setRouteLoading(false); });
    return () => controller.abort();
  }, [userLocation?.[0], userLocation?.[1], destination[0], destination[1], routeTarget, selectedSpot?.id]);

  function locateUser() {
    if (!navigator.geolocation) { setLocationStatus("This browser does not provide location access."); return; }
    setLocationStatus("Waiting for location permission…");
    navigator.geolocation.getCurrentPosition((position) => {
      setUserLocation([position.coords.latitude, position.coords.longitude]);
      setLocationStatus("Your current location is being used for route estimates.");
    }, (error) => setLocationStatus(error.code === error.PERMISSION_DENIED ? "Location permission was denied. Allow it in your browser settings to see routes." : "Could not get your location. Check your device location settings and try again."), { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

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
    import("leaflet").then(({ LeafletMap: Map, TileLayer, Marker, DivIcon, Polyline }) => {
      if (cancelled || !mapHost.current) return;
      map = new Map(mapHost.current, { center: destination, zoom: 13, minZoom: 7, maxZoom: 19, scrollWheelZoom: true, zoomControl: true, keyboard: true });
      new TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const resortIcon = new DivIcon({ className: "resort-location-marker resort-pin", html: '<span aria-hidden="true">⌂</span>', iconSize: [38, 38], iconAnchor: [19, 19] });
      const spotIcon = new DivIcon({ className: "resort-location-marker spot-pin", html: '<span aria-hidden="true">✦</span>', iconSize: [30, 30], iconAnchor: [15, 15] });
      const markers: [number, number][] = [destination];
      const resortPopup = document.createElement("div");
      resortPopup.className = "resort-map-popup";
      const resortPopupTitle = document.createElement("strong");
      resortPopupTitle.textContent = `${resort.name}${exact ? " · resort coordinates" : " · approximate area pin"}`;
      const resortDirections = document.createElement("a");
      resortDirections.href = googleMapsDirections(destination, userLocation ?? undefined);
      resortDirections.target = "_blank";
      resortDirections.rel = "noopener noreferrer";
      resortDirections.textContent = "Open directions in Google Maps";
      resortPopup.append(resortPopupTitle, resortDirections);
      new Marker(destination, { icon: resortIcon, title: resort.name }).bindPopup(resortPopup).addTo(map!);
      if (userLocation) {
        const userIcon = new DivIcon({ className: "resort-location-marker user-pin", html: '<span aria-hidden="true">●</span>', iconSize: [30, 30], iconAnchor: [15, 15] });
        new Marker(userLocation, { icon: userIcon, title: "Your current location" }).addTo(map!);
      }
      nearby.forEach((place) => {
        const popup = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = place.name;
        const area = document.createElement("div");
        area.textContent = place.area;
        const directions = document.createElement("a");
        directions.href = googleMapsDirections([place.latitude, place.longitude], userLocation ?? undefined);
        directions.target = "_blank";
        directions.rel = "noopener noreferrer";
        directions.textContent = "Open directions in Google Maps";
        popup.append(name, area, directions);
        new Marker([place.latitude, place.longitude], { icon: spotIcon, title: place.name }).bindPopup(popup).addTo(map!);
        markers.push([place.latitude, place.longitude]);
      });
      const addRoute = (route: Route, color: string, dashed = false) => {
        new Polyline(route.coordinates, { color, weight: 5, opacity: 0.88, ...(dashed ? { dashArray: "8 7" } : {}) }).addTo(map!);
        // Repeated arrow markers make the direction of travel clear along the road geometry.
        const stride = Math.max(1, Math.floor(route.coordinates.length / 12));
        for (let index = stride; index < route.coordinates.length - 1; index += stride) {
          const point = route.coordinates[index];
          const bearing = routeBearing(point, route.coordinates[index + 1]);
          const arrow = new DivIcon({ className: "route-direction-arrow", html: '<span aria-hidden="true">➤</span>', iconSize: [20, 20], iconAnchor: [10, 10] });
          new Marker(point, { icon: arrow, rotation: bearing - 90, interactive: false, keyboard: false, zIndexOffset: 500 }).addTo(map!);
        }
      };
      routes.user && addRoute(routes.user, "#28734c");
      routes.resort && addRoute(routes.resort, "#c4744f", true);
      if (userLocation) markers.push(userLocation);
      routes.user?.coordinates.forEach((point) => markers.push(point));
      routes.resort?.coordinates.forEach((point) => markers.push(point));
      if (markers.length > 1) map.fitBounds(markers, { padding: [28, 28], maxZoom: 13 });
    }).catch(() => { if (!cancelled) setMapError(true); });
    return () => { cancelled = true; map?.remove(); };
  }, [showMap, destination[0], destination[1], resort.name, exact, nearbyKey, userLocation?.[0], userLocation?.[1], routes]);

  return <section className="resort-nearby" aria-labelledby="nearby-spots-heading">
    {showMap && <div className="resort-location-map-frame">
      <div className="resort-location-map-heading"><div><span className="eyebrow">RESORT LOCATION</span><h3>{resort.name}</h3><p>{resort.location} · {exact ? "Manager supplied coordinates" : "Approximate area location"}</p></div><div className="resort-map-actions"><a className="button resort-google-maps-link" href={googleMapsDirections(destination, userLocation ?? undefined)} target="_blank" rel="noopener noreferrer"><Navigation size={17}/>{userLocation ? "Directions from my location" : "Open in Google Maps"}</a><button type="button" className="button" onClick={locateUser}><Navigation size={17}/>{userLocation ? "Refresh my live location" : "Use my live location"}</button></div></div>
      {locationStatus && <p className="route-message" role="status">{locationStatus}</p>}
      {userLocation && <div className="route-planner"><label>Route from your location to<select value={routeTarget} onChange={(event) => setRouteTarget(event.target.value as "resort" | "spot")}><option value="resort">{resort.name}</option>{selectedSpot && <option value="spot">{selectedSpot.name}</option>}</select></label>{routeLoading && <p role="status">Calculating road routes…</p>}{routeStatus && <p className="route-error" role="status">{routeStatus}</p>}{routes.user && <p className="route-result"><Navigation size={16}/><strong>Your location to {routeTarget === "spot" && selectedSpot ? selectedSpot.name : resort.name}:</strong> {(routes.user.distance / 1000).toFixed(1)} km, {formatDuration(routes.user.duration)}</p>}{routes.resort && selectedSpot && <p className="route-result spot-route"><MapPin size={16}/><strong>{resort.name} to {selectedSpot.name}:</strong> {(routes.resort.distance / 1000).toFixed(1)} km, {formatDuration(routes.resort.duration)}</p>}</div>}
      {mapError ? <div className="bandarban-map-error" role="status">The map could not load. Check your connection and try again.</div> : <div ref={mapHost} className="resort-location-map" aria-label={`Map showing ${resort.name} and nearby tourist spots`} />}
      <p className="small-note">Nearby list distances are approximate straight-line estimates. Road routes and durations are estimates from OpenStreetMap routing data and do not include live traffic. Pins are approximate unless coordinates were supplied by the resort manager.</p>
    </div>}
    <div className="nearby-spots-list"><h3 id="nearby-spots-heading"><MapPin size={19}/>Nearby spots</h3><p>Tourist places near {resort.name}, sorted by approximate distance.</p>
      {nearby.length ? <ul>{nearby.map((place) => <li key={place.id} className={selectedSpot?.id === place.id ? "selected" : ""}><button type="button" onClick={() => { setSelectedSpotId(place.id); setRouteTarget("spot"); }} aria-pressed={selectedSpot?.id === place.id}><span><strong>{place.name}</strong><small>{place.area}</small><small className={`visitor-status visitor-${place.visitorStatus||'unknown'}`}>{place.visitorStatus==='open'?'Demo status: Open':place.visitorStatus==='closed'?'Demo status: Closed':'Demo status: Not confirmed'}</small></span><span className="nearby-distance">~{place.distance < 10 ? place.distance.toFixed(1) : Math.round(place.distance)} km</span></button></li>)}</ul> : <p className="small-note">Nearby tourist spots are not available for this area yet.</p>}
    </div>
  </section>;
}
