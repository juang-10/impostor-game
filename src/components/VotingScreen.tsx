import { useEffect, useState } from 'react';
import { Vote, Check, Users, AlertTriangle } from 'lucide-react';
import { supabase, Player, Vote as VoteType } from '../lib/supabase';

interface VotingScreenProps {
  roomCode: string;
  playerId: string;
  isHost: boolean;
}

export default function VotingScreen({ roomCode, playerId, isHost }: VotingScreenProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [votes, setVotes] = useState<VoteType[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  useEffect(() => {
    loadPlayers();
    loadVotes();

    // Subscribe to vote updates
    const votesChannel = supabase
      .channel(`votes:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `room_code=eq.${roomCode}`,
        },
        () => {
          loadVotes();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(votesChannel);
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

  const loadVotes = async () => {
    const { data } = await supabase
      .from('votes')
      .select('*')
      .eq('room_code', roomCode);

    if (data) {
      setVotes(data);
      // Check if current player has voted
      const playerVote = data.find((v) => v.voter_id === playerId);
      if (playerVote) {
        setHasVoted(true);
        setSelectedPlayerId(playerVote.voted_for_id);
      }
    }
  };

  const handleVote = async (votedForId: string) => {
    if (hasVoted) return;

    try {
      const { error } = await supabase
        .from('votes')
        .insert({
          room_code: roomCode,
          voter_id: playerId,
          voted_for_id: votedForId,
        });

      if (error) throw error;

      setHasVoted(true);
      setSelectedPlayerId(votedForId);
    } catch (error) {
      console.error('Error voting:', error);
      alert('Failed to submit vote. Please try again.');
    }
  };

  const getVoteCount = (playerId: string): number => {
    return votes.filter((v) => v.voted_for_id === playerId).length;
  };

  const hasPlayerVoted = (playerId: string): boolean => {
    return votes.some((v) => v.voter_id === playerId);
  };

  const allPlayersVoted = players.length > 0 && votes.length === players.length;

  const handleFinishVoting = async () => {
    if (!isHost) return;

    try {
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'finished' })
        .eq('code', roomCode);

      if (error) throw error;
    } catch (error) {
      console.error('Error finishing voting:', error);
      alert('Failed to finish voting. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Vote size={48} className="text-yellow-500" />
            <h1 className="text-4xl font-bold">Voting Time!</h1>
          </div>
          <p className="text-gray-400 text-lg">
            Who do you think is the impostor?
          </p>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users size={20} />
              <h3 className="font-semibold">
                Votes: {votes.length} / {players.length}
              </h3>
            </div>
            {allPlayersVoted && (
              <div className="flex items-center gap-2 text-green-500">
                <Check size={20} />
                <span className="text-sm font-semibold">All votes in!</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {players.map((player) => {
              const voteCount = getVoteCount(player.id);
              const isSelected = selectedPlayerId === player.id;
              const isCurrentPlayer = player.id === playerId;
              const playerHasVoted = hasPlayerVoted(player.id);

              return (
                <button
                  key={player.id}
                  onClick={() => !isCurrentPlayer && !hasVoted && handleVote(player.id)}
                  disabled={isCurrentPlayer || hasVoted}
                  className={`w-full p-4 rounded-lg transition-all ${
                    isCurrentPlayer
                      ? 'bg-gray-700 cursor-not-allowed opacity-50'
                      : hasVoted
                      ? isSelected
                        ? 'bg-blue-600 border-2 border-blue-400'
                        : 'bg-gray-700 cursor-not-allowed'
                      : 'bg-gray-700 hover:bg-gray-600 hover:border-2 hover:border-gray-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {isSelected && hasVoted && (
                          <Check size={20} className="text-blue-400" />
                        )}
                        <span className="font-semibold">{player.name}</span>
                        {isCurrentPlayer && (
                          <span className="text-xs bg-blue-500 px-2 py-1 rounded">
                            YOU
                          </span>
                        )}
                        {player.is_host && (
                          <span className="text-xs bg-yellow-500 text-black px-2 py-1 rounded">
                            HOST
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {playerHasVoted && (
                        <div className="flex items-center gap-1 text-green-500 text-sm">
                          <Check size={16} />
                          <span>Voted</span>
                        </div>
                      )}
                      {isHost && voteCount > 0 && (
                        <div className="flex items-center gap-2 bg-red-600 px-3 py-1 rounded-full">
                          <AlertTriangle size={16} />
                          <span className="font-bold">{voteCount}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {hasVoted && (
          <div className="bg-green-600 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 font-semibold">
              <Check size={20} />
              <span>Your vote has been submitted!</span>
            </div>
            <p className="text-green-200 text-sm mt-2">
              Waiting for other players to vote...
            </p>
          </div>
        )}

        {!hasVoted && (
          <div className="bg-yellow-600 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 font-semibold">
              <AlertTriangle size={20} />
              <span>Select a player to vote for them</span>
            </div>
            <p className="text-yellow-200 text-sm mt-2">
              You cannot vote for yourself
            </p>
          </div>
        )}

        {isHost && allPlayersVoted && (
          <button
            onClick={handleFinishVoting}
            className="w-full bg-green-600 hover:bg-green-700 py-4 rounded-lg font-semibold text-lg transition-colors"
          >
            Show Results
          </button>
        )}

        {isHost && !allPlayersVoted && (
          <div className="text-center text-gray-400 text-sm">
            Waiting for all players to vote before showing results
          </div>
        )}
      </div>
    </div>
  );
}
