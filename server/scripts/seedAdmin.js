import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { ROLES } from '../src/constants.js';

const email = process.env.SEED_ADMIN_EMAIL;
const password = process.env.SEED_ADMIN_PASSWORD;
const name = process.env.SEED_ADMIN_NAME || 'CampusRecover Administrator';

if (!email || !password) throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required');

await connectDatabase();
const existing = await User.findOne({ email: email.toLowerCase() });
if (existing) throw new Error('An account with SEED_ADMIN_EMAIL already exists');
const user = await User.create({
  name,
  email: email.toLowerCase(),
  password: await bcrypt.hash(password, config.bcryptRounds),
  role: ROLES.ADMIN,
  isVerified: true,
  isActive: true,
});
console.log(`Seeded administrator ${user.email}`);
await disconnectDatabase();
