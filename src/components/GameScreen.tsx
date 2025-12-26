import { useEffect, useState } from 'react';
import { Clock, AlertCircle, MapPin, Vote } from 'lucide-react';
import { GAME_DURATION } from '../lib/gameData';
import { supabase } from '../lib/supabase';

interface GameScreenProps {
  isImpostor: boolean;
  location: string | null;
  isHost: boolean;
  roomCode: string;
  onEndGame: () => void;
}

export default function GameScreen({ isImpostor, location, isHost, roomCode, onEndGame }: GameScreenProps) {
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [isStartingVote, setIsStartingVote] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Auto-start voting when timer ends
          if (isHost) {
            handleStartVoting();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isHost]);

  const handleStartVoting = async () => {
    if (!isHost || isStartingVote) return;

    setIsStartingVote(true);
    try {
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'voting' })
        .eq('code', roomCode);

      if (error) throw error;
    } catch (error) {
      console.error('Error starting voting:', error);
      alert('Failed to start voting. Please try again.');
      setIsStartingVote(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimerColor = () => {
    if (timeLeft > 180) return 'text-green-500';
    if (timeLeft > 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className={`text-6xl font-bold mb-2 ${getTimerColor()}`}>
            <Clock className="inline mb-2" size={48} />
            <div>{formatTime(timeLeft)}</div>
          </div>
        </div>

        {isImpostor ? (
          <div className="bg-red-600 rounded-lg p-8 text-center">
            <AlertCircle size={64} className="mx-auto mb-4" />
            <h1 className="text-4xl font-bold mb-2">YOU ARE THE</h1>
            <h2 className="text-5xl font-bold">IMPOSTOR</h2>
            <p className="mt-4 text-red-200">
              Figure out the location without revealing yourself!
            </p>
          </div>
        ) : (
          <div className="bg-blue-600 rounded-lg p-8 text-center">
            <MapPin size={64} className="mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-4">LOCATION:</h2>
            <h1 className="text-5xl font-bold mb-4">{location}</h1>
            <div className="bg-blue-700 rounded-lg p-4 mt-6">
              <p className="text-lg font-semibold mb-2">You are a Citizen</p>
              <p className="text-blue-200 text-sm">
                Find the impostor who doesn't know the location!
              </p>
            </div>
          </div>
        )}

        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="font-semibold mb-3">How to Play:</h3>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>• Take turns asking questions about the location</li>
            <li>• Citizens: Try to figure out who the impostor is</li>
            <li>• Impostor: Blend in and guess the location</li>
            <li>• Vote when you're ready to accuse someone!</li>
          </ul>
        </div>

        {isHost && (
          <div className="space-y-3">
            <button
              onClick={handleStartVoting}
              disabled={isStartingVote}
              className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-700 disabled:cursor-not-allowed py-4 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Vote size={20} />
              {isStartingVote ? 'Starting Vote...' : 'Start Voting'}
            </button>
            <button
              onClick={onEndGame}
              className="w-full bg-red-600 hover:bg-red-700 py-4 rounded-lg font-semibold transition-colors"
            >
              End Game
            </button>
          </div>
        )}

        {timeLeft === 0 && !isHost && (
          <div className="bg-yellow-600 rounded-lg p-4 text-center font-semibold">
            Time's up! Waiting for host to start voting...
          </div>
        )}
      </div>
    </div>
  );
}
