import React, { useRef, useEffect } from 'react';
import { Camera, Mic, MicOff, PhoneOff, VideoOff, Settings } from 'lucide-react';

const Controls = ({ isMuted, isVideoOff, onToggleMic, onToggleVideo, onLeave }) => {
    return (
        <div className="flex items-center justify-center gap-4 py-6">
            <button
                onClick={onToggleMic}
                className={`p-4 rounded-full transition-all duration-300 ${isMuted ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                    }`}
            >
                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </button>
            <button
                onClick={onToggleVideo}
                className={`p-4 rounded-full transition-all duration-300 ${isVideoOff ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                    }`}
            >
                {isVideoOff ? <VideoOff size={24} /> : <Camera size={24} />}
            </button>
            <button
                onClick={onLeave}
                className="p-4 bg-red-600 text-white rounded-full hover:bg-red-700 transition-all duration-300 transform hover:scale-110"
            >
                <PhoneOff size={24} />
            </button>
            <button className="p-4 bg-slate-800 text-slate-100 rounded-full hover:bg-slate-700 transition-all duration-300">
                <Settings size={24} />
            </button>
        </div>
    );
};

export default Controls;
