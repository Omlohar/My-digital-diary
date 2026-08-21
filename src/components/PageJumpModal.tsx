import React, { useState } from 'react';
import { X, ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { playPageTurnSound } from '../utils/sound';

interface PageJumpModalProps {
  isOpen: boolean;
  currentPage: number;
  language: Language;
  soundEnabled: boolean;
  onClose: () => void;
  onJumpToPage: (page: number) => void;
}

export const PageJumpModal: React.FC<PageJumpModalProps> = ({
  isOpen,
  currentPage,
  language,
  soundEnabled,
  onClose,
  onJumpToPage,
}) => {
  const [inputVal, setInputVal] = useState<number>(currentPage);
  const t = translations[language];

  if (!isOpen) return null;

  const handleJump = () => {
    const target = Math.min(1000, Math.max(1, inputVal || 1));
    playPageTurnSound(soundEnabled);
    onJumpToPage(target);
    onClose();
  };

  const quickJumps = [1, 50, 100, 250, 500, 750, 1000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
              {t.jumpToPage}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 font-sans-diary">
              #{inputVal}
            </div>
            <span className="text-xs text-slate-400 font-medium">{t.ofTotal}</span>
          </div>

          {/* Number input and slider */}
          <div className="space-y-3">
            <input
              type="number"
              min="1"
              max="1000"
              value={inputVal}
              onChange={(e) => setInputVal(Number(e.target.value))}
              className="w-full text-center text-lg font-bold py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
            />

            <input
              type="range"
              min="1"
              max="1000"
              value={inputVal}
              onChange={(e) => setInputVal(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          {/* Quick jump buttons */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 text-center">
              त्वरित पृष्ठ (Quick Jumps)
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {quickJumps.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setInputVal(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    inputVal === p
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  #{p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleJump}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md flex items-center gap-1.5"
          >
            <span>{t.jump}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
