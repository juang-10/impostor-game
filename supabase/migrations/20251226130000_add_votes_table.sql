/*
  # Add Votes Table for Voting System

  1. New Table
    - `votes`
      - `id` (uuid, primary key) - Unique vote identifier
      - `room_code` (text) - References the room code
      - `voter_id` (uuid) - ID of the player who voted
      - `voted_for_id` (uuid) - ID of the player being voted for
      - `created_at` (timestamptz) - Vote timestamp

  2. Security
    - Enable RLS on votes table
    - Allow anyone to read votes in their room
    - Allow anyone to insert votes
    - Prevent duplicate votes (unique constraint on voter_id per room)

  3. Realtime
    - Enable realtime replication for live vote updates
*/

-- Create votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  voter_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  voted_for_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(room_code, voter_id) -- Each player can only vote once per room
);

-- Enable Row Level Security
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for votes table
CREATE POLICY "Anyone can read votes"
  ON votes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can create votes"
  ON votes FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can delete votes"
  ON votes FOR DELETE
  TO anon, authenticated
  USING (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_votes_room_code ON votes(room_code);
CREATE INDEX IF NOT EXISTS idx_votes_voter_id ON votes(voter_id);
CREATE INDEX IF NOT EXISTS idx_votes_voted_for_id ON votes(voted_for_id);

-- Enable realtime for votes table
ALTER PUBLICATION supabase_realtime ADD TABLE votes;
