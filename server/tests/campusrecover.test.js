import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'test-secret-for-campusrecover';
process.env.BCRYPT_ROUNDS = '4';

let app;
let User;
let Location;
let Item;
let Claim;
let Handover;
let mongoServer;
let location;

const password = 'Password123!';

function cookieFrom(response) {
  return response.headers['set-cookie']?.[0]?.split(';')[0];
}

async function registerStudent(enrollmentNumber, name = enrollmentNumber) {
  const response = await request(app).post('/api/auth/register/student').send({
    name,
    enrollmentNumber,
    password,
    department: 'Computer Science',
    course: 'B.Tech',
    semester: 6,
  });
  return { response, cookie: cookieFrom(response) };
}

async function createDirectUser({ role = 'STUDENT', enrollmentNumber, email, name = role } = {}) {
  return User.create({
    name,
    enrollmentNumber,
    email,
    password: await bcrypt.hash(password, 4),
    role,
    department: 'Computer Science',
    course: 'B.Tech',
    semester: 6,
    isVerified: true,
    isActive: true,
  });
}

async function loginStudent(enrollmentNumber) {
  const response = await request(app).post('/api/auth/login/student').send({ enrollmentNumber, password });
  return cookieFrom(response);
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  ({ default: app } = await import('../src/app.js'));
  ({ default: User } = await import('../src/models/User.js'));
  ({ default: Location } = await import('../src/models/Location.js'));
  ({ default: Item } = await import('../src/models/Item.js'));
  ({ default: Claim } = await import('../src/models/Claim.js'));
  ({ default: Handover } = await import('../src/models/Handover.js'));
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.syncIndexes()));
}, 120000);

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.deleteMany({})));
  location = await Location.create({ name: 'Central Library', buildingOrZone: 'Academic Block', isActive: true });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('CampusRecover authentication', () => {
  test('registers a student and rejects invalid or duplicate enrollment numbers', async () => {
    const first = await registerStudent('RU1234567890', 'First Student');
    expect(first.response.status).toBe(201);
    expect(first.response.body.data.user).not.toHaveProperty('password');

    const invalid = await request(app).post('/api/auth/register/student').send({
      name: 'Invalid Student', enrollmentNumber: 'INVALID', password, department: 'CS', course: 'B.Tech',
    });
    expect(invalid.status).toBe(400);

    const duplicate = await registerStudent('RU1234567890', 'Duplicate Student');
    expect(duplicate.response.status).toBe(409);
  });

  test('authenticates staff and blocks students from administrator routes', async () => {
    await createDirectUser({ role: 'STAFF', email: 'staff@university.edu', name: 'Staff Member' });
    const staffLogin = await request(app).post('/api/auth/login/staff').send({ email: 'staff@university.edu', password });
    expect(staffLogin.status).toBe(200);

    const student = await registerStudent('RU1234567891');
    const adminResponse = await request(app).get('/api/admin/dashboard').set('Cookie', student.cookie);
    expect(adminResponse.status).toBe(403);
  });
});

describe('Items and matching', () => {
  test('reports, filters, and matches lost and found items', async () => {
    const lostReporter = await registerStudent('RU1234567892', 'Lost Reporter');
    const foundReporter = await registerStudent('RU1234567893', 'Found Reporter');
    const lostDate = '2026-12-20T10:00:00.000Z';
    const foundDate = '2026-12-22T10:00:00.000Z';

    const lost = await request(app).post('/api/items/lost').set('Cookie', lostReporter.cookie).send({
      title: 'Blue laptop', description: 'A blue laptop with a sticker', category: 'Electronics', location: location._id.toString(), eventDate: lostDate,
    });
    expect(lost.status).toBe(201);

    const found = await request(app).post('/api/items/found').set('Cookie', foundReporter.cookie).send({
      title: 'Laptop found near library', description: 'Blue laptop found on a reading desk', category: 'electronics', location: location._id.toString(), eventDate: foundDate,
    });
    expect(found.status).toBe(201);

    const filtered = await request(app).get('/api/items?type=LOST&category=electronics').set('Cookie', foundReporter.cookie);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.items).toHaveLength(1);

    const matches = await request(app).get(`/api/items/${found.body.data.item.id}/matches`).set('Cookie', foundReporter.cookie);
    expect(matches.status).toBe(200);
    expect(matches.body.data.matches).toHaveLength(1);
    expect(matches.body.data.matches[0].matchReasons).toEqual(expect.arrayContaining(['Location matches exactly']));
    expect(matches.body.data.disclaimer).toMatch(/do not prove ownership/i);
  });
});

