import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

async function generate() {
  console.log('Generating PWA Icons & Screenshots...');

  const svg512Path = path.join(publicDir, 'icon-512.svg');
  const svgBuffer = fs.readFileSync(svg512Path);

  // 1. icon-512.png
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'icon-512.png'));
  console.log('Created icon-512.png');

  // 2. icon-192.png
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, 'icon-192.png'));
  console.log('Created icon-192.png');

  // 3. apple-touch-icon.png (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Created apple-touch-icon.png');

  // 4. maskable-512.png
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'maskable-icon-512.png'));
  console.log('Created maskable-icon-512.png');

  // 5. Shortcut icons
  await sharp(svgBuffer)
    .resize(96, 96)
    .png()
    .toFile(path.join(publicDir, 'shortcut-new.png'));
  await sharp(svgBuffer)
    .resize(96, 96)
    .png()
    .toFile(path.join(publicDir, 'shortcut-search.png'));
  await sharp(svgBuffer)
    .resize(96, 96)
    .png()
    .toFile(path.join(publicDir, 'shortcut-calendar.png'));
  console.log('Created shortcut icons');

  // 6. Mobile Screenshot (750x1334)
  const mobileSvg = `
  <svg width="750" height="1334" viewBox="0 0 750 1334" xmlns="http://www.w3.org/2000/svg">
    <rect width="750" height="1334" fill="#0f172a" />
    <rect x="30" y="60" width="690" height="80" rx="16" fill="#1e293b" />
    <circle cx="80" cy="100" r="24" fill="#4338ca" />
    <text x="120" y="108" fill="#ffffff" font-size="28" font-family="sans-serif" font-weight="bold">प्रीमियम डिजिटल डायरी</text>
    <rect x="30" y="160" width="690" height="1060" rx="20" fill="#ffffff" />
    <rect x="30" y="160" width="30" height="1060" fill="#4338ca" />
    <text x="90" y="230" fill="#1e1b4b" font-size="34" font-family="serif" font-weight="bold">पृष्ठ 1 • आज के सुनहरे पल</text>
    <text x="90" y="270" fill="#64748b" font-size="20" font-family="sans-serif">📅 बुधवार, 19 अगस्त 2026 • 🌟 मन प्रसन्न है</text>
    <line x1="90" y1="310" x2="680" y2="310" stroke="#e2e8f0" stroke-width="2" />
    <line x1="90" y1="360" x2="680" y2="360" stroke="#e2e8f0" stroke-width="2" />
    <line x1="90" y1="410" x2="680" y2="410" stroke="#e2e8f0" stroke-width="2" />
    <line x1="90" y1="460" x2="680" y2="460" stroke="#e2e8f0" stroke-width="2" />
    <text x="90" y="350" fill="#334155" font-size="24" font-family="sans-serif">आज का दिन बहुत प्रेरणादायक रहा...</text>
    <text x="90" y="400" fill="#334155" font-size="24" font-family="sans-serif">मैंने अपने नए विचारों को इस डायरी में सुरक्षित कर लिया है।</text>
    <rect x="90" y="520" width="570" height="280" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" />
    <text x="260" y="670" fill="#6366f1" font-size="28" font-family="sans-serif" font-weight="bold">📸 फ़ोटो यादें</text>
  </svg>
  `;
  await sharp(Buffer.from(mobileSvg))
    .png()
    .toFile(path.join(publicDir, 'screenshot-mobile.png'));
  console.log('Created screenshot-mobile.png');

  // 7. Desktop Screenshot (1280x800)
  const desktopSvg = `
  <svg width="1280" height="800" viewBox="0 0 1280 800" xmlns="http://www.w3.org/2000/svg">
    <rect width="1280" height="800" fill="#0f172a" />
    <rect x="40" y="30" width="1200" height="60" rx="12" fill="#1e293b" />
    <circle cx="80" cy="60" r="18" fill="#4338ca" />
    <text x="115" y="68" fill="#ffffff" font-size="22" font-family="sans-serif" font-weight="bold">प्रीमियम डिजिटल डायरी • 1000 Pages</text>
    <rect x="40" y="110" width="1200" height="650" rx="16" fill="#ffffff" />
    <rect x="40" y="110" width="24" height="650" fill="#4338ca" />
    <text x="90" y="170" fill="#1e1b4b" font-size="28" font-family="serif" font-weight="bold">पृष्ठ 1 • आज के विचार और योजनाएँ</text>
    <text x="90" y="205" fill="#64748b" font-size="16" font-family="sans-serif">📅 बुधवार, 19 अगस्त 2026 • 🌟 मन शांत और रचनात्मक</text>
    <line x1="90" y1="240" x2="1180" y2="240" stroke="#e2e8f0" stroke-width="1.5" />
    <line x1="90" y1="285" x2="1180" y2="285" stroke="#e2e8f0" stroke-width="1.5" />
    <line x1="90" y1="330" x2="1180" y2="330" stroke="#e2e8f0" stroke-width="1.5" />
    <text x="90" y="275" fill="#334155" font-size="20" font-family="sans-serif">1000 पन्नों वाली सुरक्षित और सुंदर डिजिटल डायरी जिसमें वॉइस टाइपिंग, फ़ोटो और क्लाउड सिंक की सुविधा है।</text>
  </svg>
  `;
  await sharp(Buffer.from(desktopSvg))
    .png()
    .toFile(path.join(publicDir, 'screenshot-desktop.png'));
  console.log('Created screenshot-desktop.png');

  console.log('All PWA assets generated successfully!');
}

generate().catch((err) => {
  console.error('Error generating PWA assets:', err);
  process.exit(1);
});
