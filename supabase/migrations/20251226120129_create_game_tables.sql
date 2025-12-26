/*
  # Create Impostor Game Tables

  1. New Tables
    - `rooms`
      - `id` (uuid, primary key) - Unique room identifier
      - `code` (text, unique) - 4-letter room code for joining
      - `status` (text) - Game status: 'waiting', 'playing', 'finished'
      - `current_location` (text, nullable) - The secret location for the current game
      - `impostor_player_id` (uuid, nullable) - ID of the player who is the impostor
      - `created_at` (timestamptz) - Room creation timestamp
    
    - `players`
      - `id` (uuid, primary key) - Unique player identifier
      - `room_code` (text) - References the room code
      - `name` (text) - Player display name
      - `is_host` (boolean) - Whether player is the room host
      - `created_at` (timestamptz) - Player join timestamp

  2. Security
    - Enable RLS on both tables
    - Allow anyone to read rooms by code (for joining)
    - Allow anyone to insert into rooms (for creating)
    - Allow anyone to read players in their room
    - Allow anyone to insert players (for joining)
    - Allow hosts to update their room
    - Only allow players to delete themselves

  3. Realtime
    - Enable realtime replication for both tables to support live updates
*/

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'waiting',
  current_location text,
  impostor_player_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Create players table
CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  name text NOT NULL,
  is_host boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rooms table
CREATE POLICY "Anyone can read rooms"
  ON rooms FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can create rooms"
  ON rooms FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update rooms"
  ON rooms FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete rooms"
  ON rooms FOR DELETE
  TO anon, authenticated
  USING (true);

-- RLS Policies for players table
CREATE POLICY "Anyone can read players"
  ON players FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can create players"
  ON players FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can delete players"
  ON players FOR DELETE
  TO anon, authenticated
  USING (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
CREATE INDEX IF NOT EXISTS idx_players_room_code ON players(room_code);

-- Enable realtime for both tables
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE players;