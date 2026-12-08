import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import { seedMapPlaces } from './map-places.mjs';

async function seedResortRooms(tx, resort) {
  // SAIRU has its own five room listings; keep their names, rates, and inventory intact.
  if (resort.id === 'meghla' || !resort.rooms?.length) return;
  for (const [index, room] of resort.rooms.entries()) {
    const id = `${resort.id}-${room.id}`;
    const metadata = {
      type: room.type,
      description: resort.description,
      amenities: resort.amenities,
      image: resort.roomImages?.[index] || resort.roomImages?.[0] || '/images/room.jpg',
      images: resort.roomImages?.length ? [resort.roomImages[index] || resort.roomImages[0]] : ['/images/room.jpg'],
    };
    const existing = await tx.get('SELECT id, inventory, metadata FROM rooms WHERE id=?', [id]);
    if (existing) {
      const oldMetadata = JSON.parse(existing.metadata || '{}');
      await tx.run('UPDATE rooms SET name=?, price=?, capacity=?, metadata=? WHERE id=?', [
        room.name, room.price, room.capacity, JSON.stringify({ ...oldMetadata, ...metadata }), id,
      ]);
    } else {
      await tx.run('INSERT INTO rooms (id, resort_id, name, price, capacity, inventory, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        id, resort.id, room.name, room.price, room.capacity, room.inventory, JSON.stringify(metadata),
      ]);
    }
  }
}

export async function seedDemo(db) {
  await seedMapPlaces(db);
  const resorts = JSON.parse(fs.readFileSync(new URL('../../shared/resorts.json', import.meta.url), 'utf8'));
  if (await db.get('SELECT id FROM users LIMIT 1')) {
    if (await db.get("SELECT id FROM users WHERE id='demo-admin'") && await db.get("SELECT id FROM users WHERE id='demo-owner'")) {
      await db.transaction(async (tx) => {
        for (const resort of resorts) {
          const existing = await tx.get('SELECT id FROM resorts WHERE id=? AND owner_id=?', [resort.id, 'demo-owner']);
          if (existing) {
            await tx.run('UPDATE resorts SET name=?, area=?, location=?, price=?, metadata=? WHERE id=?', [resort.name,resort.area,resort.location,resort.price,JSON.stringify(resort),resort.id]);
            await seedResortRooms(tx, resort);
            if (resort.roomImages?.length) {
              const room = await tx.get('SELECT id, metadata FROM rooms WHERE id=?', [`${resort.id}-standard`]);
              if (room) {
                const metadata = JSON.parse(room.metadata);
                await tx.run('UPDATE rooms SET metadata=? WHERE id=?', [JSON.stringify({...metadata,image:resort.roomImages[0],images:resort.roomImages}), room.id]);
              }
            }
            continue;
          }
          if (await tx.get('SELECT id FROM resorts WHERE id=?', [resort.id])) continue;
          await tx.run('INSERT INTO resorts (id, owner_id, name, area, location, price, status, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [resort.id,'demo-owner',resort.name,resort.area,resort.location,resort.price,'published',JSON.stringify(resort)]);
          if (resort.id === 'meghla' || !resort.rooms?.length) {
            await tx.run('INSERT INTO rooms (id, resort_id, name, price, capacity, inventory, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)', [`${resort.id}-standard`,resort.id,resort.room,resort.price,resort.capacity,5,JSON.stringify({type:'Standard',description:resort.description,amenities:resort.amenities,image:resort.roomImages?.[0]||'/images/room.jpg',images:resort.roomImages||['/images/room.jpg']})]);
          } else await seedResortRooms(tx, resort);
        }
      });
    }
    return;
  }
  const hash = await bcrypt.hash('Bandarban123!', 12);
  await db.transaction(async (tx) => {
    for (const [id, name, email, role] of [
      ['demo-admin', 'Hub Administrator', 'admin@bandarban.demo', 'admin'],
      ['demo-owner', 'Ayesha Rahman', 'owner@bandarban.demo', 'owner'],
      ['demo-tourist', 'Shahriar Ahmed', 'traveler@bandarban.demo', 'tourist'],
    ]) await tx.run('INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)', [id,name,email,hash,role,new Date().toISOString()]);
    for (const resort of resorts) {
      await tx.run('INSERT INTO resorts (id, owner_id, name, area, location, price, status, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [resort.id,'demo-owner',resort.name,resort.area,resort.location,resort.price,'published',JSON.stringify(resort)]);
      if (resort.id === 'meghla' || !resort.rooms?.length) {
        await tx.run('INSERT INTO rooms (id, resort_id, name, price, capacity, inventory, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)', [`${resort.id}-standard`,resort.id,resort.room,resort.price,resort.capacity,5,JSON.stringify({type:'Standard',description:resort.description,amenities:resort.amenities,image:resort.roomImages?.[0]||'/images/room.jpg',images:resort.roomImages||['/images/room.jpg']})]);
      } else await seedResortRooms(tx, resort);
    }
  });
}
