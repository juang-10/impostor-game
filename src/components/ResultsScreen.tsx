import { useEffect, useState } from 'react';
import { Trophy, AlertCircle, MapPin, Users, RotateCcw } from 'lucide-react';
import { supabase, Player, Vote } from '../lib/supabase';

interface ResultsScreenProps {
  roomCode: string;
  playerId: string;
  impostorId: string;
  location: string;
}

interface VoteCount {
  playerId: string;
  playerName: string;
  count: number;
}

export default function ResultsScreen({ roomCode, playerId, impostorId, location }: ResultsScreenProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [voteCounts, setVoteCounts] = useState<VoteCount[]>([]);
  const [mostVotedPlayerId, setMostVotedPlayerId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [roomCode]);

  const loadData = async () => {
    // Load players
    const { data: playersData } = await supabase
      .from('players')
      .select('*')
      .eq('room_code', roomCode)
      .order('created_at', { ascending: true });

    // Load votes
    const { data: votesData } = await supabase
      .from('votes')
      .select('*')
      .eq('room_code', roomCode);

    if (playersData && votesData) {
      setPlayers(playersData);
      setVotes(votesData);

      // Calculate vote counts
      const counts: VoteCount[] = playersData.map((player) => ({
        playerId: player.id,
        playerName: player.name,
        count: votesData.filter((v) => v.voted_for_id === player.id).length,
      }));

      // Sort by vote count (descending)
      counts.sort((a, b) => b.count - a.count);
      setVoteCounts(counts);

      // Find most voted player
      if (counts.length > 0 && counts[0].count > 0) {
        setMostVotedPlayerId(counts[0].playerId);
      }
    }
  };

  const impostor = players.find((p) => p.id === impostorId);
  const isImpostor = playerId === impostorId;
  const citizensWin = mostVotedPlayerId === impostorId;

  const handlePlayAgain = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-3xl space-y-6">
        {/* Winner Announcement */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy size={64} className={citizensWin ? 'text-blue-500' : 'text-red-500'} />
          </div>
          <h1 className="text-5xl font-bold mb-2">
            {citizensWin ? 'Citizens Win!' : 'Impostor Wins!'}
          </h1>
          <p className="text-xl text-gray-400">
            {citizensWin
              ? 'The impostor was caught!'
              : 'The impostor escaped detection!'}
          </p>
        </div>

        {/* Impostor Reveal */}
        <div className="bg-red-600 rounded-lg p-6">
          <div className="flex items-center justify-center gap-3 mb-3">
            <AlertCircle size={32} />
            <h2 className="text-2xl font-bold">The Impostor Was...</h2>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold">{impostor?.name}</p>
            {isImpostor && (
              <p className="text-red-200 mt-2">(That's you!)</p>
            )}
          </div>
        </div>

        {/* Location Reveal */}
        <div className="bg-blue-600 rounded-lg p-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <MapPin size={32} />
            <h2 className="text-2xl font-bold">Location</h2>
          </div>
          <p className="text-4xl font-bold">{location}</p>
        </div>

        {/* Vote Results */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={24} />
            <h2 className="text-2xl font-bold">Vote Results</h2>
          </div>

          <div className="space-y-3">
            {voteCounts.map((voteCount, index) => {
              const player = players.find((p) => p.id === voteCount.playerId);
              const isImpostorPlayer = voteCount.playerId === impostorId;
              const isMostVoted = voteCount.playerId === mostVotedPlayerId;

              return (
                <div
                  key={voteCount.playerId}
                  className={`p-4 rounded-lg ${
                    isImpostorPlayer
                      ? 'bg-red-600 border-2 border-red-400'
                      : isMostVoted
                      ? 'bg-yellow-600'
                      : 'bg-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-gray-400">
                        #{index + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-lg">
                            {voteCount.playerName}
                          </span>
                          {isImpostorPlayer && (
                            <span className="text-xs bg-red-800 px-2 py-1 rounded">
                              IMPOSTOR
                            </span>
                          )}
                          {player?.is_host && (
                            <span className="text-xs bg-yellow-500 text-black px-2 py-1 rounded">
                              HOST
                            </span>
                          )}
                        </div>
                        {isMostVoted && voteCount.count > 0 && (
                          <p className="text-sm text-yellow-200">
                            Most Voted
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-3xl font-bold">
                        {voteCount.count}
                      </div>
                      <div className="text-sm text-gray-400">
                        {voteCount.count === 1 ? 'vote' : 'votes'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {voteCounts.length === 0 && (
            <div className="text-center text-gray-400 py-8">
              No votes were cast
            </div>
          )}
        </div>

        {/* Game Summary */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="font-semibold text-lg mb-3">Game Summary</h3>
          <div className="space-y-2 text-gray-300">
            <p>
              <span className="font-semibold">Total Players:</span> {players.length}
            </p>
            <p>
              <span className="font-semibold">Total Votes:</span> {votes.length}
            </p>
            <p>
              <span className="font-semibold">Location:</span> {location}
            </p>
            <p>
              <span className="font-semibold">Impostor:</span> {impostor?.name}
            </p>
            {mostVotedPlayerId && (
              <p>
                <span className="font-semibold">Most Voted:</span>{' '}
                {voteCounts[0]?.playerName} ({voteCounts[0]?.count} votes)
              </p>
            )}
          </div>
        </div>

        {/* Play Again Button */}
        <button
          onClick={handlePlayAgain}
          className="w-full bg-green-600 hover:bg-green-700 py-4 rounded-lg font-semibold text-lg transition-colors flex items-center justify-center gap-2"
        >
          <RotateCcw size={20} />
          Play Again
        </button>
      </div>
    </div>
  );
}
