const svgCache = new Map<string, string>();

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildGeneratedThumbnailToken(
  title: string,
  genre: string,
  accentColor: string,
  seed = Math.floor(Math.random() * 9000) + 1000
): string {
  const cleanTitle = title.replace(/\|/g, ' ').trim().slice(0, 36) || 'New Experience';
  const cleanGenre = genre.replace(/\|/g, ' ').trim().slice(0, 20) || 'Obby';
  const cleanAccent = /^#[0-9a-fA-F]{6}$/.test(accentColor)
    ? accentColor
    : '#00b06f';
  return `gen:${seed}|${cleanGenre}|${cleanAccent}|${cleanTitle}`;
}

export function resolveThumbnailSrc(
  thumbnailUrl: string,
  fallbackTitle = 'Experience',
  fallbackGenre = 'Obby',
  fallbackAccent = '#00b06f'
): string {
  if (!thumbnailUrl) return '';
  if (!thumbnailUrl.startsWith('gen:')) {
    return thumbnailUrl;
  }

  const cached = svgCache.get(thumbnailUrl);
  if (cached) return cached;

  const parts = thumbnailUrl.slice(4).split('|');
  const seed = Number(parts[0]) || 1337;
  const genre = parts[1] || fallbackGenre;
  const accent = /^#[0-9a-fA-F]{6}$/.test(parts[2] || '')
    ? parts[2]
    : fallbackAccent;
  const title = parts.slice(3).join(' ') || fallbackTitle;

  const shiftX = (seed % 7) * 14 - 40;
  const shiftY = ((seed >> 3) % 5) * 10 - 20;

  let shapes = '';
  const gLower = genre.toLowerCase();
  if (gLower === 'obby') {
    shapes = `
      <rect x="340" y="185" width="76" height="22" rx="4" fill="${accent}" fill-opacity="0.85" />
      <rect x="435" y="150" width="76" height="22" rx="4" fill="${accent}" fill-opacity="0.65" />
      <rect x="520" y="112" width="84" height="24" rx="4" fill="#ffffff" fill-opacity="0.88" />
      <circle cx="562" cy="88" r="14" fill="${accent}" />
    `;
  } else if (gLower === 'tycoon') {
    shapes = `
      <rect x="360" y="110" width="90" height="110" rx="6" fill="#232527" stroke="${accent}" stroke-width="2" />
      <rect x="465" y="80" width="105" height="140" rx="6" fill="#191b1d" stroke="#ffffff" stroke-opacity="0.25" stroke-width="2" />
      <rect x="485" y="102" width="24" height="24" rx="3" fill="${accent}" />
      <rect x="525" y="102" width="24" height="24" rx="3" fill="${accent}" fill-opacity="0.6" />
      <rect x="485" y="142" width="24" height="24" rx="3" fill="${accent}" fill-opacity="0.6" />
    `;
  } else if (gLower === 'simulator') {
    shapes = `
      <polygon points="480,68 532,120 480,172 428,120" fill="${accent}" fill-opacity="0.85" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2" />
      <polygon points="390,136 420,166 390,196 360,166" fill="#ffffff" fill-opacity="0.2" />
      <polygon points="560,138 594,172 560,206 526,172" fill="${accent}" fill-opacity="0.45" />
    `;
  } else if (gLower === 'roleplay') {
    shapes = `
      <rect x="350" y="128" width="110" height="90" rx="6" fill="#232527" stroke="${accent}" stroke-width="2" />
      <polygon points="342,128 405,78 468,128" fill="${accent}" fill-opacity="0.85" />
      <circle cx="535" cy="140" r="36" fill="${accent}" fill-opacity="0.35" />
      <rect x="528" y="168" width="14" height="50" rx="3" fill="#8b5e3c" />
    `;
  } else {
    shapes = `
      <rect x="385" y="86" width="160" height="120" rx="12" transform="rotate(-8 465 146)" fill="#232527" stroke="${accent}" stroke-width="3" />
      <circle cx="465" cy="146" r="32" fill="${accent}" fill-opacity="0.8" />
      <polygon points="455,130 486,146 455,162" fill="#ffffff" />
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.42" />
        <stop offset="55%" stop-color="#191b1d" stop-opacity="1" />
        <stop offset="100%" stop-color="#111214" stop-opacity="1" />
      </linearGradient>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="640" height="360" fill="#111214" />
    <rect width="640" height="360" fill="url(#bg)" />
    <rect width="640" height="360" fill="url(#grid)" />
    <circle cx="${470 + shiftX}" cy="${140 + shiftY}" r="145" fill="${accent}" fill-opacity="0.16" />
    <g>${shapes}</g>
    <rect x="28" y="26" width="110" height="28" rx="6" fill="#111214" fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.16" />
    <text x="83" y="45" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${accent}">${escapeXml(genre.toUpperCase())}</text>
    <rect x="0" y="255" width="640" height="105" fill="#111214" fill-opacity="0.82" />
    <text x="28" y="308" font-family="system-ui, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${escapeXml(title)}</text>
    <text x="28" y="336" font-family="system-ui, sans-serif" font-size="14" font-weight="600" fill="#bdbebf">Robloxx 3D Experience</text>
  </svg>`;

  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  svgCache.set(thumbnailUrl, uri);
  return uri;
}

export async function compressImageFileToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image format.'));
    el.src = dataUrl;
  });

  const targetW = 320;
  const targetH = 180;
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image processor.');
  }

  // Cover crop to 16:9
  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  let out = canvas.toDataURL('image/jpeg', 0.72);
  if (out.length > 48000) {
    out = canvas.toDataURL('image/jpeg', 0.5);
  }
  if (out.length > 75000) {
    canvas.width = 240;
    canvas.height = 135;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 240, 135);
    out = canvas.toDataURL('image/jpeg', 0.55);
  }
  return out;
}
