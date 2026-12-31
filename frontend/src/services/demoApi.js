import { assets } from '../config/assets';

const uid = (name) => `demo-${name}`;
const locations = [
  { id: uid('library'), name: 'Central Library', buildingOrZone: 'Academic Block', description: 'Main library and reading rooms', isActive: true },
  { id: uid('cafeteria'), name: 'Student Cafeteria', buildingOrZone: 'Student Commons', description: 'Food court and seating area', isActive: true },
  { id: uid('innovation'), name: 'Innovation Lab', buildingOrZone: 'Tech Block', description: 'Labs, studios and maker spaces', isActive: true },
  { id: uid('sports'), name: 'Sports Complex', buildingOrZone: 'North Campus', description: 'Indoor and outdoor sports facilities', isActive: true },
  { id: uid('main-gate'), name: 'Main Gate', buildingOrZone: 'Campus Entry', description: 'Reception and security desk', isActive: true },
];

let currentUser = {
  id: uid('akshat'), name: 'Akshat Sharma', enrollmentNumber: 'RU2025000001', role: 'STUDENT',
  department: 'School of Technology', course: 'B.Tech Computer Science', semester: 5,
  email: 'student.demo@renaissance.ac.in', isVerified: true, isActive: true,
};

let items = [
  { id: uid('laptop'), title: 'Space grey MacBook Air', description: 'A 13-inch laptop with a small white sticker near the trackpad. Found near the library charging table.', type: 'FOUND', category: 'electronics', images: [{ url: assets.itemImages.laptop, publicId: 'demo-laptop' }], location: locations[0], additionalLocationDetails: 'Second floor, east reading room', eventDate: '2026-12-28T00:00:00.000Z', reportedBy: { name: 'Riya Mehta', role: 'STUDENT' }, custodyStatus: 'WITH_FINDER', itemStatus: 'OPEN', createdAt: '2026-12-28T11:20:00.000Z' },
  { id: uid('keys'), title: 'Black keychain with 3 keys', description: 'Black leather key holder with three silver keys and a small red tag.', type: 'FOUND', category: 'keys', images: [{ url: assets.itemImages.keys, publicId: 'demo-keys' }], location: locations[1], additionalLocationDetails: 'Left on the window-side table', eventDate: '2026-12-27T00:00:00.000Z', reportedBy: { name: 'Campus Desk', role: 'STAFF' }, custodyStatus: 'WITH_OFFICE', itemStatus: 'OPEN', createdAt: '2026-12-27T15:10:00.000Z' },
  { id: uid('wallet'), title: 'Brown leather wallet', description: 'Compact brown leather wallet. Owner can verify the contents privately during the claim review.', type: 'LOST', category: 'personal', images: [{ url: assets.itemImages.wallet, publicId: 'demo-wallet' }], location: locations[2], additionalLocationDetails: 'Near the project showcase desk', eventDate: '2026-12-29T00:00:00.000Z', reportedBy: currentUser, custodyStatus: 'NOT_APPLICABLE', itemStatus: 'OPEN', createdAt: '2026-12-29T09:40:00.000Z' },
  { id: uid('headphones'), title: 'Navy wireless headphones', description: 'Over-ear wireless headphones in navy blue with a soft carrying pouch.', type: 'FOUND', category: 'electronics', images: [{ url: assets.itemImages.headphones, publicId: 'demo-headphones' }], location: locations[2], additionalLocationDetails: 'Studio B, on the last workstation', eventDate: '2026-12-25T00:00:00.000Z', reportedBy: { name: 'Kabir Singh', role: 'STUDENT' }, custodyStatus: 'WITH_FINDER', itemStatus: 'OPEN', createdAt: '2026-12-25T17:05:00.000Z' },
  { id: uid('bottle'), title: 'Matte black steel bottle', description: 'Black insulated bottle with a small orange band around the lid.', type: 'LOST', category: 'accessories', images: [{ url: assets.itemImages.bottle, publicId: 'demo-bottle' }], location: locations[3], additionalLocationDetails: 'Bleachers beside court 2', eventDate: '2026-12-26T00:00:00.000Z', reportedBy: { name: 'Neha Verma', role: 'STUDENT' }, custodyStatus: 'NOT_APPLICABLE', itemStatus: 'OPEN', createdAt: '2026-12-26T12:30:00.000Z' },
];

