'use client';

import React, { useEffect, useMemo, useRef } from 'react';

const ITEM_HEIGHT = 42;
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface DobWheelPickerProps {
  day: string;          // '01'..'31'
  month: string;        // '01'..'12'
  year: string;         // '1950'..'2008'
  years: string[];      // descending eligible years (newest eligible first)
  onChange: (next: { day: string; month: string; year: string }) => void;
}

interface WheelColumnProps {
  items: { value: string; label: string }[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

function WheelColumn({ items, selectedValue, onSelect }: WheelColumnProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef<boolean>(false);

  const selectedIndex = useMemo(() => {
    const idx = items.findIndex((it) => it.value === selectedValue);
    return idx >= 0 ? idx : 0;
  }, [items, selectedValue]);

  // Sync scroll position when selectedValue or items list changes externally
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      isProgrammaticRef.current = true;
      el.scrollTop = targetTop;
      requestAnimationFrame(() => {
        isProgrammaticRef.current = false;
      });
    }
  }, [selectedIndex, items.length]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleScroll = () => {
    if (isProgrammaticRef.current) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = scrollerRef.current;
      if (!el) return;
      const idx = Math.max(
        0,
        Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
      );
      const nextVal = items[idx]?.value;
      if (nextVal && nextVal !== selectedValue) {
        onSelect(nextVal);
      }
    });
  };

  return (
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      className="h-[210px] overflow-y-scroll no-scrollbar snap-y snap-mandatory py-[84px] scroll-smooth"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      {items.map((item, idx) => {
        const isCenter = idx === selectedIndex;
        const isNear = Math.abs(idx - selectedIndex) === 1;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              const el = scrollerRef.current;
              if (el) {
                el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
              }
              if (item.value !== selectedValue) {
                onSelect(item.value);
              }
            }}
            className={`w-full h-[42px] flex items-center justify-center snap-center select-none cursor-pointer transition-all duration-150 ${
              isCenter
                ? 'text-[#E21E5B] text-[18px] font-extrabold scale-[1.04] opacity-100'
                : isNear
                  ? 'text-slate-500 text-[15px] font-semibold scale-[0.96] opacity-80'
                  : 'text-slate-400 text-[14.5px] font-medium scale-[0.92] opacity-50'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export default function DobWheelPicker({
  day,
  month,
  year,
  years,
  onChange,
}: DobWheelPickerProps) {
  const numYear = Number(year) || Number(years[0]) || 2000;
  const numMonth = Math.max(1, Math.min(12, Number(month) || 1));
  const maxDays = new Date(numYear, numMonth, 0).getDate();
  const safeDayNum = Math.max(1, Math.min(maxDays, Number(day) || 1));
  const safeDay = String(safeDayNum).padStart(2, '0');
  const safeMonth = String(numMonth).padStart(2, '0');
  const safeYear = years.includes(year) ? year : (years[0] || '2000');

  // Calculate live age
  const liveAge = useMemo(() => {
    const today = new Date();
    let age = today.getFullYear() - Number(safeYear);
    const md = today.getMonth() - (numMonth - 1);
    if (md < 0 || (md === 0 && today.getDate() < safeDayNum)) age--;
    return Math.max(0, age);
  }, [safeYear, numMonth, safeDayNum]);

  const dayItems = useMemo(
    () =>
      Array.from({ length: maxDays }, (_, i) => {
        const v = String(i + 1).padStart(2, '0');
        return { value: v, label: v };
      }),
    [maxDays]
  );

  const monthItems = useMemo(
    () =>
      FULL_MONTHS.map((name, i) => ({
        value: String(i + 1).padStart(2, '0'),
        label: name,
      })),
    []
  );

  const yearItems = useMemo(
    () => years.map((yr) => ({ value: yr, label: yr })),
    [years]
  );

  const emit = (nextD: string, nextM: string, nextY: string) => {
    const mDays = new Date(Number(nextY) || 2000, Number(nextM) || 1, 0).getDate();
    const clampedD = String(Math.min(Number(nextD) || 1, mDays)).padStart(2, '0');
    onChange({ day: clampedD, month: nextM, year: nextY });
  };

  return (
    <div className="space-y-3">
      {/* Live Selected Date + Age Summary Strip */}
      <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
        <div>
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
            Date of Birth
          </span>
          <span className="text-[15.5px] font-extrabold text-slate-900 tracking-tight">
            {safeDay} {FULL_MONTHS[numMonth - 1]} {safeYear}
          </span>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-extrabold">
          {liveAge} yrs
        </span>
      </div>

      {/* Column Labels */}
      <div className="grid grid-cols-[0.85fr_1.35fr_1fr] text-center text-[10px] font-extrabold uppercase tracking-widest text-slate-400 px-2 pt-1">
        <span>Day</span>
        <span>Month</span>
        <span>Year</span>
      </div>

      {/* DESIGN 2: Pure White Rose Hairline Wheel (Zero Clutter) */}
      <div className="relative bg-white rounded-2xl border border-slate-100 px-2 py-1 overflow-hidden select-none">
        {/* Two crisp thin rose hairlines framing the center row */}
        <div
          className="pointer-events-none absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[44px] z-[1]"
          style={{
            borderTop: '1.8px solid rgba(226, 30, 91, 0.45)',
            borderBottom: '1.8px solid rgba(226, 30, 91, 0.45)',
          }}
        />

        {/* Smooth top & bottom white fade masks */}
        <div
          className="pointer-events-none absolute top-0 left-0 right-0 h-[74px] z-[4]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[74px] z-[4]"
          style={{
            background:
              'linear-gradient(0deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0) 100%)',
          }}
        />

        {/* 3 Silky Center-Snap Columns */}
        <div className="relative z-[2] grid grid-cols-[0.85fr_1.35fr_1fr]">
          <WheelColumn
            items={dayItems}
            selectedValue={safeDay}
            onSelect={(v) => emit(v, safeMonth, safeYear)}
          />
          <WheelColumn
            items={monthItems}
            selectedValue={safeMonth}
            onSelect={(v) => emit(safeDay, v, safeYear)}
          />
          <WheelColumn
            items={yearItems}
            selectedValue={safeYear}
            onSelect={(v) => emit(safeDay, safeMonth, v)}
          />
        </div>
      </div>
    </div>
  );
}
