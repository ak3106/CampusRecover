import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';
import Location from '../src/models/Location.js';
import Item from '../src/models/Item.js';
import Claim from '../src/models/Claim.js';
import Handover from '../src/models/Handover.js';
import Notification from '../src/models/Notification.js';
import AuditLog from '../src/models/AuditLog.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { CLAIM_STATUSES, CUSTODY_STATUSES, HANDOVER_METHODS, HANDOVER_STATUSES, ITEM_STATUSES, ITEM_TYPES, ROLES } from '../src/constants.js';

// Safe to run repeatedly: demo records are located by stable email, enrollment,
// location name, item title, handover reference and notification/audit identity.
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'CampusRecover!2026';
const daysAgo = (days, hour = 10) => { const date = new Date(); date.setDate(date.getDate() - days); date.setHours(hour, 0, 0, 0); return date; };
const image = (url, publicId) => ({ url, publicId });

const locationSeeds = [
  { name: 'Central Library', buildingOrZone: 'Academic Block', description: 'Main library and reading rooms', nearbyNames: ['Innovation Lab', 'Student Cafeteria'] },
  { name: 'Student Cafeteria', buildingOrZone: 'Student Commons', description: 'Food court and seating area', nearbyNames: ['Central Library', 'Main Gate'] },
  { name: 'Innovation Lab', buildingOrZone: 'Tech Block', description: 'Labs, studios and maker spaces', nearbyNames: ['Central Library'] },
  { name: 'Sports Complex', buildingOrZone: 'North Campus', description: 'Indoor and outdoor sports facilities', nearbyNames: ['Main Gate'] },
  { name: 'Main Gate', buildingOrZone: 'Campus Entry', description: 'Reception and security desk', nearbyNames: ['Student Cafeteria', 'Sports Complex'] },
];

