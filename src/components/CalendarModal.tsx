import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, Calendar as CalendarIcon, Star } from 'lucide-react';
import { DiaryEntry, Language } from '../types';
import { getAllEntries } from '../utils/db';
import { translations } from '../utils/translations';

interface CalendarModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
  onSelectPage: (pageNum: number) => void;
}

export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen,
  language,
  onClose,
  onSelectPage,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [entriesMap, setEntriesMap] = useState<Record<string, DiaryEntry[]>>({});
  const [selectedDateEntries, setSelectedDateEntries] = useState<DiaryEntry[] | null>(null);
  const t = translations[language];

  useEffect(() => {
    if (isOpen) {
      setSelectedDateEntries(null);
      getAllEntries().then((entries) => {
        const map: Record<string, DiaryEntry[]> = {};
        entries.forEach((e) => {
          if (e.entryDate) {
            if (!map[e.entryDate]) map[e.entryDate] = [];
            map[e.entryDate].push(e);
          }
        });
        setEntriesMap(map);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNamesHi = [
    'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
    'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
  ];
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDaysHi = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const weekDaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
              {t.calendarTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
            {language === 'hi' ? monthNamesHi[month] : monthNamesEn[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="p-4">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {(language === 'hi' ? weekDaysHi : weekDaysEn).map((d, i) => (
              <div key={i} className="text-[11px] font-bold text-slate-400">
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Empty offset slots */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-10" />
            ))}

            {/* Month days */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEntries = entriesMap[dateStr] || [];
              const hasEntries = dayEntries.length > 0;
              const hasFav = dayEntries.some((e) => e.isFavorite);
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    if (dayEntries.length === 1) {
                      onSelectPage(dayEntries[0].pageNum);
                      onClose();
                    } else if (dayEntries.length > 1) {
                      setSelectedDateEntries(dayEntries);
                    }
                  }}
                  className={`h-10 rounded-xl relative flex flex-col items-center justify-center text-xs transition-all ${
                    hasEntries
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold hover:scale-105 shadow-xs cursor-pointer'
                      : isToday
                      ? 'border border-indigo-400 font-bold text-slate-800 dark:text-slate-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{day}</span>
                  {hasEntries && (
                    <div className="flex items-center gap-0.5 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      {dayEntries.length > 1 && (
                        <span className="text-[9px] leading-none font-bold">{dayEntries.length}</span>
                      )}
                      {hasFav && <Star className="w-2 h-2 text-amber-500 fill-amber-400" />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Multi-entry picker for a date with multiple pages */}
          {selectedDateEntries && selectedDateEntries.length > 1 && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {selectedDateEntries[0].entryDate} ({selectedDateEntries.length})
              </div>
              {selectedDateEntries.map((item) => (
                <button
                  key={item.pageNum}
                  type="button"
                  onClick={() => {
                    onSelectPage(item.pageNum);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2"
                >
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 shrink-0">#{item.pageNum}</span>
                  <span className="truncate flex-1 text-slate-700 dark:text-slate-200">
                    {item.title || item.text?.slice(0, 40) || '—'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 text-xs font-bold transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
