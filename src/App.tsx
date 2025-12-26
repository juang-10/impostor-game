import { useState, useEffect } from 'react';
import Landing from './components/Landing';
import Lobby from './components/Lobby';
import GameScreen from './components/GameScreen';
import { supabase, Room } from './lib/supabase';
import { generateRoomCode, getRandomLocation } from './lib/gameData';

type GameState = 'landing' | 'lobby' | 'playing' | 'finished';

function App() {
  const [gameState, setGameState] = useState<GameState>('landing');
  const [roomCode, setRoomCode] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);

  useEffect(() => {
    if (!roomCode) return;

    const channel = supabase
      .channel(`room-status:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${roomCode}`,
        },
        (payload) => {
          const updatedRoom = payload.new as Room;
          setRoom(updatedRoom);

          if (updatedRoom.status === 'playing') {
            setGameState('playing');
          } else if (updatedRoom.status === 'finished') {
            setGameState('finished');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode]);

  const handleCreateRoom = async (name: string) => {
    try {
      const code = generateRoomCode();

      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .insert({
          code,
          status: 'waiting',
        })
        .select()
        .single();

      if (roomError) throw roomError;

      const { data: playerData, error: playerError } = await supabase
        .from('players')
        .insert({
          room_code: code,
          name,
          is_host: true,
        })
        .select()
        .single();

      if (playerError) throw playerError;

      setRoomCode(code);
      setPlayerId(playerData.id);
      setPlayerName(name);
      setIsHost(true);
      setRoom(roomData);
      setGameState('lobby');
    } catch (error) {
      console.error('Error creating room:', error);
      alert('Failed to create room. Please try again.');
    }
  };

  const handleJoinRoom = async (name: string, code: string) => {
    try {
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select()
        .eq('code', code)
        .maybeSingle();

      if (roomError) throw roomError;
      if (!roomData) {
        alert('Room not found!');
        return;
      }

      if (roomData.status !== 'waiting') {
        alert('Game already in progress!');
        return;
      }

      const { data: playerData, error: playerError } = await supabase
        .from('players')
        .insert({
          room_code: code,
          name,
          is_host: false,
        })
        .select()
        .single();

      if (playerError) throw playerError;

      setRoomCode(code);
      setPlayerId(playerData.id);
      setPlayerName(name);
      setIsHost(false);
      setRoom(roomData);
      setGameState('lobby');
    } catch (error) {
      console.error('Error joining room:', error);
      alert('Failed to join room. Please try again.');
    }
  };

  const handleStartGame = async () => {
    if (!isHost || !roomCode) return;

    try {
      const { data: players } = await supabase
        .from('players')
        .select('id')
        .eq('room_code', roomCode);

      if (!players || players.length < 3) {
        alert('Need at least 3 players to start!');
        return;
      }

      const location = getRandomLocation();
      const impostorIndex = Math.floor(Math.random() * players.length);
      const impostorId = players[impostorIndex].id;

      const { error } = await supabase
        .from('rooms')
        .update({
          status: 'playing',
          current_location: location,
          impostor_player_id: impostorId,
        })
        .eq('code', roomCode);

      if (error) throw error;
    } catch (error) {
      console.error('Error starting game:', error);
      alert('Failed to start game. Please try again.');
    }
  };

  const handleEndGame = async () => {
    if (!isHost || !roomCode) return;

    try {
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'finished' })
        .eq('code', roomCode);

      if (error) throw error;

      setTimeout(() => {
        window.location.reload();
      }, 3000);
    } catch (error) {
      console.error('Error ending game:', error);
    }
  };

  const isImpostor = room?.impostor_player_id === playerId;

  if (gameState === 'landing') {
    return <Landing onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} />;
  }

  if (gameState === 'lobby') {
    return (
      <Lobby
        roomCode={roomCode}
        playerId={playerId}
        isHost={isHost}
        onStartGame={handleStartGame}
      />
    );
  }

  if (gameState === 'playing') {
    return (
      <GameScreen
        isImpostor={isImpostor}
        location={room?.current_location || null}
        isHost={isHost}
        onEndGame={handleEndGame}
      />
    );
  }

  if (gameState === 'finished') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Game Over!</h1>
          <p className="text-xl mb-2">The location was: <span className="font-bold text-blue-400">{room?.current_location}</span></p>
          <p className="text-gray-400 mb-6">Reloading...</p>
        </div>
      </div>
    );
  }

  return null;
}

export default App;
