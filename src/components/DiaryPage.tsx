import React, { useRef } from 'react';
import { 
  Image as ImageIcon, 
  X, 
  Maximize2, 
  Smile, 
  Clock, 
  AlignLeft, 
  Sparkles,
  Upload,
  Plus,
  Calendar as CalendarIcon,
  BookOpen,
  Star,
  Tag,
  Mic,
  MessageSquare,
  Share2
} from 'lucide-react';
import { DiaryEntry, DiarySettings } from '../types';
import { translations } from '../utils/translations';
import { POPULAR_QUICK_EMOJIS } from '../utils/emojis';
import { getTextColorForBg } from '../utils/themes';
import { playClickSound } from '../utils/sound';
import { AudioRecorderNote } from './AudioRecorderNote';

interface DiaryPageProps {
  entry: DiaryEntry;
  settings: DiarySettings;
  isListening?: boolean;
  onToggleVoice?: () => void;
  onOpenWhatsAppModal?: () => void;
  onUpdateEntry: (partial: Partial<DiaryEntry>) => void;
  onOpenEmojiModal: () => void;
  onOpenPhotoViewer: (photoUrl: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export const DiaryPage: React.FC<DiaryPageProps> = ({
  entry,
  settings,
  isListening = false,
  onToggleVoice,
  onOpenWhatsAppModal,
  onUpdateEntry,
  onOpenEmojiModal,
  onOpenPhotoViewer,
  textareaRef,
}) => {
  const t = translations[settings.language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pageBg = entry.color || settings.pageBg || '#ffffff';
  const textColor = entry.textColor || settings.customTextColor || getTextColorForBg(pageBg);
  const isDarkPage = getTextColorForBg(pageBg) === '#f8fafc';

  // Format date with Day of the Week in Hindi / English
  const getFormattedHeaderDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      if (!year || !month || !day) return dateStr;
      const dateObj = new Date(year, month - 1, day);
      
      if (settings.language === 'hi') {
        const daysHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
        const monthsHi = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
        const dayName = daysHi[dateObj.getDay()];
        const monthName = monthsHi[dateObj.getMonth()];
        return `${dayName}, ${day} ${monthName} ${year}`;
      } else {
        return dateObj.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
    } catch {
      return dateStr || '';
    }
  };

  // Font family class
  const activeFont = entry.fontFamily || settings.fontFamily || 'kalam';
  const getFontFamilyClass = () => {
    switch (activeFont) {
      case 'kalam': return 'font-kalam';
      case 'caveat': return 'font-caveat';
      case 'yatra': return 'font-yatra';
      case 'dancing': return 'font-dancing';
      case 'serif': return 'font-serif-diary';
      case 'sans':
      default: return 'font-sans-diary';
    }
  };

  // Font size class
  const activeFontSize = entry.fontSize || settings.fontSize || 'base';
  const getFontSizeClass = () => {
    switch (activeFontSize) {
      case 'sm': return 'text-sm';
      case 'lg': return 'text-lg';
      case 'xl': return 'text-xl leading-relaxed';
      case 'base':
      default: return 'text-base';
    }
  };

  // Bold and Italic classes
  const isBold = entry.isBold ?? settings.isBold ?? false;
  const isItalic = entry.isItalic ?? settings.isItalic ?? false;
  const getFontWeightClass = () => (isBold ? 'font-bold' : 'font-normal');
  const getFontStyleClass = () => (isItalic ? 'italic' : 'not-italic');

  // Line pattern class
  const getLinePatternClass = () => {
    switch (settings.lineStyle) {
      case 'ruled': return isDarkPage ? 'paper-pattern-ruled-dark' : 'paper-pattern-ruled';
      case 'grid': return isDarkPage ? 'paper-pattern-grid-dark' : 'paper-pattern-grid';
      case 'dots': return isDarkPage ? 'paper-pattern-dots-dark' : 'paper-pattern-dots';
      case 'blank':
      default: return '';
    }
  };

  // Calculate live statistics
  const textContent = entry.text || '';
  const words = textContent.trim() ? textContent.trim().split(/\s+/).length : 0;
  const chars = textContent.length;
  const readingTimeMin = Math.max(1, Math.ceil(words / 150));

  // Insert emoji at cursor
  const insertEmojiAtCursor = (emoji: string) => {
    playClickSound(settings.soundEnabled);
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const current = textarea.value;

    const newText = current.substring(0, start) + emoji + current.substring(end);
    onUpdateEntry({ text: newText });

    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
    }, 0);
  };

  // Handle Photo Upload
  const handlePhotoFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const currentPhotos = entry.photos || [];

