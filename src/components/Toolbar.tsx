import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  Calendar as CalendarIcon, 
  Star, 
  Mic, 
  MicOff, 
  Trash2, 
  Bold, 
  Italic, 
  List, 
  Smile, 
  CloudSun,
  Hash,
  Sparkles,
  Paintbrush,
  AlignJustify,
  FileSpreadsheet,
  Square,
  EyeOff,
  Check,
  Palette,
  Type,
  RotateCcw,
  CaseSensitive,
  MessageSquare,
  Share2
} from 'lucide-react';
import { DiaryEntry, DiarySettings, LineStyle, FontFamily, FontSize } from '../types';
import { translations } from '../utils/translations';
import { MOOD_PRESETS, WEATHER_PRESETS } from '../utils/emojis';
import { PAPER_COLORS, INK_COLORS, getTextColorForBg } from '../utils/themes';
import { playClickSound, playPageTurnSound } from '../utils/sound';

interface ToolbarProps {
  currentPage: number;
  entry: DiaryEntry;
  settings: DiarySettings;
  isListening?: boolean;
  onToggleVoice?: () => void;
  onOpenWhatsAppModal?: () => void;
  onPageChange: (newPage: number) => void;
  onOpenPageJumpModal: () => void;
  onUpdateEntry: (partial: Partial<DiaryEntry>) => void;
  onUpdateSettings: (partial: Partial<DiarySettings>) => void;
  onClearPage: () => void;
  onInsertMarkdown: (prefix: string, suffix?: string) => void;
  onToggleBulletList?: () => void;
}

