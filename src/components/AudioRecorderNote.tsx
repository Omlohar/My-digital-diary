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
  isDarkPage?: boolean;
  onSaveAudio: (audioDataUrl: string, durationSec: number) => void;
  onDeleteAudio: () => void;
}

export const AudioRecorderNote: React.FC<AudioRecorderNoteProps> = ({
  audioNote,
  audioDuration = 0,
  settings,
  isDarkPage = false,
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
  const recordingStartTimeRef = useRef<number>(0);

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

  // Reset playback element whenever the active page's audioNote changes
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }
    setIsPlaying(false);
    setPlaybackProgress(0);
    setCurrentPlayTime(0);
    setTotalDuration(audioDuration || 0);
  }, [audioNote, audioDuration]);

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

      // Select compact mimeType/bitrate so voice memos fit inside Firestore's 1 MiB limit
      let options: MediaRecorderOptions = { audioBitsPerSecond: 24000 };
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options = { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 24000 };
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options = { mimeType: 'audio/mp4', audioBitsPerSecond: 24000 };
      } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        options = { mimeType: 'audio/ogg;codecs=opus', audioBitsPerSecond: 24000 };
      }

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, options);
      } catch {
        recorder = new MediaRecorder(stream);
      }
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordingStartTimeRef.current) / 1000)
        );

        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            const dataUrl = reader.result as string;
            if (dataUrl.length > 850000) {
              setErrorMsg(settings.language === 'hi'
                ? 'यह वॉइस नोट काफ़ी लंबा है (सिर्फ फ़ोन में सुरक्षित है)। क्लाउड सिंक के लिए छोटा नोट रिकॉर्ड करें।'
                : 'This voice note is large (saved locally on device). Record a shorter memo for Firebase cloud sync.');
            }
            onSaveAudio(dataUrl, durationSec);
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

      recordingStartTimeRef.current = Date.now();
      recorder.start(250); // collect in 250ms chunks
      setIsRecording(true);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds(Math.floor((Date.now() - recordingStartTimeRef.current) / 1000));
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
        <div
          className={`flex items-center justify-between p-3.5 rounded-2xl border-2 shadow-sm animate-pulse ${
            isDarkPage
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-100'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-6 h-6 rounded-full bg-rose-500/30 animate-ping" />
              <div className="w-3.5 h-3.5 rounded-full bg-rose-600 shadow-md" />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-bold ${isDarkPage ? 'text-rose-300' : 'text-rose-700'}`}>
                {t.voiceRecordingLive}
              </span>
              <span className={`text-lg font-extrabold font-mono ${isDarkPage ? 'text-rose-200' : 'text-rose-800'}`}>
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
        <div
          className={`p-3 rounded-2xl border shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 ${
            isDarkPage
              ? 'bg-indigo-950/60 border-indigo-700/80 text-indigo-100'
              : 'bg-indigo-50 border-indigo-200 text-indigo-950'
          }`}
        >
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
              <div className={`flex items-center gap-1.5 text-xs font-bold ${isDarkPage ? 'text-indigo-200' : 'text-indigo-900'}`}>
                <Volume2 className={`w-3.5 h-3.5 ${isDarkPage ? 'text-indigo-300' : 'text-indigo-600'}`} />
                <span>{t.voicePlayAudio}</span>
              </div>
              <span className={`text-[11px] font-mono ${isDarkPage ? 'text-indigo-300' : 'text-indigo-700'}`}>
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
              className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-indigo-600 ${
                isDarkPage ? 'bg-indigo-800' : 'bg-indigo-200'
              }`}
            />
          </div>

          {/* Right: Actions (Re-record, Download, Delete) */}
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={handleReRecord}
              className={`p-1.5 text-xs font-semibold px-2.5 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer ${
                isDarkPage
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700 border-slate-600'
                  : 'bg-white text-slate-700 hover:bg-indigo-100 hover:text-indigo-700 border-indigo-200'
              }`}
              title={t.reRecordAudio}
            >
              <RotateCcw className="w-3 h-3 text-indigo-500" />
              <span className="hidden xs:inline">{t.reRecordAudio}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className={`p-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                isDarkPage
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700 border-slate-600'
                  : 'bg-white text-slate-700 hover:bg-indigo-100 hover:text-indigo-700 border-indigo-200'
              }`}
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
              className={`p-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                isDarkPage
                  ? 'bg-rose-950/70 text-rose-300 hover:bg-rose-900 border-rose-700'
                  : 'bg-rose-50 text-rose-600 hover:bg-rose-100 border-rose-200'
              }`}
              title={t.voiceDeleteAudio}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Record Button when no audio note exists */}
      {!isRecording && !audioNote && (
        <div
          className={`flex items-center justify-between gap-2.5 p-2.5 px-3.5 rounded-xl border border-dashed text-xs ${
            isDarkPage
              ? 'bg-indigo-950/50 border-indigo-500/50 text-indigo-100'
              : 'bg-indigo-50 border-indigo-300 text-indigo-950'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Mic className={`w-4 h-4 shrink-0 ${isDarkPage ? 'text-indigo-300' : 'text-indigo-600'}`} />
            <span className="font-medium truncate">{t.voiceAudioAttachPrompt}</span>
          </div>

          <button
            id="btn-start-voice-memo"
            type="button"
            onClick={startRecording}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{t.voiceRecordStart}</span>
          </button>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div
          className={`mt-1.5 p-2.5 border rounded-xl text-xs flex items-center gap-2 ${
            isDarkPage
              ? 'bg-rose-950/70 border-rose-700 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
