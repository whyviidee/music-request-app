import { init } from '@instantdb/react';
import type { User, Event, Request, Notification, Vote } from '../types';
import { config } from '../config';

// InstantDB Schema
interface Schema {
  users: User;
  events: Event;
  requests: Request;
  notifications: Notification;
  votes: Vote;
}

const APP_ID = config.instantAppId;

console.log('🔧 InstantDB App ID:', APP_ID);

// Initialize InstantDB
// @ts-ignore - Schema type compatibility issue
export const db = init<Schema>({ appId: APP_ID });

// Export useful types and hooks
export const { useQuery, useAuth, transact } = db;
