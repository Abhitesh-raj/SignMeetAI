import React, { useRef, useEffect, useCallback, Suspense, lazy } from 'react';
import { usePeer } from '../hooks/usePeer';
import { useSpeech } from '../hooks/useSpeech';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Copy, Radio, Loader2 } from 'lucide-react';
import { WS_BASE_URL } from '../utils/config';

import Transcript from './Transcript';

// Lazy load SignDetector for better error isolation
const SignDetector = lazy(() => import('./SignDetector'));

const VideoCall = ({ roomId, userName, isCreator, onEndCall }) => {
    const [messages, setMessages] = React.useState([]);
    const [aiError, setAiError] = React.useState(false);
    const transcriptWsRef = useRef(null);

    // 1. Peer & Media Logic
    const {
        localStream,
        remoteStream,
        isConnected,
        isMicOn,
        isCameraOn,
        toggleMic,
        toggleCamera,
        endCall
    } = usePeer(roomId, userName, isCreator, onEndCall);

    // 2. Transcript WebSocket
    useEffect(() => {
        const wsUrl = `${WS_BASE_URL}/ws/transcript/${roomId}/`;
        console.log('Connecting to Transcript WS:', wsUrl);
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => console.log('Transcript WS Connected SUCCESS');
        ws.onerror = (err) => console.error('Transcript WS Error:', err);
        ws.onclose = (e) => console.warn('Transcript WS Closed:', e.code, e.reason);

        ws.onmessage = (e) => {
            const data = JSON.parse(e.data);
            setMessages((prev) => [...prev, data]);
        };
        transcriptWsRef.current = ws;
        return () => ws.close();
    }, [roomId]);

    const broadcastMsg = useCallback((text, type = 'speech') => {
        if (transcriptWsRef.current?.readyState === WebSocket.OPEN) {
            transcriptWsRef.current.send(JSON.stringify({
                type,
                text,
                sender: userName || 'User'
            }));
        }
    }, [userName]);

    // 3. AI Speech Logic
    const { toggleListening } = useSpeech((text) => broadcastMsg(text, 'speech'));

    // Sync speech engine with mic toggle
    useEffect(() => {
        toggleListening(isMicOn);
    }, [isMicOn, toggleListening]);

    const onSignDetected = (sign) => {
        broadcastMsg(sign, 'sign');
    };

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            console.log(`[VideoCall] Attaching local stream. Video: ${localStream.getVideoTracks().length}, Audio: ${localStream.getAudioTracks().length}`);
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream]);

    useEffect(() => {
        const video = remoteVideoRef.current;
        if (video && remoteStream) {
            console.log('Attaching remote stream. Video tracks:', remoteStream.getVideoTracks().length);
            video.srcObject = remoteStream;

            // Explicitly play to bypass some browser autoplay restrictions
            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    console.warn("Autoplay was prevented. User may need to click to start video.", error);
                });
            }
        }
    }, [remoteStream, isConnected]);

    const copyRoomId = () => {
        navigator.clipboard.writeText(roomId);
    };

    return (
        <div className="fixed inset-0 bg-[#0A0A0F] text-slate-200 flex flex-col z-50 font-sans overflow-hidden">
            {/* HEADER BAR */}
            <header className="h-14 md:h-16 flex items-center justify-between px-4 md:px-6 bg-[#0A0A0F] border-b border-white/5 shadow-md">
                <div className="flex items-center gap-2 md:gap-3">
                    <div className="w-6 h-6 md:w-8 md:h-8 bg-cyan-500 rounded flex items-center justify-center text-black font-black text-[10px] md:text-sm">■</div>
                    <h1 className="text-sm md:text-lg font-black tracking-tighter text-white">SignMeet<span className="text-cyan-400">Ai</span></h1>
                </div>

                <div className="flex items-center gap-2 px-3 md:px-4 py-1.5 bg-white/5 border border-white/10 rounded-full">
                    <span className="hidden sm:inline text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mr-2">Room:</span>
                    <span className="text-xs md:text-sm font-bold text-cyan-400 font-mono">{roomId}</span>
                    <button onClick={copyRoomId} className="hover:text-white transition-colors ml-1 p-1">
                        <Copy size={12} className="md:w-[14px] md:h-[14px]" />
                    </button>
                </div>

                <div className="flex items-center gap-2 md:gap-3">
                    <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1 md:gap-2">
                            <span className={`px-1.5 md:px-2 py-0.5 rounded text-[8px] md:text-[10px] font-bold uppercase ${isCreator ? 'bg-purple-500/20 text-purple-400' : 'bg-cyan-500/20 text-cyan-400'}`}>
                                {isCreator ? 'Host' : 'Guest'}
                            </span>
                            <div className="hidden xs:flex items-center gap-1 md:gap-2 px-2 md:px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-lg">
                                <Radio size={12} className="text-red-500 animate-pulse" />
                                <span className="text-[8px] md:text-[10px] font-black uppercase text-red-500 tracking-widest">Live</span>
                            </div>
                        </div>
                        <div className="text-[8px] md:text-[9px] text-slate-500 font-mono mt-1 hidden sm:block">
                            Local: {localStream?.getVideoTracks().length || 0}V / {localStream?.getAudioTracks().length || 0}A
                        </div>
                    </div>
                </div>
            </header>

            {/* MAIN CALL AREA */}
            <main className="flex-1 flex flex-col md:flex-row p-2 md:p-4 gap-2 md:gap-4 overflow-hidden relative bg-[radial-gradient(circle_at_center,_#12121A_0%,_#0A0A0F_100%)]">

                {/* LEFT: VIDEO AREA (70% on desktop, ~50% on mobile) */}
                <div className="flex-[0.6] md:flex-[0.7] h-[45vh] md:h-full relative rounded-2xl md:rounded-3xl overflow-hidden bg-black border border-white/5 shadow-2xl group">
                    {isConnected ? (
                        <video
                            ref={remoteVideoRef}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900/50">
                            <div className="w-12 h-12 md:w-20 md:h-20 rounded-full bg-cyan-500/10 flex items-center justify-center mb-4">
                                <LoaderIcon className="animate-spin text-cyan-500 w-6 h-6 md:w-8 md:h-8" />
                            </div>
                            <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px] md:text-xs">Waiting for peer...</p>
                        </div>
                    )}

                    {/* Remote Name Overlay */}
                    <div className="absolute bottom-4 left-4 md:bottom-6 md:left-6 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 md:px-4 py-1.5 md:py-2 rounded-xl border border-white/5">
                        <span className="text-[10px] md:text-xs font-bold text-white tracking-wide">
                            {isCreator ? "Guest" : "Host"}
                        </span>
                    </div>

                    {/* RIGHT BOTTOM: LOCAL VIDEO OVERLAY */}
                    <div className="absolute bottom-4 right-4 md:bottom-6 md:right-6 w-[120px] md:w-[200px] aspect-video bg-zinc-800 rounded-xl md:rounded-2xl border-2 border-cyan-400/50 overflow-hidden shadow-2xl z-20 ring-4 ring-black/40">
                        <video
                            ref={localVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className={`w-full h-full object-cover ${!isCameraOn ? 'hidden' : ''}`}
                        />
                        {!isCameraOn && (
                            <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                                <VideoOff className="text-slate-600 w-6 h-6" />
                            </div>
                        )}
                        <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/40 backdrop-blur-sm px-1.5 md:px-2 py-0.5 rounded-md border border-white/5">
                            <span className="text-[8px] md:text-[10px] font-bold text-white tracking-tight">You</span>
                        </div>
                        {/* Sign Recognition integration point */}
                        <Suspense fallback={
                            <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                                <span className="text-[8px] font-bold text-slate-400 animate-pulse uppercase tracking-widest">AI...</span>
                            </div>
                        }>
                            <SignDetector
                                localVideoRef={localVideoRef}
                                onSignText={onSignDetected}
                                isActive={isCameraOn}
                            />
                        </Suspense>
                    </div>
                </div>

                {/* RIGHT: TRANSCRIPT PANEL (30% on desktop, remaining on mobile) */}
                <div className="flex-[0.4] md:flex-[0.3] flex flex-col min-h-0">
                    <Transcript messages={messages} currentUserName={userName} />
                </div>
            </main>

            <footer className="h-20 md:h-24 bg-[#12121A] border-t border-white/5 flex items-center justify-center px-6 md:px-12 relative shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-30">

                {/* Center Controls */}
                <div className="flex items-center gap-4 md:gap-6">
                    <button
                        onClick={toggleMic}
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isMicOn ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20' : 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20 ring-4 ring-red-500/10'}`}
                    >
                        {isMicOn ? <Mic size={20} className="md:w-[22px] md:h-[22px]" strokeWidth={2.5} /> : <MicOff size={20} className="md:w-[22px] md:h-[22px]" />}
                    </button>

                    <button
                        onClick={toggleCamera}
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isCameraOn ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20' : 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20 ring-4 ring-red-500/10'}`}
                    >
                        {isCameraOn ? <Video size={20} className="md:w-[22px] md:h-[22px]" strokeWidth={2.5} /> : <VideoOff size={20} className="md:w-[22px] md:h-[22px]" />}
                    </button>

                    <button
                        onClick={endCall}
                        className="w-16 h-12 md:w-20 md:h-14 bg-red-600 hover:bg-red-700 text-white rounded-2xl md:rounded-3xl flex items-center justify-center transition-all duration-300 shadow-xl shadow-red-600/20 active:scale-95 group ring-4 ring-red-600/10"
                    >
                        <PhoneOff size={22} className="md:w-[24px] md:h-[24px] group-hover:-rotate-12 transition-transform" />
                    </button>
                </div>

                {/* Left Info Overlay (Hidden on small screens) */}
                <div className="absolute left-6 md:left-12 hidden lg:flex flex-col">
                    <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase mb-1">Session</span>
                    <span className="text-sm md:text-lg font-black text-white leading-none">In Progress</span>
                </div>

                {/* Room ID in Footer - Hidden on very small screens */}
                <div className="absolute right-6 md:right-12 flex items-center gap-2 md:gap-3">
                    <div className="hidden sm:flex flex-col items-end mr-2">
                        <span className="text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Room ID</span>
                        <span className="text-xs md:text-sm font-mono font-bold text-slate-300">{roomId}</span>
                    </div>
                    <button onClick={copyRoomId} className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 flex items-center justify-center transition-colors">
                        <Copy size={14} className="md:w-4 md:h-4" />
                    </button>
                </div>
            </footer>
        </div>
    );
};

const LoaderIcon = ({ size, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
);

export default VideoCall;
