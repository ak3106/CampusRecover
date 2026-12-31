import Location from '../src/models/Location.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

const input = process.env.SEED_LOCATIONS_JSON;
if (!input) throw new Error('SEED_LOCATIONS_JSON is required, for example [{"name":"Library","buildingOrZone":"Academic Block"}]');

let locations;
try { locations = JSON.parse(input); } catch { throw new Error('SEED_LOCATIONS_JSON must be valid JSON'); }
if (!Array.isArray(locations) || !locations.length) throw new Error('SEED_LOCATIONS_JSON must be a non-empty array');

await connectDatabase();
const byName = new Map();
for (const entry of locations) {
  const location = await Location.findOneAndUpdate(
    { name: entry.name },
    { $set: { description: entry.description, buildingOrZone: entry.buildingOrZone, isActive: entry.isActive !== false } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true },
  );
  byName.set(location.name, location);
}
for (const entry of locations) {
  const location = byName.get(entry.name);
  location.nearbyLocations = (entry.nearbyNames || []).map((name) => byName.get(name)?._id).filter(Boolean);
  await location.save();
}
console.log(`Seeded ${locations.length} campus locations`);
await disconnectDatabase();
