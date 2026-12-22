"use client";

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Download,
  Printer,
  Plus,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  Palette,
  Type,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

interface BiodataField {
  id: string;
  label: string;
  value: string;
  visible: boolean;
}

interface BiodataSection {
  id: string;
  title: string;
  fields: BiodataField[];
}

type TemplateId = 'mughal-gold' | 'emerald-nikah' | 'rose-velvet' | 'navy-classic';
type FontStyleId = 'serif' | 'sans' | 'georgia' | 'classic';
type BismillahStyle = 'arabic' | 'english' | 'none';

const TEMPLATES: Record<
  TemplateId,
  { name: string; bg: string; defaultAccent: string; secondary: string; border: string; text: string }
> = {
  'mughal-gold': {
    name: 'Royal Mughal Gold',
    bg: '#FCF9F2',
    defaultAccent: '#065F46',
    secondary: '#B8860B',
    border: '#C8A24A',
    text: '#1E293B',
  },
  'emerald-nikah': {
    name: 'Emerald Nikah',
    bg: '#F4FBF7',
    defaultAccent: '#064E3B',
    secondary: '#C59B27',
    border: '#0F766E',
    text: '#0F172A',
  },
  'rose-velvet': {
    name: 'Rose Velvet',
    bg: '#FFF8FA',
    defaultAccent: '#B31E6F',
    secondary: '#1B3159',
    border: '#D977A3',
    text: '#1E293B',
  },
  'navy-classic': {
    name: 'Royal Navy Classic',
    bg: '#FFFFFF',
    defaultAccent: '#1B3159',
    secondary: '#B8860B',
    border: '#1B3159',
    text: '#0F172A',
  },
};

const COLOR_SWATCHES = [
  { label: 'Emerald', hex: '#065F46' },
  { label: 'Berry Rose', hex: '#B31E6F' },
  { label: 'Royal Navy', hex: '#1B3159' },
  { label: 'Maroon', hex: '#881337' },
  { label: 'Antique Gold', hex: '#92620A' },
  { label: 'Charcoal', hex: '#1E293B' },
];

const FONT_STYLES: Record<FontStyleId, { label: string; cssFamily: string; canvasFont: string }> = {
  serif: { label: 'Royal Serif', cssFamily: 'Georgia, "Times New Roman", serif', canvasFont: 'Georgia, serif' },
  sans: { label: 'Modern Sans', cssFamily: 'system-ui, -apple-system, sans-serif', canvasFont: 'Arial, sans-serif' },
  georgia: { label: 'Editorial Classic', cssFamily: '"Palatino Linotype", Georgia, serif', canvasFont: '"Palatino Linotype", serif' },
  classic: { label: 'Clean Elegant', cssFamily: '"Trebuchet MS", system-ui, sans-serif', canvasFont: '"Trebuchet MS", sans-serif' },
};

