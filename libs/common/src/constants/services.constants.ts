export const SERVICES = {
  API_GATEWAY: 'api-gateway',
  AUTH_SERVICES: 'auth-services',
  USERS_SERVICES: 'users-services',
  EVENTS_SERVICES: 'events-services',
  TICKETS_SERVICES: 'tickets-services',
  PAYMENTS_SERVICES: 'payments-services',
  NOTIFICATIONS_SERVICES: 'notifications-services',
} as const;

export const SERVICES_PORTS = {
  API_GATEWAY: 3000,
  AUTH_SERVICES: 3001,
  USERS_SERVICES: 3002,
  EVENTS_SERVICES: 3003,
  TICKETS_SERVICES: 3004,
  PAYMENTS_SERVICES: 3005,
  NOTIFICATIONS_SERVICES: 3006,
} as const;
