import { useState, useEffect, useRef, useCallback } from 'react';
import Peer from 'peerjs';
import { WS_BASE_URL } from '../utils/config';

export const usePeer = (roomId, userName, isCreator, onEndCall) => {
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCameraOn, setIsCameraOn] = useState(true);

    const peerRef = useRef(null);
    const wsRef = useRef(null);
    const streamRef = useRef(null);
    const instanceId = useRef(Math.random().toString(36).substring(7)).current;

    console.log(`[usePeer:${instanceId}] Hook initialized. isCreator:`, isCreator, 'roomId:', roomId);

    // Store the other peer's ID in case we need to call them later
    const otherPeerIdRef = useRef(null);

    useEffect(() => {
        let destroyed = false;

        const init = async () => {
            // ── Step 1: Get local media (Try video, then audio-only, then none) ──
            let stream = null;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            } catch (err) {
                console.warn('Full media access failed, trying audio-only:', err);
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                } catch (_) {
                    console.warn('Audio-only also failed. Starting in "View Only" mode.');
                    // Create an empty stream so PeerJS doesn't complain about null if possible,
                    // or just stick with null and handle it below.
                    stream = new MediaStream();
                }
            }

            if (destroyed) {
                if (stream) stream.getTracks().forEach(t => t.stop());
                return;
            }

            if (stream) {
                const v = stream.getVideoTracks().length;
                const a = stream.getAudioTracks().length;
                console.log(`[usePeer:${instanceId}] Local stream acquired. Video: ${v}, Audio: ${a}`);
            }

            streamRef.current = stream;
            setLocalStream(stream);

            // ── Step 2: Create Peer AFTER stream is ready ──
            const peer = new Peer(undefined, {
                config: {
                    iceServers: [
                        { urls: 'stun:stun.l.google.com:19302' },
                        { urls: 'stun:stun1.l.google.com:19302' },
                    ]
                }
            });
            peerRef.current = peer;

            // ── Step 3: Handle incoming calls (creator answers) ──
            peer.on('call', (call) => {
                console.log('Receiving incoming call...');
                call.answer(streamRef.current);
                call.on('stream', (rStream) => {
                    const videoTracks = rStream.getVideoTracks().length;
                    const audioTracks = rStream.getAudioTracks().length;
                    console.log(`[usePeer] Received incoming stream. Tracks - Video: ${videoTracks}, Audio: ${audioTracks}`);

                    setIsConnected(true);
                    setRemoteStream(rStream);
                });
                call.on('error', (e) => console.error('Incoming call error:', e));
            });

            // ── Step 4: When peer ID is ready, connect to signaling WS ──
            peer.on('open', (myPeerId) => {
                if (destroyed) return;

                const wsUrl = `${WS_BASE_URL}/ws/signal/${roomId}/`;
                console.log('Connecting to Signaling WS:', wsUrl);
                const ws = new WebSocket(wsUrl);
                wsRef.current = ws;

                ws.onopen = () => {
                    console.log('Signaling WS Connected SUCCESS');
                    // Announce ourselves — stream is guaranteed ready by this point
                    ws.send(JSON.stringify({
                        type: 'peer_ready',
                        peerId: myPeerId,
                        isCreator
                    }));
                };
                ws.onerror = (err) => console.error('Signaling WS Error:', err);
                ws.onclose = (e) => console.warn('Signaling WS Closed:', e.code, e.reason);

                ws.onmessage = (e) => {
                    const data = JSON.parse(e.data);
                    console.log('Signaling message received:', data.type, 'from creator:', data.isCreator, 'target isCreator:', isCreator);

                    // Only react to messages from the OTHER side
                    if (data.type === 'peer_ready') {
                        if (data.peerId === myPeerId) {
                            console.log('Ignoring our own message');
                            return;
                        }

                        if (data.isCreator !== isCreator) {
                            console.log(`Peer discovered and matched: ${data.peerId} (isCreator: ${data.isCreator})`);
                            otherPeerIdRef.current = data.peerId;

                            // Host: Respond with my own ID
                            if (isCreator) {
                                console.log('Responding to guest with host peerId...');
                                ws.send(JSON.stringify({
                                    type: 'peer_ready',
                                    peerId: myPeerId,
                                    isCreator: true
                                }));
                            }

                            // Guest: Initiate the call
                            if (!isCreator) {
                                console.log('Initiating call to creator...');
                                makeCall(peer, data.peerId);
                            }
                        } else {
                            console.log('Ignoring message: same role (both creators or both joiners)');
                        }
                    }
                };

                ws.onerror = (err) => console.error('WS error:', err);
            });

            peer.on('error', (err) => console.error('PeerJS error:', err));
        };

        const makeCall = (peer, remotePeerId) => {
            if (!streamRef.current) {
                console.warn('Cannot make call: Local stream not ready');
                return;
            }

            console.log(`Calling ${remotePeerId}...`);
            const call = peer.call(remotePeerId, streamRef.current);

            call.on('stream', (rStream) => {
                const videoTracks = rStream.getVideoTracks().length;
                const audioTracks = rStream.getAudioTracks().length;
                console.log(`[usePeer] Received outgoing stream result. Tracks - Video: ${videoTracks}, Audio: ${audioTracks}`);

                setRemoteStream(rStream);
                setIsConnected(true);
            });

            call.on('error', (e) => console.error('Outgoing call error:', e));
        };

        init();

        return () => {
            destroyed = true;
            if (peerRef.current) peerRef.current.destroy();
            if (wsRef.current) wsRef.current.close();
            if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
        };
    }, [roomId, isCreator]);

    const toggleMic = useCallback(() => {
        const track = streamRef.current?.getAudioTracks()[0];
        if (!track) {
            console.warn('No audio track found to toggle');
            return;
        }
        track.enabled = !track.enabled;
        setIsMicOn(track.enabled);
    }, []);

    const toggleCamera = useCallback(() => {
        const track = streamRef.current?.getVideoTracks()[0];
        if (!track) {
            console.warn('No video track found to toggle');
            return;
        }
        track.enabled = !track.enabled;
        setIsCameraOn(track.enabled);
    }, []);

    const endCall = useCallback(() => {
        if (peerRef.current) peerRef.current.destroy();
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
        if (onEndCall) onEndCall();
    }, [onEndCall]);

    return { localStream, remoteStream, isConnected, isMicOn, isCameraOn, toggleMic, toggleCamera, endCall };
};
