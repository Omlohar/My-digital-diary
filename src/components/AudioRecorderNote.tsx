import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Trash2, 
  RotateCcw, 
  Volume2, 
  Download, 
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { DiarySettings } from '../types';
import { translations } from '../utils/translations';
import { playClickSound } from '../utils/sound';

interface AudioRecorderNoteProps {
  audioNote?: string; // base64 data url
  audioDuration?: number;
  settings: DiarySettings;
  textColor?: string;
  onSaveAudio: (audioDataUrl: string, durationSec: number) => void;
  onDeleteAudio: () => void;
}

export const AudioRecorderNote: React.FC<AudioRecorderNoteProps> = ({
  audioNote,
  audioDuration = 0,
  settings,
  textColor,
  onSaveAudio,
  onDeleteAudio,
}) => {
  const t = translations[settings.language];
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [currentPlayTime, setCurrentPlayTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(audioDuration);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
    };
  }, []);

  // Sync total duration if audioNote changes
  useEffect(() => {
    if (audioDuration) {
      setTotalDuration(audioDuration);
    }
  }, [audioDuration]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  // Start Voice Recording
  const startRecording = async () => {
    playClickSound(settings.soundEnabled);
    setErrorMsg(null);
    audioChunksRef.current = [];
    setRecordingSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Select mimeType supported by browser
      let options: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options = { mimeType: 'audio/webm;codecs=opus' };
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options = { mimeType: 'audio/mp4' };
      } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        options = { mimeType: 'audio/ogg;codecs=opus' };
      }

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const durationSec = recordingSeconds;

        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            onSaveAudio(reader.result as string, durationSec);
            setTotalDuration(durationSec);
          }
        };
        reader.readAsDataURL(audioBlob);

        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      recorder.start(250); // collect in 250ms chunks
      setIsRecording(true);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Audio recording error:', err);
      setErrorMsg(settings.language === 'hi'
        ? 'माइक्रोफ़ोन चालू करने की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।'
        : 'Microphone permission denied. Please allow microphone access in your browser settings.');
    }
  };

  // Stop Recording
  const stopRecording = () => {
    playClickSound(settings.soundEnabled);
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // Play Recorded Voice Memo
  const togglePlayAudio = () => {
    playClickSound(settings.soundEnabled);
    if (!audioNote) return;

    if (!audioElementRef.current) {
      const audio = new Audio(audioNote);
      audioElementRef.current = audio;

      audio.ontimeupdate = () => {
        if (audio.duration && !isNaN(audio.duration)) {
          const progress = (audio.currentTime / audio.duration) * 100;
          setPlaybackProgress(progress);
          setCurrentPlayTime(audio.currentTime);
          if (!totalDuration || isNaN(totalDuration)) {
            setTotalDuration(audio.duration);
          }
        }
      };

      audio.onended = () => {
        setIsPlaying(false);
        setPlaybackProgress(0);
        setCurrentPlayTime(0);
      };

      audio.onloadedmetadata = () => {
        if (audio.duration && !isNaN(audio.duration)) {
          setTotalDuration(audio.duration);
        }
      };
    }

    if (isPlaying) {
      audioElementRef.current.pause();
      setIsPlaying(false);
    } else {
      audioElementRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.error('Playback error:', err);
      });
    }
  };

  // Seek bar
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    setPlaybackProgress(value);
    if (audioElementRef.current && audioElementRef.current.duration) {
      const newTime = (value / 100) * audioElementRef.current.duration;
      audioElementRef.current.currentTime = newTime;
      setCurrentPlayTime(newTime);
    }
  };

  // Re-record Voice Note
  const handleReRecord = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }
    setIsPlaying(false);
    setPlaybackProgress(0);
    setCurrentPlayTime(0);
    onDeleteAudio();
    setTimeout(() => {
      startRecording();
    }, 150);
  };

  // Download Audio Note
  const handleDownload = () => {
    if (!audioNote) return;
    const a = document.createElement('a');
    a.href = audioNote;
    a.download = `diary_voice_note_${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div id="voice-recorder-note-card" className="mb-4 select-none">
      {/* 1. Live Recording State */}
      {isRecording && (
        <div className="flex items-center justify-between p-3.5 bg-rose-500/10 dark:bg-rose-500/20 border-2 border-rose-500/40 rounded-2xl shadow-sm backdrop-blur-sm animate-pulse">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-6 h-6 rounded-full bg-rose-500/30 animate-ping" />
              <div className="w-3.5 h-3.5 rounded-full bg-rose-600 shadow-md" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                {t.voiceRecordingLive}
              </span>
              <span className="text-lg font-extrabold font-mono text-rose-700 dark:text-rose-300">
                {formatTime(recordingSeconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Animated Recording Waveform */}
            <div className="hidden sm:flex items-center gap-1 px-3">
              {[40, 70, 90, 60, 100, 75, 45, 85, 55, 95].map((height, i) => (
                <div 
                  key={i} 
                  style={{ height: `${(height / 100) * 22}px` }} 
                  className="w-1 bg-rose-500 rounded-full animate-pulse" 
                />
              ))}
            </div>

            <button
              id="btn-stop-audio-recording"
              type="button"
              onClick={stopRecording}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>{t.voiceRecordStop}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Recorded Audio Memo Player */}
      {!isRecording && audioNote && (
        <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80 rounded-2xl shadow-sm backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Left: Play/Pause Button & Time */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              id="btn-play-voice-note"
              type="button"
              onClick={togglePlayAudio}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md active:scale-95 transition-all shrink-0 cursor-pointer"
              title={isPlaying ? t.voicePauseAudio : t.voicePlayAudio}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
            </button>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{t.voicePlayAudio}</span>
              </div>
              <span className="text-[11px] font-mono text-indigo-700/80 dark:text-indigo-300/80">
                {formatTime(currentPlayTime)} / {formatTime(totalDuration || 0)}
              </span>
            </div>
          </div>

          {/* Center: Audio Seek Progress Slider */}
          <div className="flex-1 w-full flex items-center px-1">
            <input
              type="range"
              min="0"
              max="100"
              value={playbackProgress || 0}
              onChange={handleSeek}
              className="w-full h-1.5 bg-indigo-200 dark:bg-indigo-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* Right: Actions (Re-record, Download, Delete) */}
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={handleReRecord}
              className="p-1.5 text-xs font-semibold px-2.5 rounded-lg bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-100 hover:text-indigo-600 border border-black/10 dark:border-white/10 transition-colors flex items-center gap-1 cursor-pointer"
              title={t.reRecordAudio}
            >
              <RotateCcw className="w-3 h-3 text-indigo-500" />
              <span className="hidden xs:inline">{t.reRecordAudio}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="p-1.5 text-xs rounded-lg bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-100 hover:text-indigo-600 border border-black/10 dark:border-white/10 transition-colors cursor-pointer"
              title="Download Audio Note"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound(settings.soundEnabled);
                onDeleteAudio();
              }}
              className="p-1.5 text-xs rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
              title={t.voiceDeleteAudio}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Record Button when no audio note exists */}
      {!isRecording && !audioNote && (
        <div className="flex items-center justify-between gap-2 p-2 px-3 bg-indigo-50/40 dark:bg-indigo-950/20 border border-dashed border-indigo-300/60 dark:border-indigo-700/60 rounded-xl text-xs">
          <div className="flex items-center gap-2 text-indigo-900/80 dark:text-indigo-300/80">
            <Mic className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{t.voiceAudioAttachPrompt}</span>
          </div>

          <button
            id="btn-start-voice-memo"
            type="button"
            onClick={startRecording}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{t.voiceRecordStart}</span>
          </button>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="mt-1.5 p-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
