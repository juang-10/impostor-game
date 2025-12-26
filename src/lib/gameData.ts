export const GAME_DATA = {
  "Places": [
    "Beach",
    "Submarine",
    "Space Station",
    "Circus",
    "Hospital",
    "Military Base",
    "Movie Studio",
    "Pirate Ship",
    "Restaurant",
    "School",
    "Casino",
    "Airport",
    "Hotel",
    "Museum",
    "Police Station",
    "Bank",
    "Library",
    "Zoo",
    "Theater",
    "Train Station"
  ]
};

export const GAME_DURATION = 5 * 60;

export function getRandomLocation(): string {
  const locations = GAME_DATA.Places;
  return locations[Math.floor(Math.random() * locations.length)];
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
