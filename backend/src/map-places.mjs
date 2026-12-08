import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

export const defaultMapPlaces = JSON.parse(fs.readFileSync(new URL('../../shared/map-places.json', import.meta.url), 'utf8'));
export const mapGuidance = JSON.parse(fs.readFileSync(new URL('../../shared/map-guidance.json', import.meta.url), 'utf8'));
const defaultDataVersion = 4;

export async function seedMapPlaces(db) {
  const state=await db.get("SELECT version FROM map_seed_state WHERE id='default-map-places'");
  if(state&&Number(state.version)>=defaultDataVersion)return;
  if(!state) for(const place of defaultMapPlaces) await db.run('UPDATE map_places SET is_default=1 WHERE id=?',[place.id]);
  for (const place of defaultMapPlaces) {
    const existing=await db.get('SELECT id,is_default FROM map_places WHERE id=?',[place.id]);
    const values=[place.kind,place.name,place.area,place.latitude,place.longitude,place.precision,JSON.stringify(place.nearby||[]),place.detail||'',place.visitorStatus||'unknown'];
    if(!existing) await db.run('INSERT INTO map_places (id,kind,name,area,latitude,longitude,location_precision,nearby,detail,active,is_default,visitor_status) VALUES (?,?,?,?,?,?,?,?,?,1,1,?)',[place.id,...values]);
    else if(Number(existing.is_default)===1) await db.run('UPDATE map_places SET kind=?,name=?,area=?,latitude=?,longitude=?,location_precision=?,nearby=?,detail=?,visitor_status=? WHERE id=?',[...values,place.id]);
  }
  if(state) await db.run("UPDATE map_seed_state SET version=? WHERE id='default-map-places'",[defaultDataVersion]);
  else await db.run("INSERT INTO map_seed_state (id,version) VALUES ('default-map-places',?)",[defaultDataVersion]);
}

export function mapPlaceJSON(row) {
  return {id:row.id,kind:row.kind,name:row.name,area:row.area,latitude:Number(row.latitude),longitude:Number(row.longitude),precision:row.location_precision,nearby:JSON.parse(row.nearby),detail:row.detail,active:Boolean(row.active),isDefault:Boolean(row.is_default),visitorStatus:row.visitor_status||'unknown'};
}

export const newMapPlaceId = () => randomUUID();
