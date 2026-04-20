import React, { useRef, useEffect, useState, useCallback } from 'react';
import { detectGesture, createStabilityBuffer } from '../utils/aslGestures';

const SignDetector = ({ localVideoRef, onSignText, isActive }) => {
    const [letterBuffer, setLetterBuffer] = useState('');
    const [isHandDetected, setIsHandDetected] = useState(false);
    const [lastSign, setLastSign] = useState('');

    // Refs for stable access in callbacks
    const animFrameRef = useRef();
    const onSignTextRef = useRef(onSignText);
    const letterBufferRef = useRef('');
    const lastDetectedRef = useRef('');
    const lastDetectionTimeRef = useRef(0);
    const lastHandSeenTimeRef = useRef(0);
    const stableDetectRef = useRef(createStabilityBuffer(4));

    // MediaPipe instance ref
    const handsRef = useRef(null);

    useEffect(() => { onSignTextRef.current = onSignText; }, [onSignText]);
    useEffect(() => { letterBufferRef.current = letterBuffer; }, [letterBuffer]);

    // Word-level signs that fire directly
    const WORD_SIGNS = new Set(['I LOVE YOU', 'THUMBS UP', 'THUMBS DOWN', 'CLOSED FIST']);
    const SPACE_SIGNS = new Set(['SPACE']);

    const onResults = useCallback((results) => {
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            setIsHandDetected(false);
            const now = Date.now();
            if (now - lastHandSeenTimeRef.current > 1500 && letterBufferRef.current.length > 0) {
                onSignTextRef.current(letterBufferRef.current.trim());
                setLetterBuffer('');
            }
            return;
        }

        setIsHandDetected(true);
        lastHandSeenTimeRef.current = Date.now();
        const landmarks = results.multiHandLandmarks[0];

        try {
            const detected = stableDetectRef.current(landmarks);
            if (!detected) return;

            const cleanSign = detected.toUpperCase().replace(/^ASL_/, '').replace(/_/g, ' ');
            const now = Date.now();
            const lastTime = lastDetectionTimeRef.current;

            if (now - lastTime < 2500) return;

            lastDetectedRef.current = cleanSign;
            lastDetectionTimeRef.current = now;
            setLastSign(cleanSign);

            if (SPACE_SIGNS.has(cleanSign)) {
                if (letterBufferRef.current.length > 0) {
                    onSignTextRef.current(letterBufferRef.current.trim());
                    setLetterBuffer('');
                }
            } else if (WORD_SIGNS.has(cleanSign)) {
                onSignTextRef.current(cleanSign);
            } else {
                setLetterBuffer(prev => prev + cleanSign);
            }
        } catch (e) {
            console.error('Detection error:', e);
        }
    }, []);

    useEffect(() => {
        if (!isActive) return;

        let handsInstance = null;
        let animFrame = null;
        let running = true;

        async function loadAndStart() {
            // Load MediaPipe from CDN dynamically
            await new Promise((resolve) => {
                if (window.Hands) return resolve();
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js';
                script.crossOrigin = 'anonymous';
                script.onload = resolve;
                document.head.appendChild(script);
            });

            if (!running) return;

            handsInstance = new window.Hands({
                locateFile: (file) =>
                    `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`
            });

            handsInstance.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.75,
                minTrackingConfidence: 0.5,
            });

            handsInstance.onResults(onResults);
            handsRef.current = handsInstance;

            async function detect() {
                if (!running) return;
                const video = localVideoRef.current;
                if (video && video.readyState >= 2 && video.videoWidth > 0) {
                    try {
                        await handsInstance.send({ image: video });
                    } catch (e) { }
                }
                animFrame = requestAnimationFrame(detect);
                animFrameRef.current = animFrame;
            }
            detect();
        }

        loadAndStart();

        return () => {
            running = false;
            if (animFrame) cancelAnimationFrame(animFrame);
            if (handsInstance) {
                try {
                    handsInstance.close();
                } catch (e) { }
            }
            handsRef.current = null;
        };
    }, [isActive, localVideoRef, onResults]);

    if (!isActive) return null;

    return (
        <div className="absolute top-4 left-4 flex flex-col gap-2 z-50 pointer-events-none">
            {isHandDetected && (
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 bg-emerald-500/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-400/30 shadow-lg">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                        <span className="text-[10px] font-black uppercase text-white tracking-widest">Hand Detected</span>
                    </div>
                    {lastSign && (
                        <div className="bg-black/60 backdrop-blur-sm px-2 py-1 rounded-xl border border-white/5">
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{lastSign}</span>
                        </div>
                    )}
                </div>
            )}

            {letterBuffer.length > 0 && (
                <div className="bg-black/80 backdrop-blur-xl px-4 py-2 rounded-2xl border border-cyan-500/30 shadow-2xl flex flex-col gap-0.5 mt-1">
                    <span className="text-[9px] font-black uppercase text-slate-500 tracking-[0.2em]">Signing</span>
                    <div className="flex items-center gap-1">
                        <span className="text-lg font-black text-cyan-400 tracking-tight">{letterBuffer}</span>
                        <span className="w-1.5 h-5 bg-cyan-400 animate-pulse rounded-full" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default SignDetector;