const claims = [
  { id: uid('claim-1'), item: items[1], claimant: currentUser, status: 'UNDER_REVIEW', requiresAdminReview: false, isDisputed: false, createdAt: '2026-12-30T08:30:00.000Z', updatedAt: '2026-12-30T10:10:00.000Z' },
];
const notifications = [
  { id: uid('notification-1'), title: 'Potential match found', message: 'Your lost wallet may be related to a report near the Innovation Lab.', type: 'MATCH_FOUND', relatedItem: items[2], isRead: false, createdAt: '2026-12-30T12:30:00.000Z' },
  { id: uid('notification-2'), title: 'Claim under review', message: 'Your claim for the black keychain is being reviewed by the finder.', type: 'CLAIM_UPDATE', relatedItem: items[1], isRead: false, createdAt: '2026-12-30T09:45:00.000Z' },
  { id: uid('notification-3'), title: 'Welcome to CampusRecover', message: 'Your recovery dashboard is ready. Start by reporting a lost or found item.', type: 'WELCOME', isRead: true, createdAt: '2026-12-29T08:00:00.000Z' },
];

const pause = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 280));
const filterItems = (params = {}) => items.filter((item) => (!params.type || item.type === params.type) && (!params.category || item.category === params.category) && (!params.location || item.location.id === params.location) && (!params.keyword || `${item.title} ${item.description}`.toLowerCase().includes(params.keyword.toLowerCase())));

