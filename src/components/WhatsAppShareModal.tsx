import React, { useState } from 'react';
import { 
  X, 
  Send, 
  Copy, 
  Check, 
  MessageSquare, 
  Calendar, 
  Sparkles, 
  CheckSquare, 
  Square,
  Share2
} from 'lucide-react';
import { DiaryEntry, DiarySettings } from '../types';
import { translations } from '../utils/translations';
import { formatWhatsAppDiaryEntry, shareToWhatsApp } from '../utils/whatsapp';
import { playClickSound, playSuccessSound } from '../utils/sound';

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: DiaryEntry;
  settings: DiarySettings;
  onShowToast: (msg: string) => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  entry,
  settings,
  onShowToast,
}) => {
  const t = translations[settings.language];
  const [includeHeader, setIncludeHeader] = useState(true);
  const [includeMoodWeather, setIncludeMoodWeather] = useState(true);
  const [includeFooter, setIncludeFooter] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isHindi = settings.language === 'hi';
  const previewText = formatWhatsAppDiaryEntry(entry, settings, {
    includeHeader,
    includeMoodWeather,
    includeFooter,
  });

  const handleShare = () => {
    playClickSound(settings.soundEnabled);
    if (!entry.text && !includeHeader) {
      onShowToast(t.whatsappEmptyWarning);
      return;
    }
    const success = shareToWhatsApp(previewText);
    if (success) {
      onShowToast(isHindi ? '📱 व्हाट्सएप खोला जा रहा है...' : '📱 Opening WhatsApp...');
      setTimeout(onClose, 800);
    }
  };

  const handleCopy = () => {
    playClickSound(settings.soundEnabled);
    navigator.clipboard.writeText(previewText).then(() => {
      setCopied(true);
      playSuccessSound(settings.soundEnabled);
      onShowToast(t.whatsappCopied);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        id="modal-whatsapp-share"
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full shadow-2xl border border-emerald-500/30 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header with WhatsApp theme */}
        <div className="bg-emerald-600 dark:bg-emerald-700 text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg flex items-center gap-2">
                <span>{t.whatsappShareTitle}</span>
                <span className="text-xs bg-emerald-800/60 px-2 py-0.5 rounded-full border border-emerald-400/30">
                  #{entry.pageNum}
                </span>
              </h3>
              <p className="text-xs text-emerald-100/90 font-medium">
                {t.whatsappShareDesc}
              </p>
            </div>
          </div>
          <button
            id="btn-close-whatsapp-modal"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onClose();
            }}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Options Toggles */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setIncludeHeader(!includeHeader)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-medium transition-all ${
                includeHeader 
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700' 
                  : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {includeHeader ? <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> : <Square className="w-3.5 h-3.5" />}
              <span>{isHindi ? '📖 पृष्ठ व तारीख' : '📖 Page & Date'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeMoodWeather(!includeMoodWeather)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-medium transition-all ${
                includeMoodWeather 
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700' 
                  : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {includeMoodWeather ? <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> : <Square className="w-3.5 h-3.5" />}
              <span>{isHindi ? '😊 मूड व मौसम' : '😊 Mood & Weather'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeFooter(!includeFooter)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-medium transition-all ${
                includeFooter 
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700' 
                  : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {includeFooter ? <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> : <Square className="w-3.5 h-3.5" />}
              <span>{isHindi ? '✨ डायरी हस्ताक्षर' : '✨ Diary Signature'}</span>
            </button>
          </div>

          {/* WhatsApp Preview Bubble */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                {isHindi ? 'संदेश का पूर्वावलोकन (Preview)' : 'Message Preview'}
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                WhatsApp Format
              </span>
            </div>

            <div className="bg-[#e5ddd5] dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner">
              <div className="bg-[#dcf8c6] dark:bg-emerald-950/70 border border-[#b2e28a] dark:border-emerald-800/60 text-slate-900 dark:text-emerald-100 p-3.5 rounded-2xl rounded-tr-xs shadow-xs text-xs sm:text-sm font-sans whitespace-pre-wrap leading-relaxed">
                {previewText}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-end gap-2.5">
          {/* Copy Button */}
          <button
            id="btn-whatsapp-copy-text"
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-xs"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
            <span>{copied ? t.whatsappCopied : t.whatsappCopyBtn}</span>
          </button>

          {/* Primary WhatsApp Share Button */}
          <button
            id="btn-whatsapp-send-action"
            type="button"
            onClick={handleShare}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all"
          >
            <Send className="w-4 h-4" />
            <span>{t.whatsappOpenBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
