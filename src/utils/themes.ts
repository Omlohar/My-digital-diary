import { DiaryTheme } from '../types';

export const DIARY_THEMES: DiaryTheme[] = [
  {
    id: 'royal',
    nameHi: 'शाही पर्पल (Royal Indigo)',
    nameEn: 'Royal Indigo',
    primary: '#6366f1',
    secondary: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #9333ea 100%)',
    badgeBg: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
  },
  {
    id: 'ocean',
    nameHi: 'महासागर नीला (Ocean Breeze)',
    nameEn: 'Ocean Breeze',
    primary: '#0ea5e9',
    secondary: '#06b6d4',
    gradient: 'linear-gradient(135deg, #0284c7 0%, #0891b2 50%, #0d9488 100%)',
    badgeBg: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
  },
  {
    id: 'emerald',
    nameHi: 'पन्ना हरा (Emerald Green)',
    nameEn: 'Emerald Green',
    primary: '#10b981',
    secondary: '#059669',
    gradient: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)',
    badgeBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  },
  {
    id: 'sunset',
    nameHi: 'गुलाबी संध्या (Sunset Coral)',
    nameEn: 'Sunset Coral',
    primary: '#f43f5e',
    secondary: '#e11d48',
    gradient: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 50%, #fb7185 100%)',
    badgeBg: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
  },
  {
    id: 'amber',
    nameHi: 'सुनहरा अंबर (Golden Amber)',
    nameEn: 'Golden Amber',
    primary: '#d97706',
    secondary: '#b45309',
    gradient: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)',
    badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  },
  {
    id: 'midnight',
    nameHi: 'गहरा श्याम (Midnight Slate)',
    nameEn: 'Midnight Slate',
    primary: '#334155',
    secondary: '#1e293b',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
    badgeBg: 'bg-slate-700/40 text-slate-200 border-slate-600/40',
  },
  {
    id: 'lavender',
    nameHi: 'लैवेंडर स्वप्न (Lavender Dreams)',
    nameEn: 'Lavender Dreams',
    primary: '#8b5cf6',
    secondary: '#d946ef',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #c026d3 100%)',
    badgeBg: 'bg-purple-500/20 text-purple-200 border-purple-400/30',
  },
];

export const PAPER_COLORS = [
  { hex: '#ffffff', nameHi: 'शुद्ध श्वेत (Pure White)', nameEn: 'Pure White', isDark: false },
  { hex: '#fdfbf7', nameHi: 'गर्म आइवरी (Warm Ivory)', nameEn: 'Warm Ivory', isDark: false },
  { hex: '#fef9c3', nameHi: 'हल्का पीला (Parchment Yellow)', nameEn: 'Parchment Yellow', isDark: false },
  { hex: '#f0fdf4', nameHi: 'पुदीना हरा (Mint Wash)', nameEn: 'Mint Wash', isDark: false },
  { hex: '#f0f9ff', nameHi: 'आसमानी नीला (Sky Tint)', nameEn: 'Sky Tint', isDark: false },
  { hex: '#fdf2f8', nameHi: 'गुलाबी पंखुड़ी (Rose Tint)', nameEn: 'Rose Tint', isDark: false },
  { hex: '#faf5ff', nameHi: 'हल्का बैंगनी (Lilac Glow)', nameEn: 'Lilac Glow', isDark: false },
  { hex: '#f8fafc', nameHi: 'कूल ग्रे (Cool Grey)', nameEn: 'Cool Grey', isDark: false },
  { hex: '#1e293b', nameHi: 'डार्क स्लेट (Dark Slate)', nameEn: 'Dark Slate', isDark: true },
  { hex: '#0f172a', nameHi: 'मध्यरात्रि गहरा (Midnight)', nameEn: 'Midnight', isDark: true },
  { hex: '#27272a', nameHi: 'चारकोल ब्लैक (Charcoal)', nameEn: 'Charcoal', isDark: true },
];

export const INK_COLORS = [
  { hex: '#0f172a', nameHi: 'क्लासिक ब्लैक (Black Ink)', nameEn: 'Classic Black' },
  { hex: '#1e3a8a', nameHi: 'रॉयल ब्लू (Royal Blue Ink)', nameEn: 'Royal Blue' },
  { hex: '#4338ca', nameHi: 'इंडिगो पेन (Indigo Ink)', nameEn: 'Indigo Ink' },
  { hex: '#047857', nameHi: 'पन्ना हरा (Emerald Ink)', nameEn: 'Emerald Green' },
  { hex: '#b91c1c', nameHi: 'लाल स्याही (Crimson Red)', nameEn: 'Crimson Red' },
  { hex: '#6d28d9', nameHi: 'बैंगनी पेन (Purple Ink)', nameEn: 'Purple Ink' },
  { hex: '#78350f', nameHi: 'भूरा पेन (Chocolate Brown)', nameEn: 'Brown Ink' },
  { hex: '#be185d', nameHi: 'गुलाबी स्याही (Rose Ink)', nameEn: 'Rose Magenta' },
  { hex: '#0f766e', nameHi: 'गहरा टील (Teal Ink)', nameEn: 'Deep Teal' },
  { hex: '#b45309', nameHi: 'अंबर गोल्डन (Golden Amber)', nameEn: 'Amber Ink' },
  { hex: '#ffffff', nameHi: 'सफेद स्याही (White Ink)', nameEn: 'White Ink' },
  { hex: '#e2e8f0', nameHi: 'सिल्वर ग्रे (Silver Ink)', nameEn: 'Silver Grey' },
];

export function getTextColorForBg(bgHex: string): string {
  // If dark background, return light text, else dark text
  const cleanHex = bgHex.replace('#', '');
  if (cleanHex.length === 3) {
    const r = parseInt(cleanHex[0] + cleanHex[0], 16);
    const g = parseInt(cleanHex[1] + cleanHex[1], 16);
    const b = parseInt(cleanHex[2] + cleanHex[2], 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness < 128 ? '#f8fafc' : '#1e293b';
  } else if (cleanHex.length === 6) {
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness < 128 ? '#f8fafc' : '#1e293b';
  }
  return '#1e293b';
}