export const demoApi = {
  auth: {
    me: () => pause({ user: sessionStorage.getItem('campusrecover_demo_session') ? currentUser : null }),
    login: async (payload) => { const isAdminPreview = payload.email?.toLowerCase().includes('admin'); currentUser = payload.accountType === 'staff' ? { ...currentUser, name: isAdminPreview ? 'Campus Administration' : 'Dr. Meera Kulkarni', role: isAdminPreview ? 'ADMIN' : 'STAFF', email: isAdminPreview ? 'admin.demo@renaissance.ac.in' : 'faculty.demo@renaissance.ac.in', enrollmentNumber: undefined } : { ...currentUser, role: 'STUDENT', name: 'Akshat Sharma', enrollmentNumber: 'RU2025000001', email: 'student.demo@renaissance.ac.in' }; sessionStorage.setItem('campusrecover_demo_session', 'active'); return pause({ user: currentUser }); },
    register: async (payload) => { currentUser = { ...currentUser, ...payload, id: uid('new-student'), role: 'STUDENT', isVerified: false, isActive: true }; sessionStorage.setItem('campusrecover_demo_session', 'active'); return pause({ user: currentUser }); },
    logout: () => { sessionStorage.removeItem('campusrecover_demo_session'); return pause({}); },
  },
  items: {
    list: async (params) => pause({ items: filterItems(params), pagination: { page: 1, limit: 20, total: filterItems(params).length, pages: 1 } }),
    get: async (id) => pause({ item: items.find((item) => item.id === id) || items[0] }),
    matches: async () => pause({ matches: [items[0], items[3]], disclaimer: 'Potential matches are recommendations only and do not prove ownership.' }),
    create: async (type, payload) => { const item = { id: uid(`item-${Date.now()}`), ...payload, type, category: payload.category || 'other', images: payload.images || [], location: locations.find((location) => location.id === payload.location) || locations[0], reportedBy: currentUser, itemStatus: 'OPEN', custodyStatus: type === 'LOST' ? 'NOT_APPLICABLE' : 'WITH_FINDER', createdAt: new Date().toISOString() }; items = [item, ...items]; return pause({ item }); },
  },
  claims: {
    listMine: () => pause({ claims }),
    create: async (payload) => { const claim = { id: uid(`claim-${Date.now()}`), item: items.find((item) => item.id === payload.item) || items[0], claimant: currentUser, status: 'PENDING', requiresAdminReview: false, isDisputed: false, createdAt: new Date().toISOString() }; claims.unshift(claim); return pause({ claim }); },
    review: async (id, payload) => { const claim = claims.find((entry) => entry.id === id); if (claim) Object.assign(claim, payload); return pause({ claim }); },
  },
  locations: { list: () => pause({ locations }) },
  notifications: { list: () => pause({ notifications, pagination: { page: 1, limit: 20, total: notifications.length, pages: 1 } }), markRead: async (id) => { const notification = notifications.find((entry) => entry.id === id); if (notification) notification.isRead = true; return pause({ notification }); }, markAllRead: async () => { notifications.forEach((entry) => { entry.isRead = true; }); return pause({}); } },
  handovers: { get: async () => pause({ handover: { id: uid('handover-1'), item: items[1].id, claim: claims[0].id, method: 'OFFICE', handoverReference: 'RU-REC-2026-0042', status: 'PENDING', createdAt: '2026-12-30T12:00:00.000Z' } }) },
  admin: {
    dashboard: () => pause({ statistics: { users: 1248, activeUsers: 1214, items: 486, openItems: 124, lostItems: 271, foundItems: 215, claims: 78, pendingClaims: 14, completedHandovers: 198, unreadNotifications: 9 } }),
    analytics: () => pause({ itemsByType: [{ _id: 'LOST', count: 271 }, { _id: 'FOUND', count: 215 }], itemsByStatus: [{ _id: 'OPEN', count: 124 }, { _id: 'RETURNED', count: 198 }, { _id: 'CLOSED', count: 164 }], claimsByStatus: [{ _id: 'PENDING', count: 14 }, { _id: 'APPROVED', count: 41 }, { _id: 'REJECTED', count: 23 }], completedHandoversByMethod: [{ _id: 'DIRECT', count: 142 }, { _id: 'OFFICE', count: 56 }], recoveryOverTime: [{ name: 'Aug', recovered: 24 }, { name: 'Sep', recovered: 38 }, { name: 'Oct', recovered: 31 }, { name: 'Nov', recovered: 46 }, { name: 'Dec', recovered: 59 }] }),
    items: () => pause({ items, pagination: { page: 1, limit: 20, total: items.length, pages: 1 } }),
    claims: () => pause({ claims: claims.map((claim) => ({ ...claim, claimant: claim.claimant, item: claim.item })) }),
    users: () => pause({ users: [currentUser, { id: uid('staff'), name: 'Dr. Meera Kulkarni', email: 'meera.kulkarni@renaissance.ac.in', role: 'STAFF', isActive: true, createdAt: '2026-08-14T00:00:00.000Z' }, { id: uid('admin'), name: 'Campus Administration', email: 'admin@renaissance.ac.in', role: 'ADMIN', isActive: true, createdAt: '2026-01-10T00:00:00.000Z' }], pagination: { page: 1, limit: 20, total: 3, pages: 1 } }),
    custody: () => pause({ items: items.filter((item) => item.custodyStatus === 'WITH_OFFICE') }),
    unclaimed: () => pause({ items: items.filter((item) => item.type === 'FOUND') }),
    auditLogs: () => pause({ logs: [{ id: uid('log-1'), action: 'CLAIM_REVIEWED', entityType: 'Claim', performedBy: { name: 'Campus Administration' }, createdAt: '2026-12-30T10:12:00.000Z' }, { id: uid('log-2'), action: 'ITEM_CREATED', entityType: 'Item', performedBy: { name: 'Riya Mehta' }, createdAt: '2026-12-28T11:20:00.000Z' }] }),
  },
};

