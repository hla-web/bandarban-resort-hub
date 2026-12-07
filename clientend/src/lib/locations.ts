export type Coordinates = [number, number];

export function areaCoordinates(area: string, location: string): Coordinates | null {
  const match = (value: string): Coordinates | null => {
    const text = value.toLowerCase();
    if (text.includes("nilgiri")) return [21.976, 92.42];
    if (text.includes("nilachal") || text.includes("nilachol")) return [22.1672, 92.2135];
    if (text.includes("chimbuk")) return [22.0576, 92.2549];
    if (text.includes("milon")) return [22.125, 92.232];
    if (text.includes("lama") || text.includes("mirinja")) return [21.743, 92.177];
    if (text.includes("meghla")) return [22.181, 92.197];
    if (text.includes("thanchi")) return [21.785, 92.469];
    if (text.includes("ruma")) return [21.95, 92.503];
    if (text.includes("baro mile") || text.includes("shualock")) return [22.105, 92.245];
    if (text.includes("bandarban") || text.includes("sadar")) return [22.195, 92.218];
    return null;
  };
  return match(area) ?? match(location);
}

export function resortCoordinates(area: string, location: string, latitude?: number | null, longitude?: number | null): Coordinates {
  if (typeof latitude === "number" && typeof longitude === "number") return [latitude, longitude];
  return areaCoordinates(area, location) ?? [22.195, 92.218];
}

export function distanceKm(from: Coordinates, to: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat1 = radians(from[0]), lon1 = radians(from[1]);
  const lat2 = radians(to[0]), lon2 = radians(to[1]);
  const latDelta = lat2 - lat1;
  const lonDelta = lon2 - lon1;
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(lonDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
