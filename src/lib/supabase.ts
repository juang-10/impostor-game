import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Room {
  id: string;
  code: string;
  status: 'waiting' | 'playing' | 'voting' | 'finished';
  current_location: string | null;
  impostor_player_id: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  room_code: string;
  name: string;
  is_host: boolean;
  created_at: string;
}

export interface Vote {
  id: string;
  room_code: string;
  voter_id: string;
  voted_for_id: string;
  created_at: string;
}
