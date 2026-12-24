// lib/utils/ageHeightRules.ts
// Central utility for age & height rules (mirrors Flutter logic)
export const MIN_MALE_AGE = 21;
export const MIN_FEMALE_AGE = 18;

// Filter‑specific limits (viewer searches opposite gender)
export const filterMinAge = (viewerGender: 'male' | 'female'): number =>
  viewerGender === 'male' ? 18 : 21;
export const filterMaxAge = (viewerGender: 'male' | 'female'): number =>
  viewerGender === 'male' ? 70 : 80;

// Exact standardized Height labels (Below 4ft 6in → Above 6ft 2in, zero duplicates)
export const generateHeightLabels = (): string[] => [
  'Below 4ft 6in',
  '4ft 6in',
  '4ft 7in',
  '4ft 8in',
  '4ft 9in',
  '4ft 10in',
  '4ft 11in',
  '5ft',
  '5ft 1in',
  '5ft 2in',
  '5ft 3in',
  '5ft 4in',
  '5ft 5in',
  '5ft 6in',
  '5ft 7in',
  '5ft 8in',
  '5ft 9in',
  '5ft 10in',
  '5ft 11in',
  '6ft',
  '6ft 1in',
  '6ft 2in',
  'Above 6ft 2in',
];

// Convert "5ft 7in", "5ft", "Below 4ft 6in", "Above 6ft 2in", or legacy "5'7\"" → centimeters
export const labelToCm = (label: string): number => {
  const s = (label || '').trim().toLowerCase();
  if (s.startsWith('below')) return 134;
  if (s.startsWith('above')) return 191;
  const ftInMatch = s.match(/(\d+)\s*(?:ft|')\s*(\d+)?\s*(?:in|")?/);
  if (!ftInMatch) return 0;
  const ft = parseInt(ftInMatch[1], 10);
  const inch = ftInMatch[2] ? parseInt(ftInMatch[2], 10) : 0;
  return Math.round(ft * 30.48 + inch * 2.54);
};

export const MIN_HEIGHT_CM = 134;
export const MAX_HEIGHT_CM = 191;

// For UI that uses decimal feet values
export const MIN_HEIGHT_FT = 4 + 1 / 12; // 4.0833… ft
export const MAX_HEIGHT_FT = 7; // 7 ft