const INITIAL_SECTIONS: BiodataSection[] = [
  {
    id: 'personal',
    title: 'Personal Details',
    fields: [
      { id: 'dob', label: 'Date of Birth / Age', value: '14 March 1999 (27 Years)', visible: true },
      { id: 'height', label: 'Height', value: '5 ft 6 in', visible: true },
      { id: 'marital', label: 'Marital Status', value: 'Never Married', visible: true },
      { id: 'sect', label: 'Sect & Maslak', value: 'Sunni (Hanafi)', visible: true },
      { id: 'caste', label: 'Biradari / Caste', value: 'Syed / Sheikh', visible: true },
      { id: 'tongue', label: 'Mother Tongue', value: 'Urdu / Hindi', visible: true },
      { id: 'namaz', label: 'Religious Practice', value: 'Regular Namazi & Practicing', visible: true },
    ],
  },
  {
    id: 'education',
    title: 'Education & Career',
    fields: [
      { id: 'edu', label: 'Highest Qualification', value: 'B.Tech / MBA', visible: true },
      { id: 'occ', label: 'Occupation / Role', value: 'Software Engineer', visible: true },
      { id: 'work', label: 'Working City', value: 'Delhi NCR / Noida', visible: true },
      { id: 'income', label: 'Annual Income', value: '12 – 15 LPA', visible: true },
    ],
  },
  {
    id: 'family',
    title: 'Family Details',
    fields: [
      { id: 'father', label: "Father's Name & Occupation", value: 'Mr. Abdul Rahman (Business)', visible: true },
      { id: 'mother', label: "Mother's Name & Occupation", value: 'Mrs. Ayesha Begum (Homemaker)', visible: true },
      { id: 'siblings', label: 'Siblings', value: '1 Elder Brother (Married), 1 Younger Sister', visible: true },
      { id: 'native', label: 'Native Place / Residence', value: 'Bareilly, Uttar Pradesh', visible: true },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Details',
    fields: [
      { id: 'contactName', label: 'Contact Person', value: 'Father / Guardian', visible: true },
      { id: 'phone', label: 'Mobile / WhatsApp', value: '+91 98XXX XXXXX', visible: true },
      { id: 'address', label: 'Residential Area', value: 'Civil Lines, Bareilly, UP', visible: true },
    ],
  },
];

export default function BiodataMakerClient() {
  const [fullName, setFullName] = useState('Mohammed Ayaan Khan');
  const [subtitle, setSubtitle] = useState('MARRIAGE BIODATA');
  const [templateId, setTemplateId] = useState<TemplateId>('mughal-gold');
  const [accentColor, setAccentColor] = useState<string>(TEMPLATES['mughal-gold'].defaultAccent);
  const [fontStyle, setFontStyle] = useState<FontStyleId>('serif');
  const [bismillahStyle, setBismillahStyle] = useState<BismillahStyle>('arabic');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [showPhoto, setShowPhoto] = useState<boolean>(true);
  const [photoShape, setPhotoShape] = useState<'circle' | 'rounded'>('rounded');
  const [sections, setSections] = useState<BiodataSection[]>(INITIAL_SECTIONS);
  const [downloading, setDownloading] = useState(false);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tpl = TEMPLATES[templateId];
  const fontCfg = FONT_STYLES[fontStyle];

  const handleSelectTemplate = (id: TemplateId) => {
    setTemplateId(id);
    setAccentColor(TEMPLATES[id].defaultAccent);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setShowPhoto(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateField = (sectionId: string, fieldId: string, key: 'label' | 'value' | 'visible', val: string | boolean) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id !== sectionId
          ? sec
          : {
              ...sec,
              fields: sec.fields.map((f) => (f.id === fieldId ? { ...f, [key]: val } : f)),
            }
      )
    );
  };

  const addCustomField = (sectionId: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id !== sectionId
          ? sec
          : {
              ...sec,
              fields: [
                ...sec.fields,
                { id: `custom_${Date.now()}`, label: 'Custom Field', value: 'Enter detail', visible: true },
              ],
            }
      )
    );
  };

  const removeField = (sectionId: string, fieldId: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id !== sectionId
          ? sec
          : { ...sec, fields: sec.fields.filter((f) => f.id !== fieldId) }
      )
    );
  };

  const resetAll = () => {
    setFullName('Mohammed Ayaan Khan');
    setSubtitle('MARRIAGE BIODATA');
    setTemplateId('mughal-gold');
    setAccentColor(TEMPLATES['mughal-gold'].defaultAccent);
    setFontStyle('serif');
    setBismillahStyle('arabic');
    setPhotoDataUrl(null);
    setSections(INITIAL_SECTIONS);
  };

  // High-Resolution A4 PNG Canvas Renderer (1240 x 1754 px — Crisp WhatsApp & Print Quality!)
  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Background
      ctx.fillStyle = tpl.bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Luxury Double Border Frame
      ctx.strokeStyle = tpl.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(44, 44, W - 88, H - 88);

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(62, 62, W - 124, H - 124);

      // Subtle corner accents
      const drawCorner = (x: number, y: number, sx: number, sy: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sx, sy);
        ctx.strokeStyle = tpl.secondary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 38);
        ctx.lineTo(0, 0);
        ctx.lineTo(38, 0);
        ctx.stroke();
        ctx.restore();
      };
      drawCorner(74, 74, 1, 1);
      drawCorner(W - 74, 74, -1, 1);
      drawCorner(74, H - 74, 1, -1);
      drawCorner(W - 74, H - 74, -1, -1);

      let y = 128;

      // 3. Bismillah Header
      if (bismillahStyle !== 'none') {
        ctx.fillStyle = tpl.secondary;
        ctx.textAlign = 'center';
        ctx.font = bismillahStyle === 'arabic' ? `700 34px ${fontCfg.canvasFont}` : `600 22px ${fontCfg.canvasFont}`;
        ctx.fillText(
          bismillahStyle === 'arabic' ? 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ' : 'Bismillahir Rahmanir Rahim',
          W / 2,
          y
        );
        y += 42;
      }

      // 4. Title Subtitle & Full Name
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'center';
      ctx.font = `700 20px ${fontCfg.canvasFont}`;
      ctx.fillText((subtitle || 'MARRIAGE BIODATA').toUpperCase(), W / 2, y);
      y += 52;

      ctx.fillStyle = tpl.text;
      ctx.font = `700 46px ${fontCfg.canvasFont}`;
      ctx.fillText(fullName || 'Your Full Name', W / 2, y);
      y += 26;

      // Ornamental divider line
      ctx.strokeStyle = tpl.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 220, y);
      ctx.lineTo(W / 2 + 220, y);
      ctx.stroke();
      y += 38;

      // 5. Optional Photo (top-right inside Personal section)
      const hasPhoto = Boolean(photoDataUrl && showPhoto);
      if (hasPhoto && photoDataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const pSize = 200;
            const px = W - 115 - pSize;
            const py = y + 10;
            ctx.save();
            ctx.beginPath();
            if (photoShape === 'circle') {
              ctx.arc(px + pSize / 2, py + pSize / 2, pSize / 2, 0, Math.PI * 2);
            } else {
              const r = 18;
              ctx.moveTo(px + r, py);
              ctx.lineTo(px + pSize - r, py);
              ctx.quadraticCurveTo(px + pSize, py, px + pSize, py + r);
              ctx.lineTo(px + pSize, py + pSize - r);
              ctx.quadraticCurveTo(px + pSize, py + pSize, px + pSize - r, py + pSize);
              ctx.lineTo(px + r, py + pSize);
              ctx.quadraticCurveTo(px, py + pSize, px, py + pSize - r);
              ctx.lineTo(px, py + r);
              ctx.quadraticCurveTo(px, py, px + r, py);
            }
            ctx.closePath();
            ctx.clip();

            // Cover crop
            const scale = Math.max(pSize / img.width, pSize / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, px + (pSize - dw) / 2, py + (pSize - dh) / 2, dw, dh);
            ctx.restore();

            // Gold border around photo
            ctx.strokeStyle = tpl.border;
            ctx.lineWidth = 4;
            ctx.beginPath();
            if (photoShape === 'circle') {
              ctx.arc(px + pSize / 2, py + pSize / 2, pSize / 2, 0, Math.PI * 2);
            } else {
              ctx.strokeRect(px, py, pSize, pSize);
            }
            ctx.stroke();
            resolve();
          };
          img.onerror = () => resolve();
          img.src = photoDataUrl;
        });
      }

      // 6. Sections & Fields
      const leftX = 115;
      const valueX = 430;
      const maxValWidthDefault = W - 115 - valueX;

      const wrapText = (text: string, maxW: number): string[] => {
        const words = String(text || '').split(' ');
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (ctx.measureText(test).width > maxW && cur) {
            lines.push(cur);
            cur = w;
          } else {
            cur = test;
          }
        }
        if (cur) lines.push(cur);
        return lines.length > 0 ? lines : ['—'];
      };

      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const sec = sections[sIdx];
        const visibleFields = sec.fields.filter((f) => f.visible && (f.label.trim() || f.value.trim()));
        if (visibleFields.length === 0) continue;

        if (y > H - 180) break;

        // Section Heading Pill
        ctx.textAlign = 'left';
        ctx.fillStyle = accentColor;
        ctx.font = `700 24px ${fontCfg.canvasFont}`;
        ctx.fillText(sec.title.toUpperCase(), leftX, y);
        y += 10;

        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(hasPhoto && sIdx === 0 ? W - 340 : W - 115, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        y += 32;

        for (const f of visibleFields) {
          if (y > H - 130) break;
          const maxW = hasPhoto && sIdx === 0 && y < 560 ? W - 340 - valueX : maxValWidthDefault;

          ctx.fillStyle = '#475569';
          ctx.font = `600 21px ${fontCfg.canvasFont}`;
          ctx.fillText(`${f.label}`, leftX, y);

          ctx.fillStyle = '#94A3B8';
          ctx.fillText(':', valueX - 24, y);

          ctx.fillStyle = tpl.text;
          ctx.font = `700 21px ${fontCfg.canvasFont}`;
          const wrapped = wrapText(f.value, Math.max(260, maxW));
          wrapped.forEach((ln, idx) => {
            ctx.fillText(ln, valueX, y + idx * 28);
          });
          y += wrapped.length * 28 + 12;
        }
        y += 18;
      }

      // 7. Clean Subtle Footer Brand Watermark
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = `600 17px system-ui, sans-serif`;
      ctx.fillText('Created Free on NikahQubool.in  •  Trusted Halal Muslim Matrimony', W / 2, H - 82);

      const url = canvas.toDataURL('image/png', 1.0);
      const a = document.createElement('a');
      const safeName = (fullName || 'Muslim_Biodata').replace(/[^a-z0-9]+/gi, '_');
      a.href = url;
      a.download = `${safeName}_NikahQubool_Biodata.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8FA] text-slate-900 pb-20 font-sans">
      {/* HERO HEADER */}
      <section className="bg-gradient-to-br from-[#140B14] via-[#2F0A1D] to-[#6B0E32] text-white py-10 sm:py-14 px-4 sm:px-6 border-b border-rose-950 print:hidden">
        <div className="max-w-6xl mx-auto text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 bg-white/10 text-amber-300 border border-white/20 px-3.5 py-1 rounded-full text-[11px] font-black tracking-widest uppercase">
            <Sparkles size={13} /> 100% Free &bull; No Watermark Fees &bull; Instant HD Download
          </span>
          <h1 className="text-2xl sm:text-4xl font-serif font-black tracking-tight">
            Free Islamic Marriage Biodata Maker
          </h1>
          <p className="text-xs sm:text-sm text-rose-100/90 max-w-2xl mx-auto">
            Apna royal Muslim Nikah biodata 2 minute me banayein — template, color, font style, Bismillah header aur photo privacy apne hisab se customize karein aur HD PNG / PDF download karein!
          </p>
        </div>
      </section>

      {/* MOBILE EDIT / PREVIEW SWITCHER */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-2.5 flex items-center gap-2 print:hidden">
        <button
          type="button"
          onClick={() => setMobileView('edit')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileView === 'edit' ? 'bg-[#E21E5B] text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          1. Customize Details
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileView === 'preview' ? 'bg-[#E21E5B] text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          2. Live Preview &amp; Download
        </button>
      </div>

      {/* MAIN BUILDER WORKSPACE */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: CUSTOMIZATION CONTROLS */}
          <div className={`lg:col-span-5 space-y-5 print:hidden ${mobileView === 'preview' ? 'hidden lg:block' : 'block'}`}>
            {/* 1. STYLE, TEMPLATE, COLOR & FONT */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Palette size={16} className="text-[#E21E5B]" />
                  <span>Design, Color &amp; Font Style</span>
                </h2>
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-[11px] font-bold text-slate-400 hover:text-[#E21E5B] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              </div>

              {/* Templates */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Template Style</span>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(TEMPLATES) as TemplateId[]).map((id) => {
                    const item = TEMPLATES[id];
                    const active = templateId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectTemplate(id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                          active ? 'border-[#E21E5B] bg-rose-50/60 ring-1 ring-[#E21E5B]' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full border shrink-0"
                          style={{ backgroundColor: item.defaultAccent, borderColor: item.border }}
                        />
                        <span className="text-xs font-bold text-slate-800 truncate">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Swatches + Custom Color Picker */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Accent Color</span>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() => setAccentColor(sw.hex)}
                      className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                        accentColor.toLowerCase() === sw.hex.toLowerCase()
                          ? 'scale-110 border-slate-900 ring-2 ring-rose-300'
                          : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <span>Custom</span>
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Font Style & Bismillah */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Type size={12} /> Font Style
                  </span>
                  <select
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value as FontStyleId)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:border-[#E21E5B]"
                  >
                    {(Object.keys(FONT_STYLES) as FontStyleId[]).map((k) => (
                      <option key={k} value={k}>
                        {FONT_STYLES[k].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Bismillah Header</span>
                  <select
                    value={bismillahStyle}
                    onChange={(e) => setBismillahStyle(e.target.value as BismillahStyle)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:border-[#E21E5B]"
                  >
                    <option value="arabic">Arabic (بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ)</option>
                    <option value="english">English (Bismillahir Rahmanir Rahim)</option>
                    <option value="none">Hide Header</option>
                  </select>
                </div>
              </div>

              {/* Optional Photo Upload + Parda Privacy Toggle */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Profile Photo (Optional — Parda Friendly)
                  </span>
                  {photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setShowPhoto((v) => !v)}
                      className="text-[11px] font-bold text-[#E21E5B] flex items-center gap-1 cursor-pointer"
                    >
                      {showPhoto ? <EyeOff size={12} /> : <Eye size={12} />}
                      <span>{showPhoto ? 'Hide Photo' : 'Show Photo'}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Upload size={14} />
                    <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo (Optional)'}</span>
                  </button>
                  {photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoShape((s) => (s === 'circle' ? 'rounded' : 'circle'))}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Frame: {photoShape === 'circle' ? 'Circle' : 'Rounded'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 2. NAME & HEADER */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <h2 className="text-sm font-black text-slate-900">Candidate Name &amp; Title</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter Full Name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-[#E21E5B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Document Heading</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="MARRIAGE BIODATA"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-[#E21E5B]"
                  />
                </div>
              </div>
            </div>

            {/* 3. DYNAMIC EDITABLE SECTIONS */}
            {sections.map((sec) => (
              <div key={sec.id} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">{sec.title}</h3>
                  <button
                    type="button"
                    onClick={() => addCustomField(sec.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#E21E5B] hover:underline cursor-pointer"
                  >
                    <Plus size={13} /> Add Field
                  </button>
                </div>

                <div className="space-y-2.5">
                  {sec.fields.map((f) => (
                    <div key={f.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={f.label}
                        onChange={(e) => updateField(sec.id, f.id, 'label', e.target.value)}
                        className="col-span-5 px-2.5 py-2 rounded-xl border border-slate-200 text-[11.5px] font-semibold text-slate-700 bg-slate-50/70 outline-none focus:border-[#E21E5B]"
                      />
                      <input
                        type="text"
                        value={f.value}
                        onChange={(e) => updateField(sec.id, f.id, 'value', e.target.value)}
                        className="col-span-6 px-2.5 py-2 rounded-xl border border-slate-200 text-[11.5px] font-bold text-slate-900 outline-none focus:border-[#E21E5B]"
                      />
                      <button
                        type="button"
                        onClick={() => removeField(sec.id, f.id)}
                        title="Remove Field"
                        className="col-span-1 flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: LIVE STICKY PREVIEW & DOWNLOAD */}
          <div className={`lg:col-span-7 lg:sticky lg:top-6 space-y-4 ${mobileView === 'edit' ? 'hidden lg:block' : 'block'}`}>
            {/* ACTION BAR */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={16} />
                <span>Live HD Preview Ready</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Printer size={14} />
                  <span>Save / Print PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={downloading}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#B31E6F] hover:brightness-105 text-white text-xs font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                >
                  <Download size={14} />
                  <span>{downloading ? 'Generating HD...' : 'Download HD Image (PNG)'}</span>
                </button>
              </div>
            </div>

            {/* LIVE BIODATA SHEET */}
            <div
              className="rounded-2xl shadow-xl border p-5 sm:p-8 transition-all"
              style={{
                backgroundColor: tpl.bg,
                borderColor: tpl.border,
                fontFamily: fontCfg.cssFamily,
                color: tpl.text,
              }}
            >
              <div
                className="border-2 p-5 sm:p-8 relative"
                style={{ borderColor: accentColor }}
              >
                {/* Header */}
                <div className="text-center space-y-1.5 pb-5 border-b" style={{ borderColor: `${tpl.border}80` }}>
                  {bismillahStyle !== 'none' && (
                    <p className="text-lg sm:text-2xl font-bold" style={{ color: tpl.secondary }}>
                      {bismillahStyle === 'arabic'
                        ? 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ'
                        : 'Bismillahir Rahmanir Rahim'}
                    </p>
                  )}
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.25em]" style={{ color: accentColor }}>
                    {subtitle || 'MARRIAGE BIODATA'}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: tpl.text }}>
                    {fullName || 'Your Full Name'}
                  </h2>
                </div>

                {/* Body */}
                <div className="mt-6 space-y-6">
                  {sections.map((sec, idx) => {
                    const visibleFields = sec.fields.filter((f) => f.visible && (f.label.trim() || f.value.trim()));
                    if (visibleFields.length === 0) return null;
                    return (
                      <div key={sec.id} className="space-y-2.5">
                        <h3
                          className="text-xs sm:text-sm font-black uppercase tracking-wider pb-1 border-b"
                          style={{ color: accentColor, borderColor: `${accentColor}30` }}
                        >
                          {sec.title}
                        </h3>

                        <div className="flex flex-col-reverse sm:flex-row gap-4 items-start">
                          <div className="flex-1 w-full space-y-2">
                            {visibleFields.map((f) => (
                              <div key={f.id} className="grid grid-cols-12 gap-2 text-xs sm:text-[13.5px]">
                                <span className="col-span-5 font-semibold text-slate-600">{f.label}</span>
                                <span className="col-span-7 font-bold" style={{ color: tpl.text }}>
                                  : &nbsp;{f.value}
                                </span>
                              </div>
                            ))}
                          </div>

                          {idx === 0 && photoDataUrl && showPhoto && (
                            <div
                              className={`w-28 h-28 sm:w-32 sm:h-32 shrink-0 overflow-hidden border-2 shadow-sm mx-auto sm:mx-0 ${
                                photoShape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                              }`}
                              style={{ borderColor: tpl.border }}
                            >
                              <img src={photoDataUrl} alt={fullName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtle Brand Footer */}
                <div className="mt-8 pt-4 border-t text-center text-[10.5px] font-semibold text-slate-400" style={{ borderColor: `${tpl.border}60` }}>
                  Created Free on NikahQubool.in &bull; Trusted Halal Muslim Matrimony
                </div>
              </div>
            </div>

            {/* VIRAL CONVERSION CARD */}
            <div className="bg-gradient-to-r from-[#1B3159] to-[#6B0E32] text-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
              <div className="space-y-1 text-center sm:text-left">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-amber-300">
                  <ShieldCheck size={13} /> 1 Month VIP Launch Offer — ₹0 Free!
                </span>
                <h3 className="text-base sm:text-lg font-black">
                  Biodata Ready? Ab Verified Muslim Rishte Dhoondhein!
                </h3>
                <p className="text-xs text-rose-100/85">
                  Direct verified Muslim families across India, UAE, Saudi, UK &amp; USA — full photo privacy lock, zero broker fees.
                </p>
              </div>
              <Link
                href="/login"
                className="px-6 py-3 rounded-full bg-white text-[#B31E6F] hover:bg-rose-50 font-extrabold text-xs uppercase tracking-wider shrink-0 flex items-center gap-1.5 shadow-lg transition"
              >
                <span>Register Free</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* SEO-RICH GUIDE & FAQ SECTION FOR GOOGLE #1 RANKING (PRINT HIDDEN) */}
        <section className="mt-12 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6 print:hidden">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900">
              Free Online Marriage Biodata Maker &amp; Muslim Shaadi Biodata Creator
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Looking for the best <strong>online biodata maker</strong> to create a clean, royal <strong>marriage biodata</strong> or <strong>Muslim shaadi biodata</strong> without logging in? Nikah Qubool&apos;s free <strong>marriage biodata creator</strong> lets boys, girls, and parents design a customized Nikah biodata with Arabic Bismillah calligraphy, custom colors, font styles, optional photo privacy, and instant HD PNG or PDF download for WhatsApp sharing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-black text-slate-900">No Login &amp; 100% Free Download</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Create unlimited marriage biodata formats for boy or girl without registration or hidden fees. Download crisp HD PNG or printable A4 PDF in 1 click.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-black text-slate-900">Custom Color, Font &amp; Fields</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Choose from Royal Mughal Gold, Emerald Nikah, Rose Velvet, or Navy Classic templates — edit every line, change fonts, pick any color, and add custom fields.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-black text-slate-900">100% Browser Privacy (Parda Safe)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your personal biodata details and optional photograph stay 100% private inside your own browser — nothing is uploaded or stored on any external server.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h3 className="text-base font-black text-slate-900">Frequently Asked Questions — Marriage Biodata Maker</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-1">
                <p className="font-bold text-slate-900">Kya is biodata maker ke liye login zaroori hai?</p>
                <p className="text-slate-600">Bilkul nahi! Yeh 100% public aur free tool hai — bina login kiye apna marriage biodata banayein aur turant HD PNG ya PDF download karein.</p>
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-1">
                <p className="font-bold text-slate-900">Kya ladke aur ladki dono ka shaadi biodata ban sakta hai?</p>
                <p className="text-slate-600">Haan! Aap naam, umar, education, sect/maslak, family details aur photo (ya bina photo parda mode) set karke dono ka biodata bana sakte hain.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
