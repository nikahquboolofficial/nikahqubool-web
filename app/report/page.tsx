"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  Lock,
  RefreshCw,
  Download,
  Phone,
  MessageCircle,
  Check,
  Search,
  X,
  BadgeCheck,
  Crown,
  MapPin,
  Clock,
  LogOut,
} from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/imageUtils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.nikahqubool.in/api";

interface FounderUser {
  userId: number;
  fullName: string;
  mobileNumber: string;
  gender: string;
  isCompleted: boolean;
  isVerified: boolean;
  isPaid: boolean;
  photoUrl: string;
  profileCity: string;
  profileState: string;
  ipCity: string;
  ipState: string;
  ipCountry: string;
  source: string;
  createdAtIst: string;
  isToday: boolean;
  isLast7Days: boolean;
  isCalled: boolean;
  callRemark: string;
}

interface ReportData {
  generatedAtIst: string;
  summary: {
    totalUsers: number;
    completedUsers: number;
    incompleteUsers: number;
    maleCompleted: number;
    femaleCompleted: number;
    todayUsers: number;
    verifiedUsers: number;
    paidVipUsers: number;
    todayRevenue: number;
    monthRevenue: number;
  };
  cities: { city: string; count: number }[];
  users: FounderUser[];
}

export default function FounderReportPage() {
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", ""]);
  const [activePin, setActivePin] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<ReportData | null>(null);

  // Filters
  const [tab, setTab] = useState<"all" | "complete" | "incomplete" | "verified" | "uncalled">("all");
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d">("all");
  const [query, setQuery] = useState<string>("");

  // Inline Call Note drafts & saving state
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  // Full-Size Photo Lightbox Popup
  const [lightboxUser, setLightboxUser] = useState<FounderUser | null>(null);

  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const fetchReport = async (pinToUse: string) => {
    setLoading(true);
    setPinError("");
    try {
      const res = await fetch(`${API_BASE}/FounderReport/overview`, {
        headers: { "X-Founder-Pin": pinToUse },
        cache: "no-store",
      });
      if (res.status === 401) {
        setPinError("Galat PIN! Dubara try karein.");
        setPinDigits(["", "", "", ""]);
        setTimeout(() => inputRefs[0].current?.focus(), 40);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setPinError(json?.message || "Report load nahi ho paayi.");
        return;
      }
      setActivePin(pinToUse);
      setData(json as ReportData);
      const drafts: Record<number, string> = {};
      for (const u of json.users || []) {
        drafts[u.userId] = u.callRemark || "";
      }
      setNoteDrafts(drafts);
    } catch {
      setPinError("Network error. Internet check karein.");
    } finally {
      setLoading(false);
    }
  };

  const handlePinInput = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 1);
    const next = [...pinDigits];
    next[idx] = clean;
    setPinDigits(next);
    setPinError("");
    if (clean && idx < 3) {
      inputRefs[idx + 1].current?.focus();
    }
    if (next.every((d) => d.length === 1)) {
      fetchReport(next.join(""));
    }
  };

  const handlePinKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !pinDigits[idx] && idx > 0) {
      inputRefs[idx - 1].current?.focus();
    }
  };

  const handleLock = () => {
    setData(null);
    setActivePin("");
    setPinDigits(["", "", "", ""]);
    setLightboxUser(null);
    setTimeout(() => inputRefs[0].current?.focus(), 50);
  };

  const updateCallState = async (userId: number, isCalled: boolean, remark?: string) => {
    if (!activePin) return;
    setSavingId(userId);
    try {
      const res = await fetch(`${API_BASE}/FounderReport/mark-call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Founder-Pin": activePin,
        },
        body: JSON.stringify({
          userId,
          isCalled,
          remark: remark ?? noteDrafts[userId] ?? "",
        }),
      });
      if (res.ok) {
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            users: prev.users.map((u) =>
              u.userId === userId
                ? { ...u, isCalled, callRemark: remark ?? noteDrafts[userId] ?? u.callRemark }
                : u
            ),
          };
        });
      }
    } finally {
      setSavingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.users.filter((u) => {
      if (tab === "complete" && !u.isCompleted) return false;
      if (tab === "incomplete" && u.isCompleted) return false;
      if (tab === "verified" && !u.isVerified) return false;
      if (tab === "uncalled" && u.isCalled) return false;
      if (dateFilter === "today" && !u.isToday) return false;
      if (dateFilter === "7d" && !u.isLast7Days) return false;
      if (cityFilter !== "all") {
        const cf = cityFilter.toLowerCase();
        if (
          !(
            u.profileCity.toLowerCase().includes(cf) ||
            u.ipCity.toLowerCase().includes(cf)
          )
        ) {
          return false;
        }
      }
      if (q) {
        const hay = `${u.userId} ${u.fullName} ${u.mobileNumber} ${u.profileCity} ${u.profileState} ${u.ipCity} ${u.ipCountry}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, tab, cityFilter, dateFilter, query]);

  const exportCsv = () => {
    if (!filteredUsers.length) return;
    const header = ["ID", "Name", "Mobile", "Gender", "Status", "Verified", "VIP", "ProfileCity", "IPCity", "Source", "RegisteredIST", "Called", "Note"];
    const rows = filteredUsers.map((u) => [
      u.userId,
      `"${(u.fullName || "").replace(/"/g, '""')}"`,
      `"${u.mobileNumber}"`,
      u.gender,
      u.isCompleted ? "Complete" : "Incomplete",
      u.isVerified ? "Yes" : "No",
      u.isPaid ? "Yes" : "No",
      `"${[u.profileCity, u.profileState].filter(Boolean).join(", ")}"`,
      `"${[u.ipCity, u.ipState, u.ipCountry].filter(Boolean).join(", ")}"`,
      u.source,
      `"${u.createdAtIst}"`,
      u.isCalled ? "Yes" : "No",
      `"${(u.callRemark || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NikahQubool_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // === PIN LOCK SCREEN ===
  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-[#FFF5F8] via-slate-50 to-[#FFF1F5]">
        <div className="w-full max-w-[360px] bg-white rounded-[26px] p-7 shadow-xl border border-rose-200/80 text-center">
          <div className="w-14 h-14 mx-auto mb-3.5 rounded-2xl bg-gradient-to-br from-[#D91B5C] to-[#BE123C] text-white flex items-center justify-center shadow-lg shadow-rose-500/25">
            <Lock size={25} />
          </div>
          <h1 className="text-[19px] font-black text-slate-900 tracking-tight">
            Nikah Qubool Reports
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Enter 4-digit Founder PIN to view live registrations
          </p>

          <div className="flex justify-center gap-3 mt-5 mb-2">
            {pinDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={inputRefs[idx]}
                type="password"
                inputMode="numeric"
                maxLength={1}
                autoFocus={idx === 0}
                value={digit}
                onChange={(e) => handlePinInput(idx, e.target.value)}
                onKeyDown={(e) => handlePinKeyDown(idx, e)}
                className="w-[54px] h-[58px] rounded-[15px] border-2 border-slate-200 bg-slate-50 focus:border-[#D91B5C] focus:bg-white focus:ring-4 focus:ring-rose-500/15 text-center text-2xl font-black text-slate-900 outline-none transition-all"
              />
            ))}
          </div>

          <div className="min-h-[20px] text-xs font-bold text-rose-600 mb-2">
            {pinError}
          </div>

          <button
            type="button"
            disabled={loading || pinDigits.some((d) => !d)}
            onClick={() => fetchReport(pinDigits.join(""))}
            className="w-full h-11 rounded-[13px] bg-gradient-to-r from-[#D91B5C] to-[#BE123C] text-white text-sm font-extrabold shadow-md shadow-rose-500/25 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Verifying PIN..." : "Unlock Live Report →"}
          </button>
        </div>
      </div>
    );
  }

  const s = data.summary;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-14">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5 space-y-3">
        {/* HEADER */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              📊 Nikah Qubool — Live Report
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
              Updated {data.generatedAtIst} IST • Showing {filteredUsers.length} of {s.totalUsers}
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} /> CSV
            </button>
            <button
              type="button"
              onClick={() => fetchReport(activePin)}
              disabled={loading}
              className="h-9 px-3 rounded-xl bg-[#D91B5C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLock}
              title="Lock"
              className="h-9 px-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold inline-flex items-center cursor-pointer"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>

        {/* 6 KPI CARDS (2-col Mobile, 6-col Desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Total Users</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{s.totalUsers}</div>
            <div className="text-[11px] font-bold text-[#D91B5C]">+{s.todayUsers} Today</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Complete</div>
            <div className="text-2xl font-black text-emerald-700 mt-0.5">{s.completedUsers}</div>
            <div className="text-[11px] font-bold text-slate-500">{s.maleCompleted}M • {s.femaleCompleted}F</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Incomplete</div>
            <div className="text-2xl font-black text-amber-600 mt-0.5">{s.incompleteUsers}</div>
            <div className="text-[11px] font-bold text-amber-700">Call Leads</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Verified ✓</div>
            <div className="text-2xl font-black text-sky-600 mt-0.5">{s.verifiedUsers}</div>
            <div className="text-[11px] font-bold text-slate-500">Blue Tick</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Paid VIP</div>
            <div className="text-2xl font-black text-purple-700 mt-0.5">{s.paidVipUsers}</div>
            <div className="text-[11px] font-bold text-slate-500">Active Plan</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase">Revenue</div>
            <div className="text-2xl font-black text-emerald-600 mt-0.5">₹{Math.round(s.monthRevenue)}</div>
            <div className="text-[11px] font-bold text-slate-500">₹{Math.round(s.todayRevenue)} Today</div>
          </div>
        </div>

        {/* CITY-WISE BREAKDOWN STRIP */}
        {data.cities.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-extrabold text-slate-500 shrink-0 px-1 inline-flex items-center gap-1">
              <MapPin size={12} /> Cities:
            </span>
            <button
              type="button"
              onClick={() => setCityFilter("all")}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer ${
                cityFilter === "all"
                  ? "bg-[#D91B5C] text-white border-[#D91B5C]"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              All ({s.totalUsers})
            </button>
            {data.cities.map((c) => (
              <button
                key={c.city}
                type="button"
                onClick={() => setCityFilter(c.city)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer ${
                  cityFilter === c.city
                    ? "bg-[#D91B5C] text-white border-[#D91B5C]"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {c.city} ({c.count})
              </button>
            ))}
          </div>
        )}

        {/* FILTER TABS + SEARCH + DATE */}
        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: `All (${s.totalUsers})` },
              { id: "complete", label: `Complete (${s.completedUsers})` },
              { id: "incomplete", label: `Incomplete (${s.incompleteUsers})` },
              { id: "verified", label: `Verified (${s.verifiedUsers})` },
              { id: "uncalled", label: "Not Called" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as any)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${
                  tab === item.id
                    ? "bg-[#D91B5C] text-white border-[#D91B5C]"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, mobile, city..."
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#D91B5C] text-xs font-medium outline-none"
              />
            </div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
            </select>
          </div>
        </div>

        {/* USER LIST CARDS */}
        <div className="space-y-2.5">
          {filteredUsers.map((u) => {
            const resolvedPhoto = u.photoUrl ? getOptimizedImageUrl(u.photoUrl) : "";
            const clean10 = u.mobileNumber.replace(/\D/g, "").slice(-10);
            const profLoc = [u.profileCity, u.profileState].filter(Boolean).join(", ") || "—";
            const ipLoc = [u.ipCity, u.ipState || u.ipCountry].filter(Boolean).join(", ") || "—";

            return (
              <div
                key={u.userId}
                className={`rounded-2xl border p-3 sm:p-3.5 space-y-2.5 transition-colors ${
                  u.isCalled
                    ? "bg-emerald-50/35 border-emerald-200"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Small Clickable Photo Thumbnail -> Opens Full-Size Popup */}
                  <button
                    type="button"
                    onClick={() => resolvedPhoto && setLightboxUser(u)}
                    className={`w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 flex items-center justify-center font-black text-base ${
                      resolvedPhoto
                        ? "border-rose-200 cursor-pointer hover:scale-105 transition-transform shadow-xs"
                        : u.isCompleted
                        ? "bg-gradient-to-br from-[#D91B5C] to-[#FB7185] text-white border-rose-100 cursor-default"
                        : "bg-slate-200 text-slate-500 border-slate-200 cursor-default"
                    }`}
                    title={resolvedPhoto ? "Tap to view full photo" : "No photo uploaded"}
                  >
                    {resolvedPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvedPhoto}
                        alt={u.fullName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : u.isCompleted ? (
                      u.fullName.charAt(0).toUpperCase()
                    ) : (
                      "?"
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[13.5px] font-extrabold text-slate-900 truncate">
                        #{u.userId} • {u.fullName}
                      </span>
                      {u.isVerified && <BadgeCheck size={15} className="text-sky-600 shrink-0" />}
                      {u.isPaid && <Crown size={14} className="text-amber-500 shrink-0" />}
                    </div>
                    <div className="text-xs font-bold text-slate-700 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>📱 {u.mobileNumber}</span>
                      <span className="text-[11px] font-medium text-slate-400 inline-flex items-center gap-0.5">
                        <Clock size={11} /> {u.createdAtIst}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      📍 Profile: <b className="text-slate-700">{profLoc}</b> • IP:{" "}
                      <b className="text-slate-700">{ipLoc}</b>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                          u.isCompleted
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {u.isCompleted ? "✓ Complete" : "⏳ Incomplete"}
                      </span>
                      {u.isVerified && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          Blue Tick
                        </span>
                      )}
                      {u.isPaid && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          👑 VIP
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {u.gender} • {u.source}
                      </span>
                      {resolvedPhoto && (
                        <button
                          type="button"
                          onClick={() => setLightboxUser(u)}
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 text-[#D91B5C] border border-rose-200 cursor-pointer"
                        >
                          🖼 View Photo
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 1-Tap Call / WhatsApp / Mark Called */}
                <div className="grid grid-cols-3 gap-1.5">
                  <a
                    href={`tel:${u.mobileNumber}`}
                    className="h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <Phone size={13} /> Call
                  </a>
                  <a
                    href={`https://wa.me/91${clean10}`}
                    target="_blank"
                    rel="noreferrer"
                    className="h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                  <button
                    type="button"
                    disabled={savingId === u.userId}
                    onClick={() => updateCallState(u.userId, !u.isCalled)}
                    className={`h-9 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 border cursor-pointer ${
                      u.isCalled
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    <Check size={13} /> {u.isCalled ? "Called ✓" : "Mark Called"}
                  </button>
                </div>

                {/* Inline Call Note */}
                <div className="flex gap-1.5">
                  <input
                    value={noteDrafts[u.userId] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [u.userId]: e.target.value }))
                    }
                    placeholder="Add call note / follow-up..."
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#D91B5C] text-xs outline-none"
                  />
                  <button
                    type="button"
                    disabled={savingId === u.userId}
                    onClick={() => updateCallState(u.userId, true, noteDrafts[u.userId] ?? "")}
                    className="h-8 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {savingId === u.userId ? "..." : "Save"}
                  </button>
                </div>
              </div>
            );
          })}

          {filteredUsers.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-500">
              No registrations match this filter.
            </div>
          )}
        </div>
      </div>

      {/* FULL-SIZE PHOTO LIGHTBOX POPUP */}
      {lightboxUser && (
        <div
          onClick={() => setLightboxUser(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxUser(null)}
              aria-label="Close"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
            >
              <X size={18} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getOptimizedImageUrl(lightboxUser.photoUrl)}
              alt={lightboxUser.fullName}
              className="w-full max-h-[72vh] object-contain bg-slate-950"
            />
            <div className="p-3.5 bg-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  #{lightboxUser.userId} • {lightboxUser.fullName}
                </div>
                <div className="text-xs text-slate-500 font-semibold">
                  {lightboxUser.mobileNumber} • {lightboxUser.profileCity || lightboxUser.ipCity || "—"}
                </div>
              </div>
              <a
                href={`tel:${lightboxUser.mobileNumber}`}
                className="px-3 py-1.5 rounded-xl bg-[#D91B5C] text-white text-xs font-extrabold shrink-0"
              >
                📞 Call
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
