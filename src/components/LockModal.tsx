import React, { useState } from 'react';
import { Lock, Unlock, KeyRound, Sparkles } from 'lucide-react';
import { translations } from '../utils/translations';
import { Language } from '../types';
import { playClickSound, playSuccessSound } from '../utils/sound';

interface LockModalProps {
  isLocked: boolean;
  correctPin: string;
  language: Language;
  soundEnabled: boolean;
  onUnlock: () => void;
}

export const LockModal: React.FC<LockModalProps> = ({
  isLocked,
  correctPin,
  language,
  soundEnabled,
  onUnlock,
}) => {
  const [enteredPin, setEnteredPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const t = translations[language];

  if (!isLocked) return null;

  const handleDigit = (digit: string) => {
    playClickSound(soundEnabled);
    if (enteredPin.length < 4) {
      const next = enteredPin + digit;
      setEnteredPin(next);
      setErrorMsg('');

      if (next.length === 4) {
        if (next === correctPin) {
          playSuccessSound(soundEnabled);
          onUnlock();
          setEnteredPin('');
        } else {
          setErrorMsg(t.incorrectPin);
          setTimeout(() => {
            setEnteredPin('');
          }, 600);
        }
      }
    }
  };

  const handleBackspace = () => {
    playClickSound(soundEnabled);
    setEnteredPin(enteredPin.slice(0, -1));
    setErrorMsg('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-xs w-full text-center shadow-2xl flex flex-col items-center animate-in zoom-in-95">
        <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4 shadow-inner">
          <Lock className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-white mb-1 font-sans-diary">
          {t.lockApp}
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          {t.pinPrompt}
        </p>

        {/* PIN Dots Display */}
        <div className="flex gap-4 mb-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all ${
                enteredPin.length > idx
                  ? 'bg-indigo-500 border-indigo-400 scale-110 shadow-sm shadow-indigo-500/50'
                  : 'border-slate-700 bg-slate-800'
              }`}
            />
          ))}
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-400 font-semibold mb-4 animate-shake">
            {errorMsg}
          </p>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[220px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 active:bg-indigo-600 text-white font-bold text-lg transition-all active:scale-95 shadow-sm border border-slate-700/50 flex items-center justify-center"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700 active:bg-indigo-600 text-white font-bold text-lg transition-all active:scale-95 shadow-sm border border-slate-700/50 flex items-center justify-center"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-slate-800/40 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold text-xs transition-all active:scale-95 border border-slate-800 flex items-center justify-center"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
};
