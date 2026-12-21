"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check } from 'lucide-react';
import { ALLOWED_COUNTRIES, CountryOption } from '@/lib/countriesData';

interface CountryCodePickerProps {
  selected: CountryOption;
  onSelect: (country: CountryOption) => void;
  disabled?: boolean;
  compact?: boolean;
}

export default function CountryCodePicker({
  selected,
  onSelect,
  disabled = false,
  compact = false,
}: CountryCodePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => searchRef.current?.focus(), 60);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALLOWED_COUNTRIES;
    return ALLOWED_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.iso2.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={`flex items-center gap-1.5 shrink-0 bg-slate-50 hover:bg-rose-50/60 border-r border-slate-200 transition-colors cursor-pointer select-none ${
          compact ? 'px-2.5 py-2.5 text-xs' : 'px-3.5 py-3.5 text-sm'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        aria-label="Select country code"
      >
        <span className="text-lg leading-none" role="img" aria-label={selected.name}>
          {selected.flag}
        </span>
        <span className="font-extrabold text-slate-800 tracking-tight">{selected.dialCode}</span>
        <ChevronDown size={14} className="text-slate-400" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold text-slate-900">Select Country Code</h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {ALLOWED_COUNTRIES.length} countries supported worldwide
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Search Input */}
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search country name or code (e.g. UAE, +44, US)..."
                  className="w-full pl-9 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#E21E5B] text-slate-900 placeholder:text-slate-400 font-medium"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Country List */}
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100/80">
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-xs font-semibold text-slate-400">
                  No matching supported country found
                </div>
              ) : (
                filtered.map((c) => {
                  const isSel = c.iso2 === selected.iso2;
                  return (
                    <button
                      key={c.iso2}
                      type="button"
                      onClick={() => {
                        onSelect(c);
                        setOpen(false);
                      }}
                      className={`w-full px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSel ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl leading-none shrink-0" role="img" aria-label={c.name}>
                          {c.flag}
                        </span>
                        <div className="min-w-0">
                          <div className={`text-sm truncate ${isSel ? 'font-extrabold text-[#E21E5B]' : 'font-semibold text-slate-800'}`}>
                            {c.name}
                          </div>
                          <div className="text-[11px] font-medium text-slate-400">{c.iso2}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-sm font-extrabold ${isSel ? 'text-[#E21E5B]' : 'text-slate-600'}`}>
                          {c.dialCode}
                        </span>
                        {isSel && <Check size={16} className="text-[#E21E5B]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
