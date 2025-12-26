import { useEffect, useState } from 'react';
import { Users, Play, Copy, Check } from 'lucide-react';
import { supabase, Player } from '../lib/supabase';

interface LobbyProps {
  roomCode: string;
  playerId: string;
  isHost: boolean;
  onStartGame: () => void;
}

export default function Lobby({ roomCode, playerId, isHost, onStartGame }: LobbyProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadPlayers();

    const channel = supabase
      .channel(`room:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_code=eq.${roomCode}`,
        },
        () => {
          loadPlayers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode]);

  const loadPlayers = async () => {
    const { data } = await supabase
      .from('players')
      .select('*')
      .eq('room_code', roomCode)
      .order('created_at', { ascending: true });

    if (data) {
      setPlayers(data);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h2 className="text-gray-400 text-sm mb-2">Room Code</h2>
          <div className="flex items-center justify-center gap-3">
            <div className="text-5xl font-bold tracking-widest font-mono bg-gray-800 px-6 py-4 rounded-lg">
              {roomCode}
            </div>
            <button
              onClick={copyCode}
              className="p-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
              title="Copy code"
            >
              {copied ? <Check size={24} className="text-green-500" /> : <Copy size={24} />}
            </button>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={20} />
            <h3 className="font-semibold">Players ({players.length})</h3>
          </div>
          <div className="space-y-2">
            {players.map((player) => (
              <div
                key={player.id}
                className={`p-3 rounded-lg ${
                  player.id === playerId ? 'bg-blue-600' : 'bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{player.name}</span>
                  {player.is_host && (
                    <span className="text-xs bg-yellow-500 text-black px-2 py-1 rounded">
                      HOST
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {isHost && (
          <button
            onClick={onStartGame}
            disabled={players.length < 3}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed py-4 rounded-lg font-semibold text-lg transition-colors flex items-center justify-center gap-2"
          >
            <Play size={20} />
            Start Game
          </button>
        )}

        {!isHost && (
          <div className="text-center text-gray-400">
            Waiting for host to start the game...
          </div>
        )}

        {players.length < 3 && (
          <div className="text-center text-yellow-500 mt-4 text-sm">
            Need at least 3 players to start
          </div>
        )}
      </div>
    </div>
  );
}
