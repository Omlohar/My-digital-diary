import React, { useState, useEffect } from 'react';
import { Search, X, Calendar, Star, FileText, ArrowRight, BookOpen } from 'lucide-react';
import { DiaryEntry, Language } from '../types';
import { searchEntries } from '../utils/db';
import { translations } from '../utils/translations';

interface SearchModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
  onSelectPage: (pageNum: number) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  language,
  onClose,
  onSelectPage,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const t = translations[language];

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      searchEntries(query).then((res) => {
        setResults(res);
        setLoading(false);
      });
    }
  }, [isOpen, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95">
        {/* Header with Search Input */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-600" />
              <span>{t.searchTitle}</span>
            </h3>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="शब्द, शीर्षक, तारीख या पृष्ठ खोजें..."
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Results list */}
        <div className="p-3 overflow-y-auto flex-1 custom-scrollbar space-y-2">
          {loading ? (
            <div className="text-center py-8 text-slate-400 text-sm">खोज रहा है...</div>
          ) : results.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2 opacity-50" />
              <p className="text-sm font-medium">{t.noEntriesFound}</p>
            </div>
          ) : (
            results.map((entry) => (
              <div
                key={entry.pageNum}
                onClick={() => {
                  onSelectPage(entry.pageNum);
                  onClose();
                }}
                className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-700/80 rounded-xl cursor-pointer transition-all hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col gap-1.5 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-md">
                      #{entry.pageNum}
                    </span>
                    {entry.title && (
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate max-w-[220px]">
                        {entry.title}
                      </h4>
                    )}
                    {entry.isFavorite && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {entry.entryDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {entry.entryDate}
                      </span>
                    )}
                    {entry.mood && <span>{entry.mood}</span>}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>

                {entry.text && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {entry.text}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{t.searchResultsCount.replace('{count}', results.length.toString())}</span>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 font-bold transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
