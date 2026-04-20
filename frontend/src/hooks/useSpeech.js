import { useState, useCallback, useEffect, useRef } from 'react';

export const useSpeech = (onResult) => {
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    const lastIndexRef = useRef(-1);
    const onResultRef = useRef(onResult);

    // Always keep the ref up to date with the latest callback
    useEffect(() => {
        onResultRef.current = onResult;
    }, [onResult]);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition && !recognitionRef.current) {
            console.log("Initializing Speech Recognition...");
            const recognition = new SpeechRecognition();
            // Manual restart pattern for higher reliability
            recognition.continuous = false;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal && i > lastIndexRef.current) {
                        const transcript = event.results[i][0].transcript.trim();
                        if (transcript) {
                            console.log("Speech captured:", transcript);
                            onResultRef.current(transcript);
                        }
                        lastIndexRef.current = i;
                    }
                }
            };

            recognition.onerror = (event) => {
                if (event.error === 'no-speech') return;
                console.error('Speech recognition error:', event.error);
                if (event.error !== 'aborted') {
                    setIsListening(false);
                }
            };

            recognition.onend = () => {
                console.log("Speech recognition session ended. Resetting result index...");
                lastIndexRef.current = -1;

                // If we should be listening, restart with a small delay to avoid "busy" errors
                if (recognitionRef.current && recognitionRef.current.shouldBeListening) {
                    setTimeout(() => {
                        try {
                            if (recognitionRef.current.shouldBeListening) {
                                recognitionRef.current.start();
                                console.log("Speech recognition session restarted.");
                            }
                        } catch (e) {
                            console.error("Failed to restart recognition", e);
                        }
                    }, 200);
                }
            };

            recognitionRef.current = recognition;
        }
    }, []); // Only initialize once

    const toggleListening = useCallback((forceState) => {
        if (!recognitionRef.current) return;

        const nextState = forceState !== undefined ? forceState : !isListening;

        // Prevent redundant state changes if already in target state
        if (nextState === isListening && recognitionRef.current.shouldBeListening === nextState) {
            return;
        }

        console.log(`Transcription Toggle: ${nextState ? "ON" : "OFF"}`);

        if (nextState) {
            recognitionRef.current.shouldBeListening = true;
            try {
                recognitionRef.current.start();
                setIsListening(true);
            } catch (e) {
                // If it's already started, we just ensure state is synced
                if (e.name === 'InvalidStateError') {
                    setIsListening(true);
                } else {
                    console.error("Speech Start Error:", e);
                }
            }
        } else {
            recognitionRef.current.shouldBeListening = false;
            try {
                recognitionRef.current.stop();
            } catch (e) {
                console.warn("Speech Stop Error:", e);
            }
            setIsListening(false);
        }
    }, [isListening]);

    return { isListening, toggleListening };
};
