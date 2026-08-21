import React from 'react';
import { X, Download } from 'lucide-react';
import { translations } from '../utils/translations';
import { Language } from '../types';

interface PhotoViewerModalProps {
  photoUrl: string | null;
  language: Language;
  onClose: () => void;
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  photoUrl,
  language,
  onClose,
}) => {
  const t = translations[language];

  if (!photoUrl) return null;

  const downloadImage = () => {
    const a = document.createElement('a');
    a.href = photoUrl;
    a.download = `diary_photo_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative max-w-4xl max-h-[90vh] flex flex-col items-center justify-center animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
          <button
            onClick={downloadImage}
            className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-transform hover:scale-110 shadow-lg"
            title="Download Photo"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-transform hover:scale-110 shadow-lg"
            title={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Photo Image */}
        <img
          src={photoUrl}
          alt="Diary Attached Photo"
          className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain border border-white/20"
        />
      </div>
    </div>
  );
};
