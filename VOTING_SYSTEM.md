# Voting System Implementation Guide

This document describes the complete voting system implementation for the Impostor Game.

## Overview

The voting system adds a structured voting phase after the game play period, allowing players to vote for who they think is the impostor. After all players have voted, results are displayed showing who won and detailed vote counts.

## Game Flow

The updated game flow is:

1. **Landing** - Create or join a room
2. **Lobby** - Wait for players (minimum 3)
3. **Playing** - Game timer runs, players discuss
4. **Voting** - Players vote for the impostor
5. **Finished** - Results screen with winner announcement

## Database Changes

### New Table: `votes`

A new votes table has been added with the following structure:

```sql
CREATE TABLE votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  voter_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  voted_for_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(room_code, voter_id) -- Each player can only vote once
);
```

### Updated Room Status

The `rooms` table status field now supports:
- `waiting` - Lobby phase
- `playing` - Game in progress
- `voting` - Voting phase (NEW)
- `finished` - Results/game over

### Migration File

Location: `C:\Users\judag\OneDrive\Documentos\project\project\supabase\migrations\20251226130000_add_votes_table.sql`

To apply the migration:
1. Ensure Docker Desktop is running
2. Run: `npx supabase db reset`
   OR
3. Apply to remote Supabase: `npx supabase db push`

## New Components

### 1. VotingScreen (`C:\Users\judag\OneDrive\Documentos\project\project\src\components\VotingScreen.tsx`)

**Features:**
- Displays all players in the room
- Allows each player to vote once
- Cannot vote for yourself
- Real-time vote count updates (visible to host)
- Shows which players have voted
- Host can see vote counts during voting
- "Show Results" button appears when all votes are in (host only)

**Props:**
```typescript
interface VotingScreenProps {
  roomCode: string;
  playerId: string;
  playerName: string;
  isHost: boolean;
}
```

**UI Elements:**
- Vote count tracker (X / Total Players)
- Player cards with voting buttons
- Visual feedback for selected vote
- "Voted" indicators for players who submitted votes
- Vote count badges (host only)
- Confirmation message after voting

### 2. ResultsScreen (`C:\Users\judag\OneDrive\Documentos\project\project\src\components\ResultsScreen.tsx`)

**Features:**
- Winner announcement (Citizens or Impostor)
- Impostor reveal with player name
- Location reveal
- Detailed vote results sorted by vote count
- Highlights the impostor in the vote list
- Highlights the most voted player
- Game summary statistics
- "Play Again" button to restart

**Props:**
```typescript
interface ResultsScreenProps {
  roomCode: string;
  playerId: string;
  impostorId: string;
  location: string;
}
```

**UI Sections:**
1. **Winner Banner** - Trophy icon with win condition
2. **Impostor Reveal** - Red card showing who was the impostor
3. **Location Reveal** - Blue card showing the secret location
4. **Vote Results** - Ranked list of players with vote counts
5. **Game Summary** - Statistics about the game
6. **Play Again** - Button to return to landing page

## Updated Components

### GameScreen (`C:\Users\judag\OneDrive\Documentos\project\project\src\components\GameScreen.tsx`)

**New Features:**
- "Start Voting" button for host
- Auto-triggers voting when timer reaches 0
- Updated end game flow to go to voting instead of finished

**New Props:**
```typescript
roomCode: string; // Added to trigger voting
```

**New State:**
```typescript
const [isStartingVote, setIsStartingVote] = useState(false);
```

**New Function:**
```typescript
const handleStartVoting = async () => {
  // Updates room status to 'voting'
  await supabase.from('rooms').update({ status: 'voting' }).eq('code', roomCode);
};
```

### App.tsx (`C:\Users\judag\OneDrive\Documentos\project\project\src\App.tsx`)

**Updated Game States:**
```typescript
type GameState = 'landing' | 'lobby' | 'playing' | 'voting' | 'finished';
```

**New State Handling:**
- Added voting state detection in room subscription
- Routes to VotingScreen when status is 'voting'
- Routes to ResultsScreen when status is 'finished'
- Updated handleEndGame to transition to voting from playing state

**Component Routing:**
```typescript
if (gameState === 'voting') {
  return <VotingScreen roomCode={roomCode} playerId={playerId} playerName={playerName} isHost={isHost} />;
}

if (gameState === 'finished') {
  return <ResultsScreen roomCode={roomCode} playerId={playerId} impostorId={room?.impostor_player_id || ''} location={room?.current_location || 'Unknown'} />;
}
```

## TypeScript Types

Updated types in `C:\Users\judag\OneDrive\Documentos\project\project\src\lib\supabase.ts`:

