// ──────────────────────────────────────────────────
// DATABASE TYPES (InstantDB Schema)
// ──────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  role: 'guest' | 'dj' | 'admin'; // Primary role (for backward compatibility)
  roles?: ('guest' | 'dj' | 'admin')[]; // Multiple roles support
  display_name: string;
  avatar_emoji?: string; // User's emoji avatar
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  dj_id: string; // User ID of the DJ who created the event
  name: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  is_private: boolean; // Private events are hidden from home page listing
  is_visible?: boolean; // Visibility toggle - undefined/null = visible by default
  venue: string;
  access_code: string; // Short code like "1234"
  qr_slug: string;
  
  // Branded events system
  brand_code?: string;  // e.g., "REMEMBER", "SUMMER", "WINTER"
  is_recurring?: boolean;  // true for branded events
  
  created_at: string;
  updated_at: string;
}

export interface Request {
  id: string;
  event_id: string;
  user_id: string;

  // Input original do utilizador
  input_title: string;
  input_artist: string;
  note?: string;

  // Metadados resolvidos
  title: string;
  artist: string;
  album?: string;
  year?: number;
  genre?: string;

  // BPM & dados técnicos
  bpm?: number;
  bpm_source: 'spotify' | 'getsongbpm' | 'acousticbrainz' | 'openai' | 'estimated' | 'dj_manual' | 'unknown';
  bpm_confidence: 'high' | 'medium' | 'low';
  bpm_flags: string[];
  bpm_alternatives?: number[];

  key?: number;
  mode?: number;
  energy?: number;
  danceability?: number;
  popularity?: number;

  // Metadados visuais
  cover_url?: string;
  album_art?: string;
  spotify_url?: string;
  external_ids: {
    spotify?: string;
    spotify_id?: string;
    itunes_id?: string;
    musicbrainz_id?: string;
  };

  metadata_status: 'found' | 'partial' | 'estimated' | 'openai_fallback' | 'none';
  metadata_last_checked_at?: string;

  // Voting system
  vote_count: number;

  // Estado do pedido
  status: 'pending' | 'accepted' | 'rejected';
  decision_by?: string;
  decision_at?: string;
  decision_note?: string;

  created_at: string;
  updated_at: string;
}

export interface Vote {
  id: string;
  request_id: string;
  user_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  request_id: string;
  type: 'accepted' | 'rejected';
  message: string;
  read: boolean;
  created_at: string;
}

// ──────────────────────────────────────────────────
// API TYPES
// ──────────────────────────────────────────────────

export interface MetadataResponse {
  title: string;
  artist: string;
  album?: string;
  year?: number;
  genre?: string;

  bpm?: number;
  bpm_source: string;
  bpm_confidence: 'high' | 'medium' | 'low';
  bpm_flags: string[];
  bpm_alternatives?: number[];

  key?: string;
  energy?: number;
  danceability?: number;

  cover_url?: string;
  preview_url?: string;

  external_ids: {
    spotify_id?: string;
    itunes_id?: string;
    musicbrainz_id?: string;
  };

  confidence: number;
  processing_time_ms: number;
  source?: string; // Data source (Google AI, Last.fm, etc.)
}