    Array.from(files).slice(0, 4 - currentPhotos.length).forEach((file) => {
      if (file.size > 3.5 * 1024 * 1024) {
        alert(t.photoSizeLimit);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          const resultStr = e.target.result as string;
          const updated = [...(entry.photos || []), resultStr];
          onUpdateEntry({ photos: updated });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhotoAtIndex = (index: number) => {
    playClickSound(settings.soundEnabled);
    const updated = (entry.photos || []).filter((_, i) => i !== index);
    onUpdateEntry({ photos: updated });
  };

  return (
    <div 
      id="diary-page-container"
      style={{ backgroundColor: pageBg, color: textColor }}
      className={`flex-1 flex flex-col p-4 sm:p-6 md:p-8 transition-colors duration-300 relative min-h-[500px] ${getFontFamilyClass()}`}
    >
      {/* 1. Top Diary Header (तारीख, दिन, पेज नंबर, मूड/मौसम, स्टार) */}
      <div 
        id="page-top-header-bar" 
        style={{ borderColor: textColor }} 
        className="mb-4 pb-3 border-b-2 border-opacity-20 flex flex-wrap items-center justify-between gap-2.5 select-none"
      >
        {/* Left: Formatted Date & Day */}
        <div className="flex items-center gap-2">
          <div 
            style={{ borderColor: textColor, backgroundColor: 'rgba(128,128,128,0.08)' }} 
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl border border-opacity-30 shadow-xs"
          >
            <CalendarIcon className="w-4 h-4 opacity-80" />
            <span className="text-xs sm:text-sm font-bold tracking-wide">
              {getFormattedHeaderDate(entry.entryDate) || t.pageTopHeader}
            </span>
          </div>
        </div>

        {/* Right: Page Number & Badges */}
        <div className="flex items-center gap-2">
          {/* Mood / Weather Display */}
          {(entry.mood || entry.weather) && (
            <div 
              style={{ backgroundColor: 'rgba(128,128,128,0.1)' }}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-semibold"
            >
              {entry.mood && <span>{entry.mood}</span>}
              {entry.weather && <span>{entry.weather}</span>}
            </div>
          )}

          {/* Favorite Star */}
          {entry.isFavorite && (
            <span className="text-amber-500 font-bold text-sm flex items-center gap-1" title={t.favoriteToggle}>
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            </span>
          )}

          {/* Page Number Badge */}
          <div 
            style={{ borderColor: textColor, backgroundColor: 'rgba(128,128,128,0.08)' }} 
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-opacity-30 text-xs sm:text-sm font-extrabold"
          >
            <BookOpen className="w-3.5 h-3.5 opacity-80" />
            <span>{settings.language === 'hi' ? `पृष्ठ #${entry.pageNum || 1}` : `Page #${entry.pageNum || 1}`}</span>
            <span className="opacity-60 text-[11px] font-normal">/ 1000</span>
          </div>
        </div>
      </div>

      {/* 2. Prominent Title Input with Label & Underline (शीर्षक / Title) */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-1 opacity-75">
          <Tag className="w-3.5 h-3.5" />
          <label htmlFor="entry-title-input" className="text-xs font-bold uppercase tracking-wider">
            {t.titleLabel}:
          </label>
        </div>
        <input
          id="entry-title-input"
          type="text"
          value={entry.title || ''}
          onChange={(e) => onUpdateEntry({ title: e.target.value })}
          placeholder={t.titlePlaceholder}
          style={{ 
            color: textColor,
            borderColor: textColor 
          }}
          className="w-full bg-transparent text-xl sm:text-2xl font-bold tracking-tight border-b-2 border-opacity-25 pb-1.5 focus:outline-hidden focus:border-opacity-60 placeholder:opacity-40 transition-colors"
        />
      </div>

      {/* Photo Gallery (if photos attached) */}
      {entry.photos && entry.photos.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          {entry.photos.map((photo, index) => (
            <div 
              key={index}
              className="relative group rounded-xl overflow-hidden shadow-md border-2 border-white/60 dark:border-slate-700 max-h-48 max-w-[200px] bg-black/5"
            >
              <img
                src={photo}
                alt={`Diary Photo ${index + 1}`}
                className="w-full h-36 object-cover cursor-pointer group-hover:scale-105 transition-transform duration-300"
                onClick={() => onOpenPhotoViewer(photo)}
              />
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPhotoViewer(photo)}
                  className="p-1.5 bg-white/80 hover:bg-white text-slate-800 rounded-full shadow-md transition-transform hover:scale-110"
                  title={t.viewPhoto}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removePhotoAtIndex(index)}
                  className="p-1.5 bg-rose-500/90 hover:bg-rose-600 text-white rounded-full shadow-md transition-transform hover:scale-110"
                  title={t.removePhoto}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {entry.photos.length < 4 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-36 w-28 rounded-xl border-2 border-dashed border-black/20 dark:border-white/20 hover:border-indigo-500 dark:hover:border-indigo-400 flex flex-col items-center justify-center gap-1 text-black/50 dark:text-white/50 hover:text-indigo-500 transition-all text-xs font-semibold"
            >
              <Plus className="w-5 h-5" />
              <span>{t.photoUpload}</span>
            </button>
          )}
        </div>
      )}

      {/* Hidden File Input for Photos */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handlePhotoFiles(e.target.files)}
      />

      {/* 3. Audio Voice Note Recording & Playback (वॉइस रिकॉर्डिंग व ऑडियो नोट) */}
      <AudioRecorderNote
        audioNote={entry.audioNote}
        audioDuration={entry.audioDuration}
        settings={settings}
        textColor={textColor}
        onSaveAudio={(audioDataUrl, durationSec) => {
          onUpdateEntry({ audioNote: audioDataUrl, audioDuration: durationSec });
        }}
        onDeleteAudio={() => {
          onUpdateEntry({ audioNote: undefined, audioDuration: undefined });
        }}
      />

      {/* Main Textarea with notebook background pattern */}
      <div className="relative flex-1 flex flex-col">
        <textarea
          id="diary-main-textarea"
          ref={textareaRef}
          value={entry.text || ''}
          onChange={(e) => onUpdateEntry({ text: e.target.value })}
          placeholder={t.textPlaceholder}
          style={{ color: textColor }}
          className={`w-full flex-1 min-h-[320px] bg-transparent border-0 resize-none focus:ring-0 focus:outline-hidden pb-16 placeholder:opacity-40 transition-all ${getFontSizeClass()} ${getLinePatternClass()} ${getFontWeightClass()} ${getFontStyleClass()}`}
        />

        {/* Floating Bottom Toolbar for Emojis & Photos & Voice Dictation */}
        <div className="sticky bottom-2 left-0 right-0 mt-2 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl p-1.5 px-3 flex items-center justify-between gap-2 shadow-lg z-20">
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Voice Dictation (Microphone) Trigger */}
            <button
              id="btn-voice-dictate-page"
              type="button"
              onClick={onToggleVoice}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md ring-2 ring-rose-300 dark:ring-rose-800'
                  : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800'
              }`}
              title={isListening ? t.voiceListening : t.voiceMicTapToStart}
            >
              {isListening ? (
                <Mic className="w-3.5 h-3.5 animate-bounce text-white" />
              ) : (
                <Mic className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              )}
              <span className="hidden xs:inline">
                {isListening ? t.voiceListening.split('...')[0] : t.voiceTyping.split(' ')[0]}
              </span>
            </button>

            {/* Photos Upload Trigger */}
            <button
              id="btn-upload-photo"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 text-xs font-semibold transition-colors shrink-0"
              title={t.photoUpload}
            >
              <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">{t.photoUpload}</span>
            </button>
          </div>

          {/* Quick Emoji Horizontal Scroll */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 max-w-[500px]">
            {POPULAR_QUICK_EMOJIS.map((emoji, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => insertEmojiAtCursor(emoji)}
                className="text-base sm:text-lg hover:scale-125 transition-transform p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 shrink-0"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* More Emojis Button */}
          <button
            id="btn-more-emojis"
            type="button"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenEmojiModal();
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 shadow-sm transition-all active:scale-95"
          >
            <Smile className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{t.allEmojis}</span>
          </button>
        </div>
      </div>

      {/* Footer Word/Character Stats & Quick Share */}
      <div 
        style={{ borderColor: textColor }}
        className="mt-3 pt-2 border-t border-opacity-15 flex flex-wrap items-center justify-between gap-2 text-xs opacity-85"
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <AlignLeft className="w-3.5 h-3.5" />
            {words} {t.wordsCount}
          </span>
          <span>•</span>
          <span>{chars} {t.charactersCount}</span>
          {words > 10 && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1 text-[11px]">
                <Clock className="w-3 h-3" />
                <span>~{readingTimeMin} {t.minRead}</span>
              </span>
            </>
          )}
        </div>

        {/* WhatsApp Share trigger in footer */}
        {onOpenWhatsAppModal && (
          <button
            id="btn-footer-whatsapp-share"
            type="button"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenWhatsAppModal();
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 text-xs font-bold transition-all active:scale-95 shadow-2xs cursor-pointer"
            title={t.shareWhatsApp}
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>WhatsApp</span>
          </button>
        )}
      </div>
    </div>
  );
};