```typescript
export interface Room {
  id: string;
  code: string;
  status: 'waiting' | 'playing' | 'voting' | 'finished'; // Added 'voting'
  current_location: string | null;
  impostor_player_id: string | null;
  created_at: string;
}

export interface Vote {
  id: string;
  room_code: string;
  voter_id: string;
  voted_for_id: string;
  created_at: string;
}
```

## Real-time Features

### Vote Synchronization

The VotingScreen subscribes to real-time updates on the votes table:

```typescript
const votesChannel = supabase
  .channel(`votes:${roomCode}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'votes',
    filter: `room_code=eq.${roomCode}`,
  }, () => {
    loadVotes(); // Reload votes when any change occurs
  })
  .subscribe();
```

This ensures:
- Vote counts update instantly for all players
- Host can see when all players have voted
- UI updates immediately when votes are submitted

### Room Status Updates

App.tsx subscribes to room status changes:

```typescript
if (updatedRoom.status === 'voting') {
  setGameState('voting');
} else if (updatedRoom.status === 'finished') {
  setGameState('finished');
}
```

This ensures all players transition together through game states.

## User Flow

### Playing Phase
1. Timer counts down during gameplay
2. Host can click "Start Voting" at any time
3. When timer reaches 0, voting auto-starts (host action)
4. All players see transition to voting screen

### Voting Phase
1. Each player sees list of all players
2. Players click to vote (cannot vote for themselves)
3. After voting, player sees confirmation
4. Vote counts update in real-time (host sees them)
5. When all players vote, host sees "Show Results" button
6. Host clicks to transition to results

### Results Phase
1. Winner announcement displayed
2. Impostor revealed
3. Location revealed
4. Vote results shown (sorted by vote count)
5. Game summary statistics
6. "Play Again" reloads the application

## Win Conditions

### Citizens Win
- Most voted player is the impostor
- Vote must correctly identify the impostor

### Impostor Wins
- Most voted player is NOT the impostor
- Impostor successfully blended in

## Key Features

### Security
- Row Level Security (RLS) enabled on votes table
- Unique constraint prevents duplicate votes
- Foreign key constraints maintain data integrity

### User Experience
- Cannot vote for yourself
- Clear visual feedback for selected vote
- Real-time vote count updates
- Progress indicators
- Host controls when to show results

### Accessibility
- Clear button states (enabled/disabled)
- Visual indicators for voting status
- Color-coded results (red for impostor, yellow for most voted)
- Descriptive labels and icons

## Testing Checklist

- [ ] Create room with 3+ players
- [ ] Start game from lobby
- [ ] Play until timer ends (auto-triggers voting)
- [ ] Each player votes once
- [ ] Cannot vote for yourself
- [ ] Vote counts update in real-time
- [ ] All players must vote before results
- [ ] Host clicks "Show Results"
- [ ] Correct winner is displayed
- [ ] Vote results show accurate counts
- [ ] Impostor is highlighted correctly
- [ ] "Play Again" resets the game

## Files Modified/Created

### New Files
1. `C:\Users\judag\OneDrive\Documentos\project\project\supabase\migrations\20251226130000_add_votes_table.sql`
2. `C:\Users\judag\OneDrive\Documentos\project\project\src\components\VotingScreen.tsx`
3. `C:\Users\judag\OneDrive\Documentos\project\project\src\components\ResultsScreen.tsx`

### Modified Files
1. `C:\Users\judag\OneDrive\Documentos\project\project\src\lib\supabase.ts` - Added Vote interface, updated Room status
2. `C:\Users\judag\OneDrive\Documentos\project\project\src\components\GameScreen.tsx` - Added voting trigger
3. `C:\Users\judag\OneDrive\Documentos\project\project\src\App.tsx` - Added voting state handling

## Next Steps

1. **Apply Database Migration:**
   ```bash
   # For local development (requires Docker Desktop)
   npx supabase db reset

   # For remote Supabase
   npx supabase db push
   ```

2. **Test the System:**
   - Run the development server: `npm run dev`
   - Open multiple browser windows
   - Create a room and join with 3+ players
   - Play through the full game flow

3. **Optional Enhancements:**
   - Add vote timer (limit voting time)
   - Add ability to revote/change vote
   - Add animations for vote submissions
   - Add sound effects for voting
   - Add chat/discussion during voting
   - Add vote history/statistics
   - Add impostor guessing location feature before voting

## Troubleshooting

### Votes not updating in real-time
- Check that realtime is enabled: `ALTER PUBLICATION supabase_realtime ADD TABLE votes;`
- Verify RLS policies allow reading votes
- Check browser console for subscription errors

### Cannot submit vote
- Verify unique constraint allows the vote
- Check that player hasn't already voted
- Ensure foreign key references are valid

### Game stuck in voting
- Ensure all players have voted
- Check that host can see "Show Results" button
- Verify room status updates work

### Results not showing
- Verify room status is 'finished'
- Check that impostor_player_id is set
- Ensure vote data is loaded correctly
