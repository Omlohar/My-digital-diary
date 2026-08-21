import { DiaryEntry, DiarySettings } from '../types';

export function formatWhatsAppDiaryEntry(
  entry: DiaryEntry,
  settings: DiarySettings,
  options: {
    includeHeader?: boolean;
    includeMoodWeather?: boolean;
    includeFooter?: boolean;
  } = {
    includeHeader: true,
    includeMoodWeather: true,
    includeFooter: true,
  }
): string {
  const isHindi = settings.language === 'hi';
  const parts: string[] = [];

  // Header with Page Number
  if (options.includeHeader) {
    const headerTitle = isHindi 
      ? `📖 *मेरी डिजिटल डायरी — पृष्ठ #${entry.pageNum}*`
      : `📖 *My Digital Diary — Page #${entry.pageNum}*`;
    parts.push(headerTitle);

    // Format Date
    if (entry.entryDate) {
      try {
        const d = new Date(entry.entryDate);
        const dateFormatted = d.toLocaleDateString(isHindi ? 'hi-IN' : 'en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        const dateLabel = isHindi ? `📅 *तारीख:*` : `📅 *Date:*`;
        parts.push(`${dateLabel} ${dateFormatted}`);
      } catch {
        parts.push(`📅 ${entry.entryDate}`);
      }
    }
  }

  // Mood & Weather
  if (options.includeMoodWeather && (entry.mood || entry.weather)) {
    const metaItems: string[] = [];
    if (entry.mood) {
      metaItems.push(isHindi ? `मनोदशा: ${entry.mood}` : `Mood: ${entry.mood}`);
    }
    if (entry.weather) {
      metaItems.push(isHindi ? `मौसम: ${entry.weather}` : `Weather: ${entry.weather}`);
    }
    if (metaItems.length > 0) {
      parts.push(`✨ ${metaItems.join(' | ')}`);
    }
  }

  // Divider
  if (parts.length > 0) {
    parts.push('─────────────────');
  }

  // Diary Text Body
  const bodyText = (entry.text || '').trim();
  if (bodyText) {
    parts.push(bodyText);
  } else {
    parts.push(isHindi ? `(इस पृष्ठ पर कोई लिखावट नहीं है)` : `(No text on this page)`);
  }

  // Footer / Branding Link
  if (options.includeFooter) {
    parts.push('─────────────────');
    const footerText = isHindi
      ? `✍️ _मेरी 1000 पन्नों की डिजिटल डायरी_ 📔`
      : `✍️ _Written in My 1000-Page Digital Diary_ 📔`;
    parts.push(footerText);
  }

  return parts.join('\n\n');
}

export function shareToWhatsApp(text: string): boolean {
  if (!text) return false;
  
  const encodedText = encodeURIComponent(text);
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;

  // Try creating a temporary anchor tag for maximum mobile & web compatibility
  try {
    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    try {
      window.location.href = whatsappUrl;
      return true;
    } catch {
      return false;
    }
  }
}
