import React, { useRef, useState } from 'react';
import { 
  X, 
  Palette, 
  Download, 
  Upload, 
  Printer, 
  FileDown, 
  Lock, 
  Volume2, 
  Type, 
  Grid, 
  Check, 
  ShieldCheck,
  Sparkles,
  Cloud,
  LogOut,
  LogIn,
  RefreshCw,
  User as UserIcon
} from 'lucide-react';
import { DiarySettings, FontFamily, FontSize, LineStyle } from '../types';
import { DIARY_THEMES, PAPER_COLORS, INK_COLORS, getTextColorForBg } from '../utils/themes';
import { translations } from '../utils/translations';
import { exportDiaryJSON, exportDiaryMarkdown, printCurrentDiary, getAllEntries, saveEntry } from '../utils/db';
import { playClickSound, playSuccessSound } from '../utils/sound';

interface SettingsModalProps {
  isOpen: boolean;
  settings: DiarySettings;
  currentUser?: any | null;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<DiarySettings>) => void;
  onReloadEntries: () => void;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onSyncAllToCloud?: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  currentUser,
  onClose,
  onUpdateSettings,
  onReloadEntries,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncAllToCloud,
}) => {
  const t = translations[settings.language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirmInput, setPinConfirmInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  if (!isOpen) return null;

  // Handle Import JSON Backup
  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const raw = e.target?.result as string;
        const data = JSON.parse(raw);

        if (data.entries && Array.isArray(data.entries)) {
          let count = 0;
          for (const entry of data.entries) {
            if (entry.pageNum && typeof entry.pageNum === 'number') {
              await saveEntry({
                ...entry,
                updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
                createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
              });
              count++;
            }
          }
          playSuccessSound(settings.soundEnabled);
          alert(t.importSuccess.replace('{count}', count.toString()));
          onReloadEntries();
          if (currentUser && onSyncAllToCloud) {
            await onSyncAllToCloud();
          }
          onClose();
        } else {
          alert(t.invalidFile);
        }
      } catch (err) {
        alert(t.invalidFile);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleSavePin = () => {
    if (pinInput.length !== 4 || !/^\d{4}$/.test(pinInput)) {
      setPinError('कृपया 4 अंकों की संख्या दर्ज करें (Please enter 4 digits)');
      return;
    }
    if (pinInput !== pinConfirmInput) {
      setPinError(t.pinMismatch);
      return;
    }
    onUpdateSettings({
      pinLock: {
        enabled: true,
        pin: pinInput,
      }
    });
    setPinError('');
    setPinSuccess(t.pinSetSuccess);
    setPinInput('');
    setPinConfirmInput('');
    playSuccessSound(settings.soundEnabled);
  };

  const handleDisablePin = () => {
    onUpdateSettings({
      pinLock: {
        enabled: false,
        pin: '',
      }
    });
    setPinSuccess(t.pinRemovedSuccess);
    setPinError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base sm:text-lg font-sans-diary">
              {t.settingsTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 custom-scrollbar space-y-6">
          {/* Section 0: Firebase Cloud Sync & Account */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-800 dark:to-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-600 text-white rounded-xl shadow-xs">
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    {t.cloudSyncTitle}
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {currentUser ? `${t.loggedInAs} ${currentUser.email || currentUser.displayName}` : 'Firebase Firestore Cloud Database'}
                  </span>
                </div>
              </div>

              {currentUser && (
                <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold rounded-full border border-emerald-300 dark:border-emerald-700 flex items-center gap-1">
                  ✓ {t.cloudSynced}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentUser ? (
                <>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={async () => {
                      if (onSyncAllToCloud) {
                        setIsSyncing(true);
                        try {
                          await onSyncAllToCloud();
                        } finally {
                          setIsSyncing(false);
                        }
                      }
                    }}
                    className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl text-xs font-bold shadow-xs transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? t.syncing : t.syncAllNow}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSignOutGoogle}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.googleSignOut}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition-all"
                >
                  <Cloud className="w-4 h-4 text-emerald-300" />
                  <span>{t.googleSignIn} (Firebase Cloud)</span>
                </button>
              )}
            </div>
          </div>

          {/* Section 1: Themes */}
          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2.5">
              {t.selectTheme}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DIARY_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => {
                    playClickSound(settings.soundEnabled);
                    onUpdateSettings({ themeId: th.id });
                  }}
                  style={{ background: th.gradient }}
                  className={`h-14 rounded-2xl p-2 text-white flex flex-col justify-end text-left relative overflow-hidden transition-all shadow-xs ${
                    settings.themeId === th.id ? 'ring-3 ring-indigo-500 ring-offset-2 scale-105 shadow-md' : 'hover:opacity-90'
                  }`}
                >
                  {settings.themeId === th.id && (
                    <div className="absolute top-1.5 right-1.5 bg-white text-indigo-600 rounded-full p-0.5 shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                  <span className="text-[11px] font-bold truncate drop-shadow-xs">
                    {settings.language === 'hi' ? th.nameHi.split(' ')[0] : th.nameEn}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Paper Color */}
          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2.5">
              {t.selectPaperBg}
            </label>
            <div className="flex flex-wrap gap-2.5 items-center">
              {PAPER_COLORS.map((pc) => (
                <button
                  key={pc.hex}
                  type="button"
                  onClick={() => {
                    playClickSound(settings.soundEnabled);
                    onUpdateSettings({ pageBg: pc.hex });
                  }}
                  style={{ backgroundColor: pc.hex }}
                  className={`w-9 h-9 rounded-full border-2 transition-all relative flex items-center justify-center shadow-xs ${
                    settings.pageBg === pc.hex
                      ? 'border-indigo-600 scale-110 shadow-md ring-2 ring-indigo-300'
                      : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                  }`}
                  title={settings.language === 'hi' ? pc.nameHi : pc.nameEn}
                >
                  {settings.pageBg === pc.hex && (
                    <Check className={`w-4 h-4 ${pc.isDark ? 'text-white' : 'text-slate-800'}`} />
                  )}
                </button>
              ))}

              {/* Custom Color Input */}
              <div className="relative flex items-center">
                <input
                  type="color"
                  value={settings.pageBg}
                  onChange={(e) => onUpdateSettings({ pageBg: e.target.value })}
                  className="w-9 h-9 rounded-full cursor-pointer opacity-0 absolute inset-0"
                />
                <div 
                  style={{ backgroundColor: settings.pageBg }}
                  className="w-9 h-9 rounded-full border-2 border-dashed border-indigo-400 flex items-center justify-center text-xs font-bold text-indigo-600 shadow-xs pointer-events-none"
                >
                  🎨
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Text / Ink Color (लिखावट का रंग) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t.textColorBtn}
              </label>
              <button
                type="button"
                onClick={() => {
                  playClickSound(settings.soundEnabled);
                  onUpdateSettings({ customTextColor: undefined, textColorAuto: true });
                }}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border transition-all ${
                  settings.textColorAuto || !settings.customTextColor
                    ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border-purple-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                }`}
              >
                🔄 {t.autoTextColor}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {INK_COLORS.map((ic) => {
                const isSelected = !settings.textColorAuto && settings.customTextColor?.toLowerCase() === ic.hex.toLowerCase();
                return (
                  <button
                    key={ic.hex}
                    type="button"
                    onClick={() => {
                      playClickSound(settings.soundEnabled);
                      onUpdateSettings({ customTextColor: ic.hex, textColorAuto: false });
                    }}
                    style={{ backgroundColor: ic.hex }}
                    className={`w-8 h-8 rounded-xl border-2 transition-all relative flex items-center justify-center shadow-xs ${
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-300 scale-105'
                        : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                    }`}
                    title={settings.language === 'hi' ? ic.nameHi : ic.nameEn}
                  >
                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 ${ic.hex === '#ffffff' || ic.hex === '#e2e8f0' ? 'text-slate-800' : 'text-white'}`} />
                    )}
                  </button>
                );
              })}

              {/* Custom Ink Color Input */}
              <div className="relative flex items-center">
                <input
                  type="color"
                  value={settings.customTextColor || getTextColorForBg(settings.pageBg)}
                  onChange={(e) => onUpdateSettings({ customTextColor: e.target.value, textColorAuto: false })}
                  className="w-8 h-8 rounded-xl cursor-pointer opacity-0 absolute inset-0"
                />
                <div 
                  style={{ backgroundColor: settings.customTextColor || getTextColorForBg(settings.pageBg) }}
                  className="w-8 h-8 rounded-xl border-2 border-dashed border-purple-400 flex items-center justify-center text-xs font-bold text-purple-600 shadow-xs pointer-events-none"
                >
                  🖊️
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Paper Pattern (Ruled, Grid, Dots, Blank) */}
          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2.5">
              {t.selectPattern}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'blank', label: t.patternBlank, icon: '📄' },
                { id: 'ruled', label: t.patternRuled, icon: '📝' },
                { id: 'grid', label: t.patternGrid, icon: '▦' },
                { id: 'dots', label: t.patternDots, icon: '⠿' },
              ].map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => {
                    playClickSound(settings.soundEnabled);
                    onUpdateSettings({ lineStyle: pat.id as LineStyle });
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                    settings.lineStyle === pat.id
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-sm">{pat.icon}</span>
                  <span className="truncate">{pat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: Font Style & Size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Font Style */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                {t.selectFont}
              </label>
              <select
                value={settings.fontFamily}
                onChange={(e) => onUpdateSettings({ fontFamily: e.target.value as FontFamily })}
                className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="kalam">{t.fontKalam}</option>
                <option value="caveat">{t.fontCaveat}</option>
                <option value="yatra">{t.fontYatra}</option>
                <option value="dancing">{t.fontDancing}</option>
                <option value="serif">{t.fontSerif}</option>
                <option value="sans">{t.fontSans}</option>
              </select>
            </div>

            {/* Font Size */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                {t.fontSizeLabel}
              </label>
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                {(['sm', 'base', 'lg', 'xl'] as FontSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: sz })}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      settings.fontSize === sz
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
                    }`}
                  >
                    {sz === 'sm' ? 'S' : sz === 'base' ? 'M' : sz === 'lg' ? 'L' : 'XL'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 5: Security PIN Lock */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  {t.managePin}
                </span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                settings.pinLock?.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}>
                {settings.pinLock?.enabled ? '🔒 Active' : '🔓 Off'}
              </span>
            </div>

            {settings.pinLock?.enabled ? (
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                  आपकी डायरी 4-अंकीय पिन द्वारा सुरक्षित है।
                </p>
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="px-3 py-1.5 bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-300 hover:bg-rose-200 rounded-xl text-xs font-bold transition-colors"
                >
                  {t.disablePin}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="4-Digit PIN"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    className="w-1/2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center tracking-widest font-mono text-sm"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="Confirm PIN"
                    value={pinConfirmInput}
                    onChange={(e) => setPinConfirmInput(e.target.value.replace(/\D/g, ''))}
                    className="w-1/2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center tracking-widest font-mono text-sm"
                  />
                </div>
                {pinError && <p className="text-xs text-rose-500 font-medium">{pinError}</p>}
                {pinSuccess && <p className="text-xs text-emerald-500 font-medium">{pinSuccess}</p>}
                <button
                  type="button"
                  onClick={handleSavePin}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
                >
                  {t.enablePin}
                </button>
              </div>
            )}
          </div>

          {/* Section 6: Backup, Export & Print */}
          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2.5">
              डेटा बैकअप एवं एक्सपोर्ट (Data & Backup)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Export JSON */}
              <button
                type="button"
                onClick={() => {
                  playClickSound(settings.soundEnabled);
                  exportDiaryJSON();
                }}
                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl text-left flex items-center gap-3 transition-colors group"
              >
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 rounded-lg group-hover:scale-105 transition-transform">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{t.exportBackup}</div>
                  <div className="text-[10px] text-slate-400">JSON फ़ाइल डाउनलोड करें</div>
                </div>
              </button>

              {/* Import JSON */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl text-left flex items-center gap-3 transition-colors group"
              >
                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 rounded-lg group-hover:scale-105 transition-transform">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{t.importBackup}</div>
                  <div className="text-[10px] text-slate-400">JSON बैकअप लोड करें</div>
                </div>
              </button>

              {/* Export Markdown */}
              <button
                type="button"
                onClick={() => {
                  playClickSound(settings.soundEnabled);
                  exportDiaryMarkdown();
                }}
                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl text-left flex items-center gap-3 transition-colors group"
              >
                <div className="p-2 bg-amber-100 dark:bg-amber-900/60 text-amber-600 rounded-lg group-hover:scale-105 transition-transform">
                  <FileDown className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{t.exportText}</div>
                  <div className="text-[10px] text-slate-400">सभी नोट्स टेक्स्ट में</div>
                </div>
              </button>

              {/* Print / PDF */}
              <button
                type="button"
                onClick={() => {
                  playClickSound(settings.soundEnabled);
                  printCurrentDiary();
                }}
                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl text-left flex items-center gap-3 transition-colors group"
              >
                <div className="p-2 bg-purple-100 dark:bg-purple-900/60 text-purple-600 rounded-lg group-hover:scale-105 transition-transform">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{t.printOrPdf}</div>
                  <div className="text-[10px] text-slate-400">प्रिंटर या PDF में सुरक्षित करें</div>
                </div>
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-all active:scale-95"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
