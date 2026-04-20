import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Copy, Plus, LogIn, Loader2, Video } from 'lucide-react';

import VideoCall from './components/VideoCall';
import { API_BASE_URL } from './utils/config';

// Set base URL for axios
axios.defaults.baseURL = API_BASE_URL;

function App() {
  const [view, setView] = useState('lobby'); // 'lobby' | 'call'
  const [userName, setUserName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [isCreator, setIsCreator] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [copied, setCopied] = useState(false);

  console.log('[App Render] View:', view, 'isCreator:', isCreator, 'roomId:', roomId);

  const handleCreateRoom = async () => {
    if (!userName) {
      setError('Please enter your name first');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/room/create/');
      const newRoomId = res.data.room_id;

      console.log('Room Created SUCCESS:', newRoomId, '- Transitioning to call as Host');
      setRoomId(newRoomId);
      setIsCreator(true);
      setView('call'); // Go straight to call
    } catch (e) {
      console.error('Create room error:', e);
      setError('Could not create room. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = () => {
    if (!userName || !roomId) {
      setError('Please enter your name and Room ID');
      return;
    }
    setError('');
    console.log('Join Room clicked - Setting isCreator to false');
    setIsCreator(false);
    setView('call');
  };

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (view === 'call') {
    return (
      <VideoCall
        roomId={roomId}
        userName={userName}
        isCreator={isCreator}
        onEndCall={() => {
          setView('lobby');
          setRoomId('');
          setWaiting(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] grid-bg flex items-center justify-center p-6">
      <div className="bg-[#12121A] w-full max-w-lg rounded-3xl p-8 md:p-12 border border-cyan-500/20 shadow-[0_0_50px_-12px_rgba(0,229,255,0.1)] relative overflow-hidden">
        {/* Accent Glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/10 blur-[80px] rounded-full"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/10 blur-[80px] rounded-full"></div>

        <div className="text-center mb-10">
          <div className="flex justify-center items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center text-black font-black">■</div>
            <h1 className="text-4xl font-black tracking-tighter text-white">SignMeet<span className="text-cyan-400">Ai</span></h1>
          </div>
          <p className="text-cyan-400/80 font-medium tracking-widest text-xs uppercase">Sign Language Video Calls</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-slate-400 text-xs font-bold uppercase mb-2 ml-1">Your Name</label>
            <input
              type="text"
              placeholder="e.g. John Doe"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full bg-[#0A0A0F] border border-slate-800 rounded-xl px-4 py-3.5 focus:border-cyan-500/50 outline-none transition-all placeholder:text-slate-700 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            {/* Create Section */}
            <div className="space-y-4">
              <h3 className="text-slate-300 font-bold text-sm px-1">Host a Meeting</h3>
              {!roomId ? (
                <button
                  onClick={handleCreateRoom}
                  disabled={loading}
                  className="w-full h-[120px] bg-gradient-to-br from-cyan-500 to-purple-600 rounded-2xl flex flex-col items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all group disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="animate-spin text-white" />
                  ) : (
                    <>
                      <div className="bg-white/20 p-2 rounded-lg group-hover:scale-110 transition-transform">
                        <Plus className="text-white" />
                      </div>
                      <span className="font-bold text-white">Create New Room</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="bg-[#0A0A0F] border border-cyan-500/30 rounded-2xl p-4 h-[120px] flex flex-col justify-between">
                  <div className="text-xs text-cyan-400/60 font-medium">Room ID:</div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-mono font-bold text-white leading-none">{roomId}</span>
                    <button onClick={copyRoomId} className="p-2 hover:bg-cyan-500/10 rounded-lg transition-colors">
                      <Copy size={18} className={copied ? 'text-green-400' : 'text-cyan-400'} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse"></div>
                    Waiting for peer...
                  </div>
                </div>
              )}
            </div>

            {/* Join Section */}
            <div className="space-y-4">
              <h3 className="text-slate-300 font-bold text-sm px-1">Join a Meeting</h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Paste Room ID"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-700 outline-none focus:border-cyan-500/30 transition-all font-mono text-sm h-[50px]"
                />
                <button
                  onClick={handleJoinRoom}
                  className="w-full h-[62px] border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <LogIn size={20} />
                  Join Room
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 py-3 px-4 rounded-xl text-xs font-bold text-center">
              {error}
            </div>
          )}
        </div>

        <div className="mt-12 text-center">
          <p className="text-slate-600 text-[10px] font-bold tracking-widest uppercase mb-1">Empowering Inclusion</p>
          <div className="h-0.5 w-12 bg-slate-800 mx-auto rounded-full"></div>
        </div>
      </div>
    </div>
  );
}

export default App;
