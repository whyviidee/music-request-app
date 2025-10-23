import { init } from '@instantdb/react';
import type { User, Event, Request, Notification, Vote } from '../types';

// InstantDB Schema
interface Schema {
  users: User;
  events: Event;
  requests: Request;
  notifications: Notification;
  votes: Vote;
}

const APP_ID = import.meta.env.VITE_INSTANT_APP_ID || 'demo-app-id';

if (!import.meta.env.VITE_INSTANT_APP_ID) {
  console.warn('VITE_INSTANT_APP_ID is not defined in environment variables. Using demo mode.');
}

// Initialize InstantDB
// @ts-ignore - Schema type compatibility issue
export const db = init<Schema>({ appId: APP_ID });

// Export useful types and hooks
export const { useQuery, useAuth, transact } = db;
