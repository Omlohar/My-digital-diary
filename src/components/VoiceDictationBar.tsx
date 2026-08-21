import React from 'react';
import { Mic, MicOff, Square, CornerDownLeft, Globe, Volume2 } from 'lucide-react';
import { translations } from '../utils/translations';
import { Language } from '../types';

interface VoiceDictationBarProps {
  isListening: boolean;
  interimTranscript: string;
  voiceLang: 'hi-IN' | 'en-US';
  language: Language;
  onToggleListening: () => void;
  onChangeVoiceLang: (lang: 'hi-IN' | 'en-US') => void;
  onInsertNewline: () => void;
}

export const VoiceDictationBar: React.FC<VoiceDictationBarProps> = ({
  isListening,
  interimTranscript,
  voiceLang,
  language,
  onToggleListening,
  onChangeVoiceLang,
  onInsertNewline,
}) => {
  const t = translations[language];

  if (!isListening) return null;

  return (
    <div 
      id="voice-dictation-dock"
      className="sticky bottom-16 sm:bottom-20 z-30 mx-auto max-w-2xl px-3 my-2 animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <div className="bg-slate-900/95 text-white backdrop-blur-md rounded-2xl p-3 shadow-2xl border border-indigo-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Wave Animation & Status */}
        <div className="flex items-center gap-3 w-full sm:w-auto flex-1 min-w-0">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/40 shrink-0">
            <span className="absolute w-3 h-3 rounded-full bg-rose-500 animate-ping opacity-75" />
            <Mic className="w-5 h-5 relative z-10 animate-pulse text-rose-400" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-pulse" />
                {t.voiceListening}
              </span>
              {/* Sound equalizer bars animation */}
              <div className="flex items-end gap-0.5 h-3">
                <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:0ms] h-2" />
                <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:150ms] h-3.5" />
                <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:300ms] h-2.5" />
                <span className="w-1 bg-rose-400 rounded-full animate-bounce [animation-delay:75ms] h-3" />
              </div>
            </div>

            {/* Live interim preview or guidance */}
            <p className="text-xs text-slate-200 truncate mt-0.5 italic">
              {interimTranscript ? `"${interimTranscript}"` : (language === 'hi' ? 'बोलिए, शब्द यहाँ डायरी में लिखे जाएंगे...' : 'Speak, your words will appear directly on the page...')}
            </p>
          </div>
        </div>

        {/* Right: Controls (Language Selector, New Line, Done/Stop) */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
          {/* Language Switcher */}
          <button
            id="btn-voice-lang-toggle"
            type="button"
            onClick={() => onChangeVoiceLang(voiceLang === 'hi-IN' ? 'en-US' : 'hi-IN')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            title={language === 'hi' ? 'भाषा बदलें (Hindi / English)' : 'Switch Voice Language'}
          >
            <Globe className="w-3.5 h-3.5 text-indigo-400" />
            <span>{voiceLang === 'hi-IN' ? t.voiceLangHindi : t.voiceLangEnglish}</span>
          </button>

          {/* New Line Button */}
          <button
            id="btn-voice-newline"
            type="button"
            onClick={onInsertNewline}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            title={t.voiceNewLine}
          >
            <CornerDownLeft className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden xs:inline">{t.voiceNewLine}</span>
          </button>

          {/* Stop / Done Button */}
          <button
            id="btn-voice-stop"
            type="button"
            onClick={onToggleListening}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-bold shadow-lg transition-all"
            title={t.voiceStop}
          >
            <Square className="w-3 h-3 fill-white" />
            <span>{t.voiceStop}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
