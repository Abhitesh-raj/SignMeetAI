import React, { useRef, useEffect } from 'react';
import { MessagesSquare, User, Sparkles } from 'lucide-react';

const Transcript = ({ messages, currentUserName }) => {
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <div className="flex flex-col h-full bg-[#12121A]/80 backdrop-blur-xl rounded-3xl border border-white/5 overflow-hidden shadow-inner">
            <div className="p-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <MessagesSquare size={18} className="text-cyan-400" />
                    <h3 className="text-sm font-black uppercase tracking-[0.15em] text-slate-300">Live Transcript</h3>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full">
                    <Sparkles size={10} className="text-cyan-400 animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-cyan-400">AI Active</span>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-5 space-y-4 scroll-smooth custom-scrollbar"
            >
                {messages.map((msg, idx) => {
                    const isMe = msg.sender === currentUserName || msg.sender === 'You';
                    return (
                        <div
                            key={idx}
                            className={`group animate-in fade-in slide-in-from-bottom-2 duration-300 ${isMe ? 'items-end' : 'items-start'
                                } flex flex-col gap-1`}
                        >
                            <div className="flex items-center gap-2 mb-1 px-1">
                                <div className={`w-4 h-4 rounded flex items-center justify-center ${isMe ? 'bg-cyan-500 text-black' : 'bg-purple-500 text-white'
                                    } text-[8px] font-black uppercase`}>
                                    {(msg.sender || '?')[0]}
                                </div>
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    {isMe ? 'You' : msg.sender}
                                </span>
                            </div>
                            <div className={`max-w-[90%] px-4 py-3 rounded-2xl text-sm font-medium leading-relaxed ${isMe
                                ? 'bg-cyan-500/10 text-cyan-100 border border-cyan-500/20 rounded-tr-none'
                                : 'bg-white/5 text-slate-200 border border-white/5 rounded-tl-none'
                                } shadow-sm group-hover:shadow-md transition-shadow`}>
                                {msg.type === 'sign' ? (
                                    <span className="flex items-center gap-2 italic text-cyan-400 font-bold">
                                        <Sparkles size={14} />
                                        {msg.text}
                                    </span>
                                ) : msg.text}
                            </div>
                        </div>
                    );
                })}

                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center opacity-40 py-20 grayscale">
                        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 border border-white/5">
                            <MessagesSquare size={32} className="text-slate-500" />
                        </div>
                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest text-center px-8">
                            Waiting for<br />voice or signs...
                        </p>
                    </div>
                )}
            </div>

            {/* Hint Box */}
            <div className="p-4 bg-white/5 border-t border-white/5">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter text-center">
                    AI automatically converts sign gestures to text
                </p>
            </div>
        </div>
    );
};

export default Transcript;
