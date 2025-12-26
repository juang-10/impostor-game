# Impostor Game

A real-time multiplayer game inspired by "Spyfall" concept. Players must identify the impostor while the impostor tries to guess the secret location.

## 🎮 How to Play

### For Regular Players (Citizens)
- You see the secret location
- Ask questions to identify who doesn't know the location
- Find the impostor before time runs out

### For the Impostor
- You DON'T see the secret location
- Try to blend in by asking smart questions
- Guess the location without revealing yourself

## 🚀 Installation and Setup

### Prerequisites
- Node.js (v18 or higher)
- Supabase account (for database)

### Configuration

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Setup Supabase:**
   - Create a project at [supabase.com](https://supabase.com)
   - Run the SQL migration from `supabase/migrations/20251226120129_create_game_tables.sql`
   - Configure environment variables in `src/lib/supabase.ts` with your URL and public key

3. **Run in development:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## 🏗️ Tech Stack

- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL + Realtime)
- **Icons:** Lucide React

## 📋 Features

- ✅ Multiplayer rooms with 4-letter codes
- ✅ 20+ predefined locations
- ✅ 5-minute timer
- ✅ Real-time updates
- ✅ Automatic impostor assignment
- ✅ Host/player system
- ⏳ Voting system (in development)

## 🎯 Game Rules

1. **Minimum 3 players** to start
2. **Only one impostor** per game
3. **5 minutes** duration
4. Players take turns asking questions
5. Goal is to identify the impostor or guess the location

## 🔧 Available Commands

- `npm run dev` - Development server
- `npm run build` - Production build  
- `npm run preview` - Preview build
- `npm run lint` - Linter
- `npm run typecheck` - Type checking

## 🌐 Deployment

The project is ready for deployment on Netlify, Vercel, or other static hosting services:

1. Run `npm run build`
2. Upload the `dist/` folder to your hosting service
3. Configure Supabase environment variables

## 📱 Game States

- **Landing** - Initial screen to create/join room
- **Lobby** - Waiting room for players
- **Playing** - Game in progress
- **Finished** - End screen with results

## 🗄️ Database Structure

### `rooms` Table
- `code` - Room code (4 letters)
- `status` - State: waiting/playing/finished
- `current_location` - Secret location
- `impostor_player_id` - Impostor player ID

### `players` Table
- `name` - Player name
- `room_code` - Room code
- `is_host` - Whether player is room host

## 🎨 Available Locations

Beach, Submarine, Space Station, Circus, Hospital, Military Base, Movie Studio, Pirate Ship, Restaurant, School, Casino, Airport, Hotel, Museum, Police Station, Bank, Library, Zoo, Theater, Train Station