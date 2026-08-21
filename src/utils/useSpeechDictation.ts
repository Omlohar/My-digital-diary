import { useState, useEffect, useRef, useCallback } from 'react';
import { playMicStartSound, playMicStopSound, playClickSound } from './sound';

interface UseSpeechDictationProps {
  initialLanguage?: string;
  soundEnabled?: boolean;
  onTranscriptReceived: (text: string) => void;
  onShowToast: (msg: string) => void;
}

export function useSpeechDictation({
  initialLanguage = 'hi',
  soundEnabled = true,
  onTranscriptReceived,
  onShowToast,
}: UseSpeechDictationProps) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-US'>(
    initialLanguage === 'hi' ? 'hi-IN' : 'en-US'
  );

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const voiceLangRef = useRef<'hi-IN' | 'en-US'>(voiceLang);
  const soundEnabledRef = useRef(soundEnabled);
  const onTranscriptRef = useRef(onTranscriptReceived);
  const onToastRef = useRef(onShowToast);

  // Keep refs synchronized to prevent stale closures
  useEffect(() => {
    voiceLangRef.current = voiceLang;
  }, [voiceLang]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onTranscriptRef.current = onTranscriptReceived;
  }, [onTranscriptReceived]);

  useEffect(() => {
    onToastRef.current = onShowToast;
  }, [onShowToast]);

  // Sync default voiceLang when UI language changes
  useEffect(() => {
    const defaultVoice = initialLanguage === 'hi' ? 'hi-IN' : 'en-US';
    setVoiceLang(defaultVoice);
    voiceLangRef.current = defaultVoice;
    if (recognitionRef.current && isListeningRef.current) {
      try {
        recognitionRef.current.lang = defaultVoice;
      } catch {}
    }
  }, [initialLanguage]);

  // Setup SpeechRecognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = voiceLangRef.current;

      recognition.onstart = () => {
        setIsListening(true);
        isListeningRef.current = true;
      };

      recognition.onresult = (event: any) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += transcript;
          } else {
            interimChunk += transcript;
          }
        }

        setInterimTranscript(interimChunk);

        if (finalChunk.trim()) {
          onTranscriptRef.current(finalChunk.trim());
          setInterimTranscript('');
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition status/error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onToastRef.current('⚠️ माइक्रोफ़ोन की अनुमति दें (Please allow microphone access)');
          setIsListening(false);
          isListeningRef.current = false;
        } else if (event.error === 'network') {
          onToastRef.current('⚠️ इंटरनेट कनेक्शन समस्या (Network issue)');
          setIsListening(false);
          isListeningRef.current = false;
        }
      };

      recognition.onend = () => {
        // Auto-restart if user still intended to listen (e.g. brief pause in speech)
        if (isListeningRef.current) {
          try {
            recognition.lang = voiceLangRef.current;
            recognition.start();
          } catch (e) {
            setIsListening(false);
            isListeningRef.current = false;
          }
        } else {
          setIsListening(false);
          setInterimTranscript('');
        }
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.error('Failed to initialize speech recognition:', err);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition || !recognitionRef.current) {
      onToastRef.current('⚠️ आपके ब्राउज़र में Voice-to-Text उपलब्ध नहीं है (Web Speech API not supported)');
      return;
    }

    try {
      playMicStartSound(soundEnabledRef.current);
      recognitionRef.current.lang = voiceLangRef.current;
      isListeningRef.current = true;
      recognitionRef.current.start();
      setIsListening(true);
      onToastRef.current('🎙️ बोलिए... (Listening...)');
    } catch (err: any) {
      // If already started, ignore error
      if (err.name === 'InvalidStateError') {
        setIsListening(true);
        isListeningRef.current = true;
      } else {
        console.warn('Speech start error:', err);
        setIsListening(false);
        isListeningRef.current = false;
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    playMicStopSound(soundEnabledRef.current);
    isListeningRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  const changeVoiceLang = useCallback((newLang: 'hi-IN' | 'en-US') => {
    playClickSound(soundEnabledRef.current);
    setVoiceLang(newLang);
    voiceLangRef.current = newLang;

    if (recognitionRef.current && isListeningRef.current) {
      try {
        recognitionRef.current.stop();
        setTimeout(() => {
          if (isListeningRef.current && recognitionRef.current) {
            recognitionRef.current.lang = newLang;
            recognitionRef.current.start();
          }
        }, 150);
      } catch {}
    }
  }, []);

  return {
    isListening,
    interimTranscript,
    voiceLang,
    startListening,
    stopListening,
    toggleListening,
    changeVoiceLang,
  };
}