describe('Claims and handovers', () => {
  test('enforces claim authorization, prevents duplicate approval, and completes a direct handover once', async () => {
    const finder = await registerStudent('RU1234567894', 'Finder');
    const claimant = await registerStudent('RU1234567895', 'Claimant');
    const secondClaimant = await registerStudent('RU1234567896', 'Second Claimant');

    const found = await request(app).post('/api/items/found').set('Cookie', finder.cookie).send({
      title: 'Black wallet', description: 'Wallet found in the cafeteria', category: 'wallet', location: location._id.toString(), eventDate: '2026-12-28T10:00:00.000Z',
    });
    expect(found.status).toBe(201);

    const invalidOwnClaim = await request(app).post('/api/claims').set('Cookie', finder.cookie).send({ item: found.body.data.item.id, answers: { color: 'black' } });
    expect(invalidOwnClaim.status).toBe(400);

    const claim = await request(app).post('/api/claims').set('Cookie', claimant.cookie).send({ item: found.body.data.item.id, answers: { engraving: 'inside flap', contents: 'student card' } });
    expect(claim.status).toBe(201);

    const unauthorizedReview = await request(app).patch(`/api/claims/${claim.body.data.claim.id}/review`).set('Cookie', claimant.cookie).send({ status: 'APPROVED' });
    expect(unauthorizedReview.status).toBe(403);

    const approved = await request(app).patch(`/api/claims/${claim.body.data.claim.id}/review`).set('Cookie', finder.cookie).send({ status: 'APPROVED', reviewNotes: 'Ownership details checked' });
    expect(approved.status).toBe(200);

    const secondClaim = await request(app).post('/api/claims').set('Cookie', secondClaimant.cookie).send({ item: found.body.data.item.id, answers: { engraving: 'different answer' } });
    expect(secondClaim.status).toBe(201);
    const duplicateApproval = await request(app).patch(`/api/claims/${secondClaim.body.data.claim.id}/review`).set('Cookie', finder.cookie).send({ status: 'APPROVED' });
    expect(duplicateApproval.status).toBe(409);

    const handover = await request(app).post('/api/handovers').set('Cookie', finder.cookie).send({ claim: claim.body.data.claim.id, method: 'DIRECT' });
    expect(handover.status).toBe(201);
    const claimantCompletion = await request(app).patch(`/api/handovers/${handover.body.data.handover.id}/complete`).set('Cookie', claimant.cookie);
    expect(claimantCompletion.status).toBe(403);
    const completed = await request(app).patch(`/api/handovers/${handover.body.data.handover.id}/complete`).set('Cookie', finder.cookie);
    expect(completed.status).toBe(200);
    const repeated = await request(app).patch(`/api/handovers/${handover.body.data.handover.id}/complete`).set('Cookie', finder.cookie);
    expect(repeated.status).toBe(409);

    const updatedItem = await Item.findById(found.body.data.item.id);
    expect(updatedItem.itemStatus).toBe('RETURNED');
    expect(await Handover.countDocuments({ status: 'COMPLETED' })).toBe(1);
  });

  test('restricts office handovers to administrators and completes the office workflow', async () => {
    const finder = await registerStudent('RU1234567900', 'Office Finder');
    const claimant = await registerStudent('RU1234567901', 'Office Claimant');
    const adminUser = await createDirectUser({ role: 'ADMIN', email: 'admin@university.edu', name: 'Campus Admin' });
    const adminLogin = await request(app).post('/api/auth/login/staff').send({ email: adminUser.email, password });
    const adminCookie = cookieFrom(adminLogin);

    const found = await request(app).post('/api/items/found').set('Cookie', finder.cookie).send({
      title: 'Silver watch', description: 'Watch found at the reception desk', category: 'accessories', location: location._id.toString(), eventDate: '2026-12-28T10:00:00.000Z',
    });
    const claim = await request(app).post('/api/claims').set('Cookie', claimant.cookie).send({ item: found.body.data.item.id, answers: { strap: 'black leather' } });
    await request(app).patch(`/api/claims/${claim.body.data.claim.id}/review`).set('Cookie', finder.cookie).send({ status: 'APPROVED' });

    const ordinaryOffice = await request(app).post('/api/handovers').set('Cookie', finder.cookie).send({ claim: claim.body.data.claim.id, method: 'OFFICE' });
    expect(ordinaryOffice.status).toBe(403);
    const office = await request(app).post('/api/handovers').set('Cookie', adminCookie).send({ claim: claim.body.data.claim.id, method: 'OFFICE' });
    expect(office.status).toBe(201);
    const completed = await request(app).patch(`/api/handovers/${office.body.data.handover.id}/complete`).set('Cookie', adminCookie);
    expect(completed.status).toBe(200);
    expect((await Item.findById(found.body.data.item.id)).itemStatus).toBe('RETURNED');
  });
});

describe('Notification privacy', () => {
  test('only allows a notification recipient to read or mutate their notifications', async () => {
    const finder = await registerStudent('RU1234567897', 'Notification Finder');
    const claimant = await registerStudent('RU1234567898', 'Notification Claimant');
    const found = await request(app).post('/api/items/found').set('Cookie', finder.cookie).send({
      title: 'Red notebook', description: 'Notebook found in lab', category: 'stationery', location: location._id.toString(), eventDate: '2026-12-29T10:00:00.000Z',
    });
    await request(app).post('/api/claims').set('Cookie', claimant.cookie).send({ item: found.body.data.item.id, answers: { firstPage: 'physics notes' } });

    const finderNotifications = await request(app).get('/api/notifications').set('Cookie', finder.cookie);
    expect(finderNotifications.status).toBe(200);
    expect(finderNotifications.body.data.notifications.length).toBeGreaterThan(0);
    const notificationId = finderNotifications.body.data.notifications[0]._id;
    const claimantCannotRead = await request(app).patch(`/api/notifications/${notificationId}/read`).set('Cookie', claimant.cookie);
    expect(claimantCannotRead.status).toBe(404);
  });
});
