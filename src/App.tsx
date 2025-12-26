import { useState, useEffect } from 'react';
import Landing from './components/Landing';
import Lobby from './components/Lobby';
import GameScreen from './components/GameScreen';
import VotingScreen from './components/VotingScreen';
import ResultsScreen from './components/ResultsScreen';
import { supabase, Room } from './lib/supabase';
import { generateRoomCode, getRandomLocation } from './lib/gameData';

type GameState = 'landing' | 'lobby' | 'playing' | 'voting' | 'finished';

function App() {
  const [gameState, setGameState] = useState<GameState>('landing');
  const [roomCode, setRoomCode] = useState('');
  const [playerId, setPlayerId] = useState('');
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
          } else if (updatedRoom.status === 'voting') {
            setGameState('voting');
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
      // If ending from playing state, go to voting first
      if (gameState === 'playing') {
        const { error } = await supabase
          .from('rooms')
          .update({ status: 'voting' })
          .eq('code', roomCode);

        if (error) throw error;
      } else {
        // Otherwise go directly to finished
        const { error } = await supabase
          .from('rooms')
          .update({ status: 'finished' })
          .eq('code', roomCode);

        if (error) throw error;
      }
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
        roomCode={roomCode}
        onEndGame={handleEndGame}
      />
    );
  }

  if (gameState === 'voting') {
    return (
      <VotingScreen
        roomCode={roomCode}
        playerId={playerId}
        isHost={isHost}
      />
    );
  }

  if (gameState === 'finished') {
    return (
      <ResultsScreen
        roomCode={roomCode}
        playerId={playerId}
        impostorId={room?.impostor_player_id || ''}
        location={room?.current_location || 'Unknown'}
      />
    );
  }

  return null;
}

export default App;
