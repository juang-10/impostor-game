import { useState } from 'react';
import { UserPlus, Plus } from 'lucide-react';

interface LandingProps {
  onCreateRoom: (name: string) => void;
  onJoinRoom: (name: string, code: string) => void;
}

export default function Landing({ onCreateRoom, onJoinRoom }: LandingProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreateRoom(name.trim());
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && roomCode.trim().length === 4) {
      onJoinRoom(name.trim(), roomCode.trim().toUpperCase());
    }
  };

  if (mode === 'create') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <button
            onClick={() => setMode('menu')}
            className="mb-6 text-gray-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-4xl font-bold mb-8 text-center">Create Room</h1>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Your Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your name"
                maxLength={20}
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-lg font-semibold text-lg transition-colors"
            >
              Create Room
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (mode === 'join') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <button
            onClick={() => setMode('menu')}
            className="mb-6 text-gray-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-4xl font-bold mb-8 text-center">Join Room</h1>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Your Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="Enter your name"
                maxLength={20}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Room Code</label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-center text-2xl tracking-widest font-mono"
                placeholder="ABCD"
                maxLength={4}
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-green-600 hover:bg-green-700 py-4 rounded-lg font-semibold text-lg transition-colors"
            >
              Join Room
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-3">IMPOSTOR</h1>
          <p className="text-gray-400 text-lg">Find the spy among you</p>
        </div>
        <button
          onClick={() => setMode('create')}
          className="w-full bg-blue-600 hover:bg-blue-700 py-6 rounded-lg font-semibold text-xl transition-colors flex items-center justify-center gap-3"
        >
          <Plus size={24} />
          Create Room
        </button>
        <button
          onClick={() => setMode('join')}
          className="w-full bg-green-600 hover:bg-green-700 py-6 rounded-lg font-semibold text-xl transition-colors flex items-center justify-center gap-3"
        >
          <UserPlus size={24} />
          Join Room
        </button>
      </div>
    </div>
  );
}
