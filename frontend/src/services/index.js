import { authService } from './authService';
import { itemService } from './itemService';
import { claimService } from './claimService';
import { adminService } from './adminService';
import { locationService } from './locationService';
import { notificationService } from './notificationService';
import { handoverService } from './handoverService';
import { demoApi } from './demoApi';

export const isDemoMode = import.meta.env.VITE_DEMO_MODE !== 'false';

export const services = isDemoMode ? {
  auth: demoApi.auth,
  items: demoApi.items,
  claims: demoApi.claims,
  admin: demoApi.admin,
  locations: demoApi.locations,
  notifications: demoApi.notifications,
  handovers: demoApi.handovers,
} : {
  auth: authService,
  items: itemService,
  claims: claimService,
  admin: adminService,
  locations: locationService,
  notifications: notificationService,
  handovers: handoverService,
};

