export type Language = 'hi' | 'en';

export type LineStyle = 'blank' | 'ruled' | 'grid' | 'dots';

export type FontFamily = 'kalam' | 'caveat' | 'yatra' | 'dancing' | 'sans' | 'serif';

export type FontSize = 'sm' | 'base' | 'lg' | 'xl';

export interface DiaryEntry {
  pageNum: number; // 1 to 1000
  title?: string;
  text: string;
  photos: string[]; // base64 strings
  audioNote?: string; // base64 recorded voice note audio
  audioDuration?: number; // duration in seconds
  entryDate: string; // YYYY-MM-DD
  mood?: string;
  weather?: string;
  tags?: string[];
  isFavorite?: boolean;
  color?: string; // custom page background override if any
  textColor?: string; // custom writing/text color override if any
  fontFamily?: FontFamily; // custom font family for this page
  fontSize?: FontSize; // custom font size for this page
  isBold?: boolean; // bold text formatting toggle
  isItalic?: boolean; // italic text formatting toggle
  updatedAt: number;
  createdAt: number;
}

export interface DiaryTheme {
  id: string;
  nameHi: string;
  nameEn: string;
  primary: string; // e.g. '#6366f1'
  secondary: string; // e.g. '#a855f7'
  gradient: string; // CSS linear-gradient
  badgeBg: string;
}

export interface DiarySettings {
  language: Language;
  themeId: string;
  pageBg: string;
  textColorAuto: boolean;
  customTextColor?: string;
  fontFamily: FontFamily;
  fontSize: FontSize;
  lineStyle: LineStyle;
  isBold?: boolean;
  isItalic?: boolean;
  soundEnabled: boolean;
  pinLock: {
    enabled: boolean;
    pin: string; // 4-digit PIN
  };
}
