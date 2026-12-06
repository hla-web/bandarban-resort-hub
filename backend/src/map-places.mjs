import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

export const defaultMapPlaces = JSON.parse(fs.readFileSync(new URL('../../shared/map-places.json', import.meta.url), 'utf8'));

export async function seedMapPlaces(db) {
  const insert = db.dialect === 'mysql'
    ? 'INSERT IGNORE INTO map_places (id,kind,name,area,latitude,longitude,location_precision,nearby,detail,active) VALUES (?,?,?,?,?,?,?,?,?,1)'
    : 'INSERT OR IGNORE INTO map_places (id,kind,name,area,latitude,longitude,location_precision,nearby,detail,active) VALUES (?,?,?,?,?,?,?,?,?,1)';
  for (const place of defaultMapPlaces) {
    await db.run(insert, [place.id,place.kind,place.name,place.area,place.latitude,place.longitude,place.precision,JSON.stringify(place.nearby||[]),place.detail||'']);
  }
}

export function mapPlaceJSON(row) {
  return {id:row.id,kind:row.kind,name:row.name,area:row.area,latitude:Number(row.latitude),longitude:Number(row.longitude),precision:row.location_precision,nearby:JSON.parse(row.nearby),detail:row.detail,active:Boolean(row.active)};
}

export const newMapPlaceId = () => randomUUID();