async function upsertUser({ name, email, enrollmentNumber, role, department, course, semester }) {
  const filter = email ? { email: email.toLowerCase() } : { enrollmentNumber: enrollmentNumber.toUpperCase() };
  return User.findOneAndUpdate(filter, {
    $set: {
      name, email: email?.toLowerCase(), enrollmentNumber: enrollmentNumber?.toUpperCase(), role,
      department, course, semester, isVerified: true, isActive: true,
      password: await bcrypt.hash(DEMO_PASSWORD, config.bcryptRounds),
    },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
}

async function upsertLocation(seed, byName) {
  const location = await Location.findOneAndUpdate({ name: seed.name }, {
    $set: { description: seed.description, buildingOrZone: seed.buildingOrZone, isActive: true },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
  byName.set(location.name, location);
  return location;
}

async function upsertItem({ title, description, type, category, location, additionalLocationDetails, eventDate, reportedBy, images, custodyStatus = CUSTODY_STATUSES.NOT_APPLICABLE, itemStatus = ITEM_STATUSES.OPEN, isSensitive = false, estimatedValue }) {
  return Item.findOneAndUpdate({ title, reportedBy }, {
    $set: { description, type, category, location, additionalLocationDetails, eventDate, images, custodyStatus, itemStatus, isSensitive, estimatedValue },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
}

async function upsertNotification({ recipient, title, message, type, relatedItem }) {
  return Notification.findOneAndUpdate({ recipient, title, relatedItem }, {
    $set: { message, type, isRead: false },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
}

async function upsertAudit({ performedBy, action, entityType, entityId, newState }) {
  return AuditLog.findOneAndUpdate({ performedBy, action, entityType, entityId }, {
    $set: { newState, createdAt: daysAgo(1, 12) },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
}

try {
  await connectDatabase();

  const [student, faculty, admin] = await Promise.all([
    upsertUser({ name: 'Akshat Sharma', email: 'student.demo@renaissance.ac.in', enrollmentNumber: 'RU2025000001', role: ROLES.STUDENT, department: 'School of Technology', course: 'B.Tech Computer Science', semester: 5 }),
    upsertUser({ name: 'Dr. Meera Kulkarni', email: 'faculty.demo@renaissance.ac.in', role: ROLES.STAFF, department: 'School of Technology', course: 'Faculty / Staff' }),
    upsertUser({ name: 'Campus Administration', email: 'admin.demo@renaissance.ac.in', role: ROLES.ADMIN, department: 'University Administration', course: 'Administrator' }),
  ]);

  const locations = new Map();
  for (const seed of locationSeeds) await upsertLocation(seed, locations);
  for (const seed of locationSeeds) {
    const location = locations.get(seed.name);
    location.nearbyLocations = seed.nearbyNames.map((name) => locations.get(name)?._id).filter(Boolean);
    await location.save();
  }

  const library = locations.get('Central Library');
  const cafeteria = locations.get('Student Cafeteria');
  const innovationLab = locations.get('Innovation Lab');
  const sports = locations.get('Sports Complex');
  const mainGate = locations.get('Main Gate');

  const foundLaptop = await upsertItem({
    title: 'Space grey MacBook Air',
    description: 'A 13-inch laptop with a small white sticker near the trackpad. Found near the library charging table.',
    type: ITEM_TYPES.FOUND, category: 'electronics', location: library._id,
    additionalLocationDetails: 'Second floor, east reading room', eventDate: daysAgo(3), reportedBy: faculty._id,
    images: [image('https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80', 'demo-laptop')],
    custodyStatus: CUSTODY_STATUSES.WITH_FINDER,
  });
  const foundWallet = await upsertItem({
    title: 'Brown leather wallet found',
    description: 'Compact brown leather wallet found near the project showcase desk. Ownership is verified through private details.',
    type: ITEM_TYPES.FOUND, category: 'personal', location: innovationLab._id,
    additionalLocationDetails: 'Innovation Lab reception desk', eventDate: daysAgo(1), reportedBy: faculty._id,
    images: [image('https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80', 'demo-found-wallet')],
    custodyStatus: CUSTODY_STATUSES.WITH_FINDER,
  });
  const foundKeys = await upsertItem({
    title: 'Black keychain with 3 keys',
    description: 'Black leather key holder with three silver keys and a small red tag.',
    type: ITEM_TYPES.FOUND, category: 'keys', location: cafeteria._id,
    additionalLocationDetails: 'Left on the window-side table', eventDate: daysAgo(4), reportedBy: faculty._id,
    images: [image('https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=900&q=80', 'demo-keys')],
    custodyStatus: CUSTODY_STATUSES.WITH_OFFICE,
  });
  const lostWallet = await upsertItem({
    title: 'Brown leather wallet',
    description: 'Compact brown leather wallet. Owner can verify the contents privately during claim review.',
    type: ITEM_TYPES.LOST, category: 'personal', location: innovationLab._id,
    additionalLocationDetails: 'Near the project showcase desk', eventDate: daysAgo(2), reportedBy: student._id,
    images: [image('https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80', 'demo-wallet')],
    custodyStatus: CUSTODY_STATUSES.NOT_APPLICABLE,
  });
  const lostBottle = await upsertItem({
    title: 'Matte black steel bottle',
    description: 'Black insulated bottle with a small orange band around the lid.',
    type: ITEM_TYPES.LOST, category: 'accessories', location: sports._id,
    additionalLocationDetails: 'Bleachers beside court 2', eventDate: daysAgo(5), reportedBy: student._id,
    images: [image('https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80', 'demo-bottle')],
    custodyStatus: CUSTODY_STATUSES.NOT_APPLICABLE,
  });

  const approvedClaim = await Claim.findOneAndUpdate({ item: foundLaptop._id, claimant: student._id }, {
    $set: { answers: { identifyingDetail: 'A small white sticker sits beside the trackpad; the owner can identify the login wallpaper privately.' }, status: CLAIM_STATUSES.APPROVED, requiresAdminReview: false, isDisputed: false, reviewedBy: faculty._id, reviewedAt: daysAgo(1, 10), reviewNotes: 'Verification details matched the item held by the finder.' },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
  const reviewClaim = await Claim.findOneAndUpdate({ item: foundKeys._id, claimant: student._id }, {
    $set: { answers: { identifyingDetail: 'The third key has a tiny blue paint mark near the bow.' }, status: CLAIM_STATUSES.UNDER_REVIEW, requiresAdminReview: false, isDisputed: false },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });

  const handover = await Handover.findOneAndUpdate({ handoverReference: 'RU-DEMO-HAND-0001' }, {
    $set: { item: foundLaptop._id, claim: approvedClaim._id, method: HANDOVER_METHODS.DIRECT, releasedBy: faculty._id, receivedBy: student._id, verifiedBy: undefined, status: HANDOVER_STATUSES.PENDING, completedAt: undefined },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });

  // ---------------------------------------------------------------------------
  // Additional demo data
  // ---------------------------------------------------------------------------

  // Uses the first status defined in constants.js, otherwise the fallback, so
  // schema enum validation never receives an unknown value.
  const pick = (source, keys, fallback) => keys.map((key) => source[key]).find(Boolean) ?? fallback;

  const CLAIM_PENDING = pick(CLAIM_STATUSES, ['PENDING', 'SUBMITTED'], CLAIM_STATUSES.UNDER_REVIEW);
  const CLAIM_REJECTED = pick(CLAIM_STATUSES, ['REJECTED', 'DENIED'], CLAIM_STATUSES.UNDER_REVIEW);
  const HANDOVER_DONE = pick(HANDOVER_STATUSES, ['COMPLETED', 'CONFIRMED'], HANDOVER_STATUSES.PENDING);
  const ITEM_RETURNED = pick(ITEM_STATUSES, ['RETURNED', 'RESOLVED', 'CLOSED'], ITEM_STATUSES.OPEN);
  const CUSTODY_RETURNED = pick(CUSTODY_STATUSES, ['RETURNED', 'HANDED_OVER', 'WITH_OWNER'], CUSTODY_STATUSES.NOT_APPLICABLE);

  const people = { student, faculty, admin };
  const placeholder = (slug) => image(`https://placehold.co/900x600/png?text=${encodeURIComponent(slug.replaceAll('-', ' '))}`, `demo-${slug}`);
  const { FOUND, LOST } = ITEM_TYPES;
  const { WITH_FINDER, WITH_OFFICE, NOT_APPLICABLE } = CUSTODY_STATUSES;

  // [slug, title, description, type, category, location, details, daysAgo, reporter, custody, extras]
  const itemSeeds = [
    ['scientific-calculator', 'Casio scientific calculator', 'Black scientific calculator with a name label partly peeled off.', FOUND, 'electronics', library, 'Ground floor study desks', 12, 'faculty', WITH_OFFICE, { claim: { by: 'student', outcome: 'returned', detail: 'Two initials are scratched inside the slide cover.' } }],
    ['wireless-earbuds', 'White wireless earbuds case', 'Small white charging case with a cartoon sticker.', FOUND, 'electronics', cafeteria, 'Under a bench near the juice counter', 10, 'faculty', WITH_OFFICE, { claim: { by: 'student', outcome: 'returned', detail: 'The case is paired under the name "AS Buds".' } }],
    ['blue-umbrella', 'Navy blue folding umbrella', 'Compact umbrella with a wooden handle.', FOUND, 'accessories', mainGate, 'Visitor bench at reception', 15, 'admin', WITH_OFFICE, { claim: { by: 'faculty', outcome: 'returned', detail: 'One rib is bent and tied with white thread.' } }],
    ['student-id-card', 'Student ID card holder', 'Clear card holder with a student ID and a green lanyard.', FOUND, 'personal', mainGate, 'Handed in at the security desk', 8, 'admin', WITH_OFFICE, { isSensitive: true, claim: { by: 'student', outcome: 'returned', detail: 'A bus pass is tucked behind the ID card.' } }],
    ['reading-glasses', 'Black-framed reading glasses', 'Rectangular glasses inside a grey hard case.', FOUND, 'accessories', library, 'Periodicals section', 9, 'faculty', WITH_FINDER, { claim: { by: 'student', outcome: 'returned', detail: 'The optician name inside the case can be stated privately.' } }],
    ['usb-drive', '64 GB USB drive', 'Metal USB drive on a short black loop.', FOUND, 'electronics', innovationLab, 'Computer station 6', 7, 'faculty', WITH_FINDER, { claim: { by: 'student', outcome: 'approved', detail: 'It holds a folder named after a semester 5 mini project.' } }],
    ['sports-watch', 'Black sports watch', 'Digital watch with a silicone strap.', FOUND, 'accessories', sports, 'Changing room bench', 6, 'admin', WITH_OFFICE, { claim: { by: 'faculty', outcome: 'approved', detail: 'The alarm is set for 5:45 AM.' } }],
    ['grey-backpack', 'Grey laptop backpack', 'Grey backpack with two front zip pockets.', FOUND, 'personal', library, 'Locker area', 5, 'faculty', WITH_OFFICE, { claim: { by: 'student', outcome: 'review', detail: 'The inner pocket has a blue spiral notebook.' } }],
    ['bike-key', 'Motorcycle key with blue tag', 'Single vehicle key on a blue plastic tag.', FOUND, 'keys', mainGate, 'Two-wheeler parking', 3, 'admin', WITH_OFFICE, { claim: { by: 'student', outcome: 'pending', detail: 'The tag has the last two digits of the vehicle written on it.' } }],
    ['power-bank', 'Black power bank', 'Slim power bank with a short white cable.', FOUND, 'electronics', cafeteria, 'Table near the food counter', 4, 'faculty', WITH_FINDER, { claim: { by: 'student', outcome: 'pending', detail: 'There is a deep scratch beside the charging port.' } }],
    ['silver-bracelet', 'Silver chain bracelet', 'Thin silver bracelet with a small charm.', FOUND, 'accessories', sports, 'Near the badminton court', 11, 'faculty', WITH_OFFICE, { claim: { by: 'student', outcome: 'rejected', detail: 'I think the charm is a star.' } }],
    ['lab-keys', 'Lab locker keys on green ring', 'Two small keys on a green split ring.', FOUND, 'keys', innovationLab, 'Electronics workbench', 2, 'faculty', WITH_FINDER],
    ['red-bottle', 'Red sipper bottle', 'Red plastic sipper with a flip lid.', FOUND, 'accessories', sports, 'Beside the football ground', 6, 'admin', WITH_OFFICE],
    ['drawing-kit', 'Geometry drawing kit', 'Blue pouch with compass, set squares and pencils.', FOUND, 'personal', cafeteria, 'Window-side counter', 13, 'faculty', WITH_OFFICE],
    ['laptop-charger', '65W laptop charger', 'Black USB-C charger with a braided cable.', FOUND, 'electronics', library, 'Charging table, first floor', 1, 'faculty', WITH_FINDER],
    ['black-headphones', 'Black over-ear headphones', 'Foldable headphones with worn ear cushions.', LOST, 'electronics', library, 'Silent reading zone', 3, 'student', NOT_APPLICABLE],
    ['hostel-keys', 'Hostel room keys', 'Two keys on a ring with a football keychain.', LOST, 'keys', sports, 'Near the basketball court', 4, 'student', NOT_APPLICABLE],
    ['blue-notebook', 'Blue project notebook', 'A5 hardbound notebook with circuit sketches.', LOST, 'personal', innovationLab, 'Prototype bench', 6, 'student', NOT_APPLICABLE],
    ['denim-jacket', 'Light blue denim jacket', 'Jacket with an enamel pin on the collar.', LOST, 'accessories', cafeteria, 'Back of a chair', 7, 'student', NOT_APPLICABLE],
    ['faculty-pendrive', 'Silver pen drive with lecture notes', 'Silver drive with a red cap.', LOST, 'electronics', innovationLab, 'Seminar room', 5, 'faculty', NOT_APPLICABLE],
    ['faculty-spectacles', 'Gold-rimmed spectacles', 'Round spectacles in a brown pouch.', LOST, 'accessories', library, 'Staff reading desk', 2, 'faculty', NOT_APPLICABLE],
    ['office-keys', 'Office cabinet keys', 'Three keys with a numbered brass tag.', LOST, 'keys', mainGate, 'Reception counter', 1, 'admin', NOT_APPLICABLE],
    ['graphing-tablet', 'Small drawing tablet', 'Black pen tablet with a stylus in a sleeve.', LOST, 'electronics', innovationLab, 'Design studio', 9, 'student', NOT_APPLICABLE],
  ];

  const outcomes = {
    returned: { status: CLAIM_STATUSES.APPROVED, handover: HANDOVER_DONE, note: 'Private details matched. Item released to the claimant.' },
    approved: { status: CLAIM_STATUSES.APPROVED, handover: HANDOVER_STATUSES.PENDING, note: 'Private details matched. Awaiting handover.' },
    review: { status: CLAIM_STATUSES.UNDER_REVIEW },
    pending: { status: CLAIM_PENDING },
    rejected: { status: CLAIM_REJECTED, note: 'The description did not match the item.' },
  };

  let extraClaims = 0;
  let handoverNumber = 1; // 0001 is the original handover above

  for (const [slug, title, description, type, category, place, details, age, reporterKey, custody, extras = {}] of itemSeeds) {
    const reporter = people[reporterKey];
    const outcome = extras.claim && outcomes[extras.claim.outcome];
    const completed = extras.claim?.outcome === 'returned' && HANDOVER_DONE !== HANDOVER_STATUSES.PENDING;

    const item = await upsertItem({
      title, description, type, category, location: place._id, additionalLocationDetails: details,
      eventDate: daysAgo(age), reportedBy: reporter._id, images: [placeholder(slug)],
      custodyStatus: completed ? CUSTODY_RETURNED : custody,
      itemStatus: completed ? ITEM_RETURNED : ITEM_STATUSES.OPEN,
      isSensitive: Boolean(extras.isSensitive),
    });

    if (!outcome) continue;

    const claimant = people[extras.claim.by];
    const reviewed = Boolean(outcome.note);
    const claim = await Claim.findOneAndUpdate({ item: item._id, claimant: claimant._id }, {
      $set: {
        answers: { identifyingDetail: extras.claim.detail }, status: outcome.status, requiresAdminReview: false, isDisputed: false,
        reviewedBy: reviewed ? reporter._id : undefined, reviewedAt: reviewed ? daysAgo(age - 1) : undefined, reviewNotes: outcome.note,
      },
    }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
    extraClaims += 1;

    if (!outcome.handover) continue;

    handoverNumber += 1;
    await Handover.findOneAndUpdate({ handoverReference: `RU-DEMO-HAND-${String(handoverNumber).padStart(4, '0')}` }, {
      $set: {
        item: item._id, claim: claim._id, method: HANDOVER_METHODS.DIRECT, releasedBy: reporter._id, receivedBy: claimant._id,
        verifiedBy: completed ? admin._id : undefined, status: outcome.handover, completedAt: completed ? daysAgo(age - 2) : undefined,
      },
    }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true });
  }

  await Promise.all([
    upsertNotification({ recipient: student._id, title: 'Potential match found', message: 'Your lost wallet may be related to a report near the Innovation Lab.', type: 'MATCH_FOUND', relatedItem: foundWallet._id }),
    upsertNotification({ recipient: student._id, title: 'Claim approved', message: 'Your ownership claim for the Space grey MacBook Air was approved.', type: 'CLAIM_APPROVED', relatedItem: foundLaptop._id }),
    upsertNotification({ recipient: student._id, title: 'Handover pending', message: `Handover ${handover.handoverReference} is ready for the final confirmation.`, type: 'HANDOVER_PENDING', relatedItem: foundLaptop._id }),
    upsertNotification({ recipient: faculty._id, title: 'New claim to review', message: 'A student has submitted an ownership claim for the black keychain.', type: 'NEW_CLAIM', relatedItem: foundKeys._id }),
    upsertNotification({ recipient: admin._id, title: 'Demo workspace ready', message: 'Sample reports, claims, handover and audit events have been seeded.', type: 'SYSTEM_UPDATE' }),
  ]);

  await Promise.all([
    upsertAudit({ performedBy: student._id, action: 'ITEM_CREATED', entityType: 'Item', entityId: lostWallet._id, newState: { type: ITEM_TYPES.LOST, itemStatus: ITEM_STATUSES.OPEN } }),
    upsertAudit({ performedBy: faculty._id, action: 'CLAIM_APPROVED', entityType: 'Claim', entityId: approvedClaim._id, newState: { status: CLAIM_STATUSES.APPROVED } }),
    upsertAudit({ performedBy: faculty._id, action: 'HANDOVER_CREATED', entityType: 'Handover', entityId: handover._id, newState: { method: HANDOVER_METHODS.DIRECT, status: HANDOVER_STATUSES.PENDING } }),
    upsertAudit({ performedBy: student._id, action: 'CLAIM_CREATED', entityType: 'Claim', entityId: reviewClaim._id, newState: { status: CLAIM_STATUSES.UNDER_REVIEW } }),
  ]);

  console.log('\nCampusRecover demo data seeded successfully.');
  console.log(`Student: ${student.enrollmentNumber} / ${DEMO_PASSWORD}`);
  console.log(`Faculty: ${faculty.email} / ${DEMO_PASSWORD}`);
  console.log(`Admin:   ${admin.email} / ${DEMO_PASSWORD}`);
  console.log(`Items: ${5 + itemSeeds.length} | Claims: ${2 + extraClaims} | Handovers: ${handoverNumber}`);
  console.log('Collections covered: users, locations, items, claims, handovers, notifications, audit logs.\n');
} finally {
  await disconnectDatabase();
}