const FONT_OPTIONS: { id: FontFamily; labelHi: string; labelEn: string; sample: string; cssClass: string }[] = [
  { id: 'kalam', labelHi: 'कलम / हिंदी हस्तलेख', labelEn: 'Kalam (Devanagari Pen)', sample: 'मेरी डायरी ✍️ My Diary', cssClass: 'font-kalam' },
  { id: 'caveat', labelHi: 'कैविएट फ्लोइंग स्क्रिप्ट', labelEn: 'Caveat (Flowing Script)', sample: 'My Beautiful Memories ✨', cssClass: 'font-caveat' },
  { id: 'yatra', labelHi: 'यात्रा विंटेज देवनागरी', labelEn: 'Yatra One (Vintage Indian)', sample: 'सुंदर विचार और यादें 📜', cssClass: 'font-yatra' },
  { id: 'dancing', labelHi: 'डांसिंग कैलीग्राफी', labelEn: 'Dancing Script (Calligraphy)', sample: 'Sweet & Elegant Notes 💫', cssClass: 'font-dancing' },
  { id: 'serif', labelHi: 'क्लासिक रॉयल सेरिफ़', labelEn: 'Playfair Display (Serif)', sample: 'Classic Timeless Journal 📖', cssClass: 'font-serif-diary' },
  { id: 'sans', labelHi: 'मॉडर्न क्लीन सैंस', labelEn: 'Outfit (Modern Clean Sans)', sample: 'Clean & Easy Reading 🌟', cssClass: 'font-sans-diary' },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  currentPage,
  entry,
  settings,
  isListening = false,
  onToggleVoice,
  onOpenWhatsAppModal,
  onPageChange,
  onOpenPageJumpModal,
  onUpdateEntry,
  onUpdateSettings,
  onClearPage,
  onInsertMarkdown,
  onToggleBulletList,
}) => {
  const t = translations[settings.language];
  const [showMoodDropdown, setShowMoodDropdown] = useState(false);
  const [showWeatherDropdown, setShowWeatherDropdown] = useState(false);
  const [showColorDropdown, setShowColorDropdown] = useState(false);
  const [showLinesDropdown, setShowLinesDropdown] = useState(false);
  const [showTextColorDropdown, setShowTextColorDropdown] = useState(false);
  const [showFontDropdown, setShowFontDropdown] = useState(false);

  const currentPageBg = entry.color || settings.pageBg || '#fdfbf7';
  const currentTextColor = entry.textColor || settings.customTextColor || getTextColorForBg(currentPageBg);
  const isAutoTextColor = !entry.textColor && (!settings.customTextColor || settings.textColorAuto);
  const currentFont = entry.fontFamily || settings.fontFamily || 'kalam';
  const currentFontSize = entry.fontSize || settings.fontSize || 'base';

  const isBold = entry.isBold ?? settings.isBold ?? false;
  const isItalic = entry.isItalic ?? settings.isItalic ?? false;

  const handleToggleBold = () => {
    playClickSound(settings.soundEnabled);
    const nextBold = !isBold;
    onUpdateEntry({ isBold: nextBold });
    onUpdateSettings({ isBold: nextBold });
  };

  const handleToggleItalic = () => {
    playClickSound(settings.soundEnabled);
    const nextItalic = !isItalic;
    onUpdateEntry({ isItalic: nextItalic });
    onUpdateSettings({ isItalic: nextItalic });
  };

  const getFontShortName = (fid: FontFamily) => {
    switch (fid) {
      case 'kalam': return 'कलम (Kalam)';
      case 'caveat': return 'कैविएट (Caveat)';
      case 'yatra': return 'यात्रा (Yatra)';
      case 'dancing': return 'डांसिंग (Dancing)';
      case 'serif': return 'सेरिफ़ (Serif)';
      case 'sans':
      default: return 'सैंस (Sans)';
    }
  };

  const setTodayDate = () => {
    playClickSound(settings.soundEnabled);
    const today = new Date().toISOString().split('T')[0];
    onUpdateEntry({ entryDate: today });
  };

  // 1-Click Toggle for Lines: between 'ruled' and 'blank'
  const toggleLinesQuick = () => {
    playClickSound(settings.soundEnabled);
    const nextStyle: LineStyle = settings.lineStyle === 'blank' ? 'ruled' : 'blank';
    onUpdateSettings({ lineStyle: nextStyle });
  };

  const handleSelectColor = (colorHex: string) => {
    playClickSound(settings.soundEnabled);
    // Update both current entry color and default setting pageBg
    onUpdateEntry({ color: colorHex });
    onUpdateSettings({ pageBg: colorHex });
  };

  const handleSelectTextColor = (colorHex: string) => {
    playClickSound(settings.soundEnabled);
    onUpdateEntry({ textColor: colorHex });
    onUpdateSettings({ customTextColor: colorHex, textColorAuto: false });
  };

  const handleResetAutoTextColor = () => {
    playClickSound(settings.soundEnabled);
    onUpdateEntry({ textColor: undefined });
    onUpdateSettings({ customTextColor: undefined, textColorAuto: true });
    setShowTextColorDropdown(false);
  };

  const handleSelectFont = (fontId: FontFamily) => {
    playClickSound(settings.soundEnabled);
    onUpdateEntry({ fontFamily: fontId });
    onUpdateSettings({ fontFamily: fontId });
  };

  const handleSelectFontSize = (size: FontSize) => {
    playClickSound(settings.soundEnabled);
    onUpdateEntry({ fontSize: size });
    onUpdateSettings({ fontSize: size });
  };

  const closeAllDropdowns = () => {
    setShowColorDropdown(false);
    setShowTextColorDropdown(false);
    setShowLinesDropdown(false);
    setShowFontDropdown(false);
    setShowMoodDropdown(false);
    setShowWeatherDropdown(false);
  };

  const isAnyDropdownOpen = showColorDropdown || showTextColorDropdown || showLinesDropdown || showFontDropdown || showMoodDropdown || showWeatherDropdown;

  return (
    <div id="diary-toolbar" className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/80 px-2 sm:px-4 py-2 flex flex-col gap-2 relative">
      {/* Backdrop overlay for mobile to click outside and close smoothly */}
      {isAnyDropdownOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-[1px]" 
          onClick={closeAllDropdowns} 
        />
      )}

      {/* Top Row: Page Navigation & Date */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Navigation buttons */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700 shrink-0">
          <button
            id="nav-first-page"
            disabled={currentPage <= 1}
            onClick={() => {
              playPageTurnSound(settings.soundEnabled);
              onPageChange(1);
            }}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title={t.firstPage}
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          <button
            id="nav-prev-page"
            disabled={currentPage <= 1}
            onClick={() => {
              playPageTurnSound(settings.soundEnabled);
              onPageChange(currentPage - 1);
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            title={t.prevBtn}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t.prevBtn.split(' ')[0]}</span>
          </button>

          {/* Current Page Badge / Jump button */}
          <button
            id="nav-jump-page-badge"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenPageJumpModal();
            }}
            className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1 transition-all whitespace-nowrap"
            title={t.jumpToPage}
          >
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm">#{currentPage}</span>
            <span className="text-slate-400 dark:text-slate-500 text-[11px] font-normal">/ 1000</span>
          </button>

          <button
            id="nav-next-page"
            disabled={currentPage >= 1000}
            onClick={() => {
              playPageTurnSound(settings.soundEnabled);
              onPageChange(currentPage + 1);
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            title={t.nextBtn}
          >
            <span className="hidden sm:inline">{t.nextBtn.split(' ')[0]}</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            id="nav-last-page"
            disabled={currentPage >= 1000}
            onClick={() => {
              playPageTurnSound(settings.soundEnabled);
              onPageChange(1000);
            }}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title={t.lastPage}
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>

        {/* Date Selector & Favorite Star */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
            <CalendarIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <input
              id="entry-date-input"
              type="date"
              value={entry.entryDate || ''}
              onChange={(e) => onUpdateEntry({ entryDate: e.target.value })}
              className="bg-transparent text-xs text-slate-700 dark:text-slate-200 font-semibold focus:outline-hidden cursor-pointer"
            />
            <button
              id="btn-set-today"
              onClick={setTodayDate}
              className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-indigo-600 dark:text-indigo-400 font-bold transition-colors whitespace-nowrap"
            >
              {t.todayBtn}
            </button>
          </div>

          {/* Bookmark / Favorite */}
          <button
            id="btn-toggle-favorite"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onUpdateEntry({ isFavorite: !entry.isFavorite });
            }}
            className={`p-1.5 rounded-xl border transition-all ${
              entry.isFavorite
                ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500 shadow-xs'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
            }`}
            title={t.favoriteToggle}
          >
            <Star className={`w-4 h-4 ${entry.isFavorite ? 'fill-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Bottom Row: Page Coloring, Text Ink Color, Line Toggling, Text Formatting, Mood, Weather */}
      <div className="flex flex-wrap items-center justify-between gap-1 sm:gap-1.5 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
        {/* Left Side: Page Color & Text Ink Color & Lines Buttons + Text Formatting */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {/* 1. Page Color Option (पेज कलरिंग) */}
          <div className="relative">
            <button
              id="btn-page-color"
              type="button"
              onClick={() => {
                setShowColorDropdown(!showColorDropdown);
                setShowTextColorDropdown(false);
                setShowLinesDropdown(false);
                setShowFontDropdown(false);
                setShowMoodDropdown(false);
                setShowWeatherDropdown(false);
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 shadow-xs active:scale-95 transition-all whitespace-nowrap"
              title={t.pageColorBtn}
            >
              <div 
                style={{ backgroundColor: currentPageBg }}
                className="w-3.5 h-3.5 rounded-full border border-slate-400/50 shadow-inner shrink-0"
              />
              <Paintbrush className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t.pageColorBtn}</span>
            </button>

            {/* Page Color Dropdown Picker */}
            {showColorDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-36 max-sm:mx-auto max-sm:max-w-xs sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-2xl sm:w-64 animate-in fade-in zoom-in-95">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2 flex items-center justify-between">
                  <span>{t.pageColorBtn}:</span>
                  <span className="font-mono text-[11px] text-slate-400">{currentPageBg}</span>
                </div>

                {/* Preset Paper Swatches */}
                <div className="grid grid-cols-5 gap-2 mb-3">
                  {PAPER_COLORS.map((pc) => (
                    <button
                      key={pc.hex}
                      type="button"
                      onClick={() => {
                        handleSelectColor(pc.hex);
                        setShowColorDropdown(false);
                      }}
                      style={{ backgroundColor: pc.hex }}
                      className={`w-9 h-9 rounded-xl border-2 transition-all relative flex items-center justify-center shadow-xs ${
                        currentPageBg.toLowerCase() === pc.hex.toLowerCase()
                          ? 'border-indigo-600 ring-2 ring-indigo-300 scale-105'
                          : 'border-slate-200 dark:border-slate-700 hover:scale-105'
                      }`}
                      title={settings.language === 'hi' ? pc.nameHi : pc.nameEn}
                    >
                      {currentPageBg.toLowerCase() === pc.hex.toLowerCase() && (
                        <Check className={`w-4 h-4 ${pc.isDark ? 'text-white' : 'text-slate-800'}`} />
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom Color Input */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-500">{t.customColor}:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentPageBg}
                      onChange={(e) => handleSelectColor(e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Text / Ink Color Option (लिखावट का रंग / शब्द का रंग) */}
          <div className="relative">
            <button
              id="btn-text-ink-color"
              type="button"
              onClick={() => {
                setShowTextColorDropdown(!showTextColorDropdown);
                setShowColorDropdown(false);
                setShowLinesDropdown(false);
                setShowFontDropdown(false);
                setShowMoodDropdown(false);
                setShowWeatherDropdown(false);
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 shadow-xs active:scale-95 transition-all whitespace-nowrap"
              title={t.textColorBtn}
            >
              <div 
                style={{ backgroundColor: currentTextColor }}
                className="w-3.5 h-3.5 rounded-full border border-slate-400/50 shadow-inner shrink-0"
              />
              <Type className="w-3.5 h-3.5 text-purple-600" />
              <span>{t.textColorBtn}</span>
            </button>

            {/* Text Ink Color Dropdown */}
            {showTextColorDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-36 max-sm:mx-auto max-sm:max-w-xs sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-2xl sm:w-64 animate-in fade-in zoom-in-95">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2 flex items-center justify-between">
                  <span>{t.textColorBtn}:</span>
                  <span className="font-mono text-[11px] text-slate-400">{currentTextColor}</span>
                </div>

                {/* Auto Contrast button */}
                <button
                  type="button"
                  onClick={handleResetAutoTextColor}
                  className={`w-full mb-2.5 py-1.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-between border transition-all ${
                    isAutoTextColor
                      ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 text-purple-700 dark:text-purple-300 font-bold shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.autoTextColor}</span>
                  </div>
                  {isAutoTextColor && <Check className="w-3.5 h-3.5 text-purple-600" />}
                </button>

                {/* Preset Ink Swatches */}
                <div className="grid grid-cols-6 gap-1.5 mb-3">
                  {INK_COLORS.map((ic) => (
                    <button
                      key={ic.hex}
                      type="button"
                      onClick={() => {
                        handleSelectTextColor(ic.hex);
                        setShowTextColorDropdown(false);
                      }}
                      style={{ backgroundColor: ic.hex }}
                      className={`w-8 h-8 rounded-xl border-2 transition-all relative flex items-center justify-center shadow-xs ${
                        !isAutoTextColor && currentTextColor.toLowerCase() === ic.hex.toLowerCase()
                          ? 'border-indigo-600 ring-2 ring-indigo-300 scale-105'
                          : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                      }`}
                      title={settings.language === 'hi' ? ic.nameHi : ic.nameEn}
                    >
                      {!isAutoTextColor && currentTextColor.toLowerCase() === ic.hex.toLowerCase() && (
                        <Check className={`w-3.5 h-3.5 ${ic.hex === '#ffffff' || ic.hex === '#e2e8f0' ? 'text-slate-800' : 'text-white'}`} />
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom Text Color Input */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-500">{t.customColor}:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTextColor}
                      onChange={(e) => handleSelectTextColor(e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. Page Lines Option / Remove Lines (लाइन हटाएं / लगाएं) */}
          <div className="relative">
            <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 shadow-xs">
              {/* Direct 1-Click Line Toggle */}
              <button
                id="btn-quick-toggle-lines"
                type="button"
                onClick={toggleLinesQuick}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold transition-all whitespace-nowrap ${
                  settings.lineStyle === 'blank'
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                }`}
                title={settings.lineStyle === 'blank' ? t.addLines : t.removeLines}
              >
                {settings.lineStyle === 'blank' ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>{t.linesBlank}</span>
                  </>
                ) : (
                  <>
                    <AlignJustify className="w-3.5 h-3.5" />
                    <span>{t.linesRuled}</span>
                  </>
                )}
              </button>

              {/* Dropdown for All Pattern Styles (Ruled, Grid, Dots, Blank) */}
              <button
                id="btn-open-line-styles"
                type="button"
                onClick={() => {
                  setShowLinesDropdown(!showLinesDropdown);
                  setShowColorDropdown(false);
                  setShowTextColorDropdown(false);
                  setShowFontDropdown(false);
                  setShowMoodDropdown(false);
                  setShowWeatherDropdown(false);
                }}
                className="px-1.5 py-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs border-l border-slate-200 dark:border-slate-700 ml-0.5"
                title={t.toggleLines}
              >
                ▾
              </button>
            </div>

            {/* Line Styles Dropdown Menu */}
            {showLinesDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-36 max-sm:mx-auto max-sm:max-w-xs sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-2.5 shadow-2xl sm:w-52 animate-in fade-in zoom-in-95 flex flex-col gap-1">
                <div className="text-[11px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                  {t.selectPattern}
                </div>
                {[
                  { id: 'blank', label: t.patternBlank, icon: <Square className="w-4 h-4 text-amber-500" /> },
                  { id: 'ruled', label: t.patternRuled, icon: <AlignJustify className="w-4 h-4 text-indigo-500" /> },
                  { id: 'grid', label: t.patternGrid, icon: <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> },
                  { id: 'dots', label: t.patternDots, icon: <span className="font-bold text-sm">⠿</span> },
                ].map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => {
                      playClickSound(settings.soundEnabled);
                      onUpdateSettings({ lineStyle: pat.id as LineStyle });
                      setShowLinesDropdown(false);
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      settings.lineStyle === pat.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {pat.icon}
                      <span>{pat.label}</span>
                    </div>
                    {settings.lineStyle === pat.id && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4. Font Style & Typography Option (फॉन्ट व लिखावट स्टाइल) */}
          <div className="relative">
            <button
              id="btn-font-style"
              type="button"
              onClick={() => {
                setShowFontDropdown(!showFontDropdown);
                setShowColorDropdown(false);
                setShowTextColorDropdown(false);
                setShowLinesDropdown(false);
                setShowMoodDropdown(false);
                setShowWeatherDropdown(false);
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 shadow-xs active:scale-95 transition-all whitespace-nowrap"
              title={t.fontStyleBtn}
            >
              <CaseSensitive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden lg:inline">{t.fontStyleBtn}</span>
              <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 rounded-md font-semibold border border-emerald-200/60 dark:border-emerald-800/60">
                {getFontShortName(currentFont)}
              </span>
            </button>

            {/* Font Style Dropdown */}
            {showFontDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-28 max-sm:mx-auto max-sm:max-w-sm sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-2xl sm:w-80 animate-in fade-in zoom-in-95 flex flex-col gap-3">
                {/* Font Family List */}
                <div>
                  <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>{t.selectFont}</span>
                    <span className="text-[10px] font-normal text-slate-500">6 हस्तलेख शैलियाँ</span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-0.5 custom-scrollbar">
                    {FONT_OPTIONS.map((f) => {
                      const isSelected = currentFont === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            handleSelectFont(f.id);
                          }}
                          className={`flex flex-col items-start p-2 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold shadow-xs'
                              : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full text-xs">
                            <span className="font-semibold">{settings.language === 'hi' ? f.labelHi : f.labelEn}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                          </div>
                          <span className={`text-sm mt-0.5 opacity-90 ${f.cssClass}`}>
                            {f.sample}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size Row */}
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                    {t.fontSizeLabel}
                  </div>
                  <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                    {(['sm', 'base', 'lg', 'xl'] as FontSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleSelectFontSize(sz)}
                        className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all ${
                          currentFontSize === sz
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
                        }`}
                      >
                        {sz === 'sm' ? `S (${t.sizeSm})` : sz === 'base' ? `M (${t.sizeBase})` : sz === 'lg' ? `L (${t.sizeLg})` : `XL (${t.sizeXl})`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block" />

          {/* Text Styling: Bold (गहरा), Italic (तिरछा), Bullet List (बिंदु सूची) */}
          <div className="flex items-center gap-1">
            <button
              id="format-bold"
              type="button"
              onClick={handleToggleBold}
              className={`p-1.5 rounded-lg border text-xs font-black transition-all flex items-center justify-center ${
                isBold
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-800 scale-105'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
              }`}
              title={settings.language === 'hi' ? 'बोल्ड / गहरा लिखावट (Bold: चालू/बंद)' : 'Bold text formatting'}
            >
              <Bold className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>

            <button
              id="format-italic"
              type="button"
              onClick={handleToggleItalic}
              className={`p-1.5 rounded-lg border text-xs font-bold transition-all flex items-center justify-center ${
                isItalic
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-800 scale-105'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
              }`}
              title={settings.language === 'hi' ? 'इटैलिक / तिरछा लिखावट (Italic: चालू/बंद)' : 'Italic text formatting'}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            <button
              id="format-bullet"
              type="button"
              onClick={onToggleBulletList ? onToggleBulletList : () => onInsertMarkdown('\n• ')}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all flex items-center justify-center active:scale-95 shadow-2xs"
              title={settings.language === 'hi' ? 'बिंदु सूची (Bullet List • )' : 'Bullet List'}
            >
              <List className="w-3.5 h-3.5" />
            </button>

            {/* Voice Typing */}
            <button
              id="btn-voice-typing"
              type="button"
              onClick={onToggleVoice}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] sm:text-xs font-bold border transition-all whitespace-nowrap active:scale-95 ${
                isListening
                  ? 'bg-rose-500 text-white border-rose-600 animate-pulse shadow-md ring-2 ring-rose-300 dark:ring-rose-800'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 border-slate-200 dark:border-slate-700'
              }`}
              title={isListening ? t.voiceListening : t.voiceTyping}
            >
              {isListening ? (
                <Mic className="w-3.5 h-3.5 animate-bounce text-white" />
              ) : (
                <Mic className="w-3.5 h-3.5 text-indigo-500" />
              )}
              <span className="hidden sm:inline">
                {isListening ? t.voiceListeningShort : t.voiceBtnShort}
              </span>
            </button>
          </div>
        </div>

        {/* Right Side: Mood, Weather, Clear Page */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Mood Dropdown */}
          <div className="relative">
            <button
              id="btn-select-mood"
              onClick={() => {
                setShowMoodDropdown(!showMoodDropdown);
                setShowWeatherDropdown(false);
                setShowColorDropdown(false);
                setShowTextColorDropdown(false);
                setShowFontDropdown(false);
                setShowLinesDropdown(false);
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 shadow-xs whitespace-nowrap"
            >
              <span>{entry.mood ? entry.mood : '😊'}</span>
              <span className="hidden sm:inline">{entry.mood ? '' : t.moodLabel}</span>
            </button>

            {showMoodDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-36 max-sm:mx-auto max-sm:max-w-xs sm:absolute sm:right-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-2.5 shadow-2xl grid grid-cols-4 gap-1.5 sm:w-48 animate-in fade-in zoom-in-95">
                {MOOD_PRESETS.map((m) => (
                  <button
                    key={m.emoji}
                    type="button"
                    onClick={() => {
                      playClickSound(settings.soundEnabled);
                      onUpdateEntry({ mood: entry.mood === m.emoji ? undefined : m.emoji });
                      setShowMoodDropdown(false);
                    }}
                    className={`p-1.5 text-lg rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-transform hover:scale-110 flex items-center justify-center ${
                      entry.mood === m.emoji ? 'bg-indigo-100 dark:bg-indigo-950 border border-indigo-300' : ''
                    }`}
                    title={settings.language === 'hi' ? m.labelHi : m.labelEn}
                  >
                    {m.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Weather Dropdown */}
          <div className="relative">
            <button
              id="btn-select-weather"
              onClick={() => {
                setShowWeatherDropdown(!showWeatherDropdown);
                setShowMoodDropdown(false);
                setShowColorDropdown(false);
                setShowTextColorDropdown(false);
                setShowFontDropdown(false);
                setShowLinesDropdown(false);
              }}
              className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 shadow-xs whitespace-nowrap"
            >
              <span>{entry.weather ? entry.weather : '☀️'}</span>
              <span className="hidden sm:inline">{entry.weather ? '' : t.weatherLabel}</span>
            </button>

            {showWeatherDropdown && (
              <div className="max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-36 max-sm:mx-auto max-sm:max-w-xs sm:absolute sm:right-0 sm:top-full sm:mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-2.5 shadow-2xl grid grid-cols-4 gap-1.5 sm:w-48 animate-in fade-in zoom-in-95">
                {WEATHER_PRESETS.map((w) => (
                  <button
                    key={w.emoji}
                    type="button"
                    onClick={() => {
                      playClickSound(settings.soundEnabled);
                      onUpdateEntry({ weather: entry.weather === w.emoji ? undefined : w.emoji });
                      setShowWeatherDropdown(false);
                    }}
                    className={`p-1.5 text-lg rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-transform hover:scale-110 flex items-center justify-center ${
                      entry.weather === w.emoji ? 'bg-amber-100 dark:bg-amber-950 border border-amber-300' : ''
                    }`}
                    title={settings.language === 'hi' ? w.labelHi : w.labelEn}
                  >
                    {w.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* WhatsApp Share Button */}
          {onOpenWhatsAppModal && (
            <button
              id="btn-toolbar-whatsapp-share"
              type="button"
              onClick={() => {
                playClickSound(settings.soundEnabled);
                onOpenWhatsAppModal();
              }}
              className="flex items-center gap-1 px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-lg text-[11px] sm:text-xs font-bold transition-all active:scale-95 shadow-2xs shrink-0 whitespace-nowrap"
              title={t.shareWhatsApp}
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline">WhatsApp</span>
            </button>
          )}

          {/* Clear Current Page */}
          <button
            id="btn-clear-page"
            onClick={() => {
              if (window.confirm(t.confirmDelete.replace('{page}', currentPage.toString()))) {
                onClearPage();
              }
            }}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 text-xs transition-colors"
            title={t.deleteCurrentPage}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

