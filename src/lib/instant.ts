import { init, i } from '@instantdb/react';
import { config } from '../config';

const APP_ID = config.instantAppId;

console.log('🔧 InstantDB App ID:', APP_ID);

// Define schema using InstantDB's schema builder
const schema = i.schema({
  entities: {
    users: i.entity({
      email: i.string(),
      role: i.string(),
      roles: i.any().optional(),
      display_name: i.string().optional(),
      avatar_emoji: i.string().optional(),
      created_at: i.string(),
      updated_at: i.string(),
    }),
    events: i.entity({
      dj_id: i.string(),
      name: i.string(),
      starts_at: i.string(),
      ends_at: i.string(),
      is_active: i.boolean(),
      is_private: i.boolean(),
      venue: i.string(),
      access_code: i.string(),
      qr_slug: i.string(),
      created_at: i.string(),
      updated_at: i.string(),
    }),
    requests: i.entity({
      event_id: i.string(),
      user_id: i.string(),
      input_title: i.string(),
      input_artist: i.string(),
      note: i.string().optional(),
      title: i.string(),
      artist: i.string(),
      album: i.string().optional(),
      year: i.number().optional(),
      genre: i.string().optional(),
      bpm: i.number().optional(),
      bpm_source: i.string(),
      bpm_confidence: i.string(),
      bpm_flags: i.any(),
      vote_count: i.number(),
      status: i.string(),
      created_at: i.string(),
      updated_at: i.string(),
    }),
    notifications: i.entity({
      user_id: i.string(),
      type: i.string(),
      title: i.string(),
      message: i.string(),
      data: i.any().optional(),
      read: i.boolean(),
      created_at: i.string(),
    }),
    votes: i.entity({
      request_id: i.string(),
      user_id: i.string(),
      vote_count: i.number(),
      created_at: i.string(),
      updated_at: i.string(),
    }),
  },
});

// Initialize InstantDB with schema
export const db = init({ appId: APP_ID, schema });

// Export useful types and hooks
export const { useQuery, useAuth, transact } = db;
