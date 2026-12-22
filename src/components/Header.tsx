import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  Calendar as CalendarIcon, 
  Palette, 
  Lock, 
  Unlock, 
  Volume2, 
  VolumeX, 
  Globe, 
  FileText,
  Sparkles,
  Award,
  Cloud,
  CloudCheck,
  User as UserIcon,
  LogIn,
  LogOut,
  Download
} from 'lucide-react';
import { DiarySettings, DiaryTheme } from '../types';
import { translations } from '../utils/translations';
import { playClickSound } from '../utils/sound';

interface HeaderProps {
  settings: DiarySettings;
  theme: DiaryTheme;
  writtenCount: number;
  favoriteCount: number;
  currentUser?: any | null;
  onOpenSearch: () => void;
  onOpenCalendar: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleLanguage: () => void;
  onLockApp: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  theme,
  writtenCount,
  favoriteCount,
  currentUser,
  onOpenSearch,
  onOpenCalendar,
  onOpenSettings,
  onToggleSound,
  onToggleLanguage,
  onLockApp,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const t = translations[settings.language];
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone PWA mode
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    setIsStandalone(Boolean(isStandaloneMode));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      alert(settings.language === 'hi' 
        ? 'ऐप इंस्टॉल करने के लिए: ब्राउज़र के 3 डॉट्स (⋮) मेनू पर क्लिक करें और "Install App" या "ऐप इंस्टॉल करें" चुनें।' 
        : 'To install app: Open your browser menu (⋮) and tap "Install App" or "Add to Home screen".');
    }
  };

  return (
    <header 
      id="app-header"
      style={{ background: theme.gradient }}
      className="text-white px-4 sm:px-6 py-4 transition-all duration-500 shadow-md relative overflow-hidden"
    >
      {/* Subtle decorative background glow circles */}
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-6 -ml-6 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Title & Branding */}
        <div className="text-center md:text-left flex flex-col items-center md:items-start shrink-0">
          <div className="flex flex-wrap md:flex-nowrap items-center justify-center md:justify-start gap-2 mb-1">
            <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm whitespace-nowrap">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              {t.branding}
            </span>
            <span className="text-white/70 text-xs font-medium whitespace-nowrap">• 1000 Pages</span>
            {currentUser && (
              <span className="bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 whitespace-nowrap">
                <CloudCheck className="w-3 h-3 shrink-0" />
                <span>Synced</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-sm border border-white/20 shadow-inner shrink-0">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <h1 className="text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight drop-shadow-sm font-sans-diary whitespace-nowrap">
              {t.appTitle}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-white/80 font-medium mt-0.5">
            {t.appSubtitle}
          </p>
        </div>

        {/* Action Buttons & Navigation Icons */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5">
          {/* Google Sign-in / Firebase Cloud Sync Status */}
          {currentUser ? (
            <div className="flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/30 text-xs shadow-sm">
              {currentUser.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt={currentUser.displayName || 'User'} 
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full border border-white/60 object-cover" 
                />
              ) : (
                <UserIcon className="w-4 h-4 text-white" />
              )}
              <span className="font-semibold text-white truncate max-w-[90px] sm:max-w-[120px]">
                {currentUser.displayName?.split(' ')[0] || currentUser.email?.split('@')[0]}
              </span>
              <button
                id="btn-header-signout"
                onClick={onSignOutGoogle}
                className="p-1 hover:bg-white/20 rounded-md text-white/80 hover:text-white transition-colors"
                title={t.googleSignOut}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="btn-header-signin"
              onClick={onSignInGoogle}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:scale-95 transition-all text-xs font-bold border border-white/30 text-white shadow-sm whitespace-nowrap"
              title="Firebase Cloud Sync"
            >
              <Cloud className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{t.googleSignIn}</span>
            </button>
          )}

          {/* Quick Search */}
          <button
            id="btn-open-search"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenSearch();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 transition-all text-xs font-semibold border border-white/20 backdrop-blur-sm shadow-sm whitespace-nowrap"
            title={t.searchTitle}
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>{t.searchBtnShort}</span>
          </button>

          {/* Calendar */}
          <button
            id="btn-open-calendar"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenCalendar();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 transition-all text-xs font-semibold border border-white/20 backdrop-blur-sm shadow-sm whitespace-nowrap"
            title={t.calendarTitle}
          >
            <CalendarIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.calendarTitle}</span>
          </button>

          {/* Sound Toggle */}
          <button
            id="btn-toggle-sound"
            onClick={() => {
              onToggleSound();
              playClickSound(!settings.soundEnabled);
            }}
            className="p-2 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 transition-all border border-white/20 text-white shadow-sm"
            title={settings.soundEnabled ? t.soundEffects + ': ' + t.soundOn : t.soundEffects + ': ' + t.soundOff}
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-white/60" />}
          </button>

          {/* Language Toggle */}
          <button
            id="btn-toggle-language"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onToggleLanguage();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 active:scale-95 transition-all text-xs font-bold border border-white/30 text-white shadow-sm"
            title="Language / भाषा"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{settings.language === 'hi' ? 'EN' : 'हिंदी'}</span>
          </button>

          {/* Lock Diary button (if PIN configured) */}
          {settings.pinLock?.enabled && (
            <button
              id="btn-lock-diary"
              onClick={() => {
                playClickSound(settings.soundEnabled);
                onLockApp();
              }}
              className="p-2 rounded-lg bg-amber-500/30 hover:bg-amber-500/40 text-amber-200 border border-amber-300/40 active:scale-95 transition-all shadow-sm"
              title={t.lockApp}
            >
              <Lock className="w-4 h-4" />
            </button>
          )}

          {/* Install App Button if not standalone */}
          {!isStandalone && (
            <button
              id="btn-install-pwa"
              onClick={handleInstallPWA}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 active:scale-95 transition-all text-xs font-bold text-white shadow-md whitespace-nowrap"
              title="Install App as Native APK/PWA"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{settings.language === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install App'}</span>
            </button>
          )}

          {/* Settings & Themes */}
          <button
            id="btn-open-settings"
            onClick={() => {
              playClickSound(settings.soundEnabled);
              onOpenSettings();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white text-slate-800 hover:bg-slate-100 active:scale-95 transition-all text-xs font-bold shadow-md whitespace-nowrap"
            title={t.settingsTitle}
          >
            <Palette className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{t.settingsBtnShort}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
