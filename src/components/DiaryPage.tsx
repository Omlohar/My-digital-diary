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

  const pageBg = entry.color || settings.pageBg || '#fdfbf7';
  const textColor = entry.textColor || settings.customTextColor || getTextColorForBg(pageBg);
  const isDarkPage = getTextColorForBg(pageBg) === '#f8fafc';
  const subtleBorder = isDarkPage ? 'rgba(248, 250, 252, 0.18)' : 'rgba(15, 23, 42, 0.14)';
  const subtleChipBg = isDarkPage ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.045)';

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

  // Compress image to a compact JPEG data URL so entries stay under Firestore's 1 MiB limit
  const compressImageFile = (file: File, maxDim = 960, quality = 0.68): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = (e) => {
        const rawUrl = e.target?.result as string;
        if (!rawUrl) {
          reject(new Error('Empty image data'));
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(rawUrl);
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          let compressed = canvas.toDataURL('image/jpeg', quality);
          // Second pass if still heavy (> ~210 KB base64 per photo so 4 photos fit in 1 MiB)
          if (compressed.length > 210000) {
            const scale = 0.72;
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            compressed = canvas.toDataURL('image/jpeg', 0.58);
          }
          resolve(compressed);
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle Photo Upload (atomic batch append so multiple photos never overwrite each other)
  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const currentPhotos = entry.photos || [];
    const availableSlots = Math.max(0, 4 - currentPhotos.length);
    if (availableSlots === 0) return;

    const selected = Array.from(files).slice(0, availableSlots);
    const validFiles: File[] = [];
    for (const file of selected) {
      if (file.size > 10 * 1024 * 1024) {
        alert(t.photoSizeLimit);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    try {
      const encoded = await Promise.all(validFiles.map((f) => compressImageFile(f)));
      const updated = [...currentPhotos, ...encoded].slice(0, 4);
      onUpdateEntry({ photos: updated });
    } catch (err) {
      console.warn('Photo processing failed:', err);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
        style={{ borderColor: subtleBorder }} 
        className="mb-4 pb-3 border-b flex flex-wrap items-center justify-between gap-2.5 select-none"
      >
        {/* Left: Formatted Date & Day */}
        <div className="flex items-center gap-2">
          <div 
            style={{ borderColor: subtleBorder, backgroundColor: subtleChipBg }} 
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl border shadow-2xs"
          >
            <CalendarIcon className="w-4 h-4 opacity-75" />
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
              style={{ backgroundColor: subtleChipBg }}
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
            style={{ borderColor: subtleBorder, backgroundColor: subtleChipBg }} 
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs sm:text-sm font-extrabold"
          >
            <BookOpen className="w-3.5 h-3.5 opacity-75" />
            <span>{settings.language === 'hi' ? `पृष्ठ #${entry.pageNum || 1}` : `Page #${entry.pageNum || 1}`}</span>
            <span className="opacity-55 text-[11px] font-normal">/ 1000</span>
          </div>
        </div>
      </div>

      {/* 2. Prominent Title Input with soft underline */}
      <div className="mb-4">
        <div className="flex items-center gap-1.5 mb-1 opacity-60">
          <Tag className="w-3 h-3" />
          <label htmlFor="entry-title-input" className="text-[11px] font-bold uppercase tracking-wider">
            {settings.language === 'hi' ? 'शीर्षक' : 'Title'}
          </label>
        </div>
        <input
          id="entry-title-input"
          type="text"
          maxLength={200}
          value={entry.title || ''}
          onChange={(e) => onUpdateEntry({ title: e.target.value })}
          placeholder={t.titlePlaceholder}
          style={{ 
            color: textColor,
            borderColor: subtleBorder 
          }}
          className="w-full bg-transparent text-lg sm:text-2xl font-bold tracking-tight border-b pb-1.5 focus:outline-hidden placeholder:opacity-40 transition-colors"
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
              className={`h-36 w-28 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-all text-xs font-semibold ${
                isDarkPage
                  ? 'border-white/25 text-white/60 hover:border-indigo-400 hover:text-indigo-300'
                  : 'border-slate-300 text-slate-500 hover:border-indigo-500 hover:text-indigo-600'
              }`}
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
        isDarkPage={isDarkPage}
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
          maxLength={50000}
          value={entry.text || ''}
          onChange={(e) => onUpdateEntry({ text: e.target.value })}
          placeholder={t.textPlaceholder}
          style={{ color: textColor }}
          className={`w-full flex-1 min-h-[320px] bg-transparent border-0 resize-none focus:ring-0 focus:outline-hidden pb-16 placeholder:opacity-45 transition-all ${getFontSizeClass()} ${getLinePatternClass()} ${getFontWeightClass()} ${getFontStyleClass()}`}
        />

        {/* Floating Bottom Toolbar for Emojis & Photos & Voice Dictation */}
        <div
          className={`sticky bottom-2 left-0 right-0 mt-2 backdrop-blur-md border rounded-2xl p-1.5 px-3 flex items-center justify-between gap-2 shadow-lg z-20 ${
            isDarkPage
              ? 'bg-slate-900/90 border-white/15'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Voice Dictation (Microphone) Trigger */}
            <button
              id="btn-voice-dictate-page"
              type="button"
              onClick={onToggleVoice}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 whitespace-nowrap ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md ring-2 ring-rose-300'
                  : isDarkPage
                  ? 'bg-indigo-950/80 text-indigo-200 hover:bg-indigo-900 border border-indigo-700'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
              }`}
              title={isListening ? t.voiceListening : t.voiceMicTapToStart}
            >
              {isListening ? (
                <Mic className="w-3.5 h-3.5 animate-bounce text-white" />
              ) : (
                <Mic className={`w-3.5 h-3.5 ${isDarkPage ? 'text-indigo-300' : 'text-indigo-600'}`} />
              )}
              <span className="hidden xs:inline">
                {isListening ? t.voiceListeningShort : t.voiceBtnShort}
              </span>
            </button>

            {/* Photos Upload Trigger */}
            <button
              id="btn-upload-photo"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition-colors shrink-0 whitespace-nowrap ${
                isDarkPage
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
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
                className={`text-base sm:text-lg hover:scale-125 transition-transform p-1 rounded-lg active:scale-95 shrink-0 ${
                  isDarkPage ? 'hover:bg-white/10' : 'hover:bg-slate-100'
                }`}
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
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 shadow-sm transition-all active:scale-95 whitespace-nowrap"
          >
            <Smile className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{t.allEmojis}</span>
          </button>
        </div>
      </div>

      {/* Footer Word/Character Stats & Quick Share */}
      <div 
        style={{ borderColor: subtleBorder }}
        className="mt-3 pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs opacity-85"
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
            className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold transition-all active:scale-95 shadow-2xs cursor-pointer ${
              isDarkPage
                ? 'bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900 border-emerald-700'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-300'
            }`}
            title={t.shareWhatsApp}
          >
            <MessageSquare className={`w-3.5 h-3.5 ${isDarkPage ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span>WhatsApp</span>
          </button>
        )}
      </div>
    </div>
  );
};
