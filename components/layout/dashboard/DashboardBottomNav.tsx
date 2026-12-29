"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Sparkles, Search, MessageCircle } from 'lucide-react';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { getStoredUserPhoto } from '@/lib/auth';

interface BottomNavProps {
  unreadCount?: number;
  unreadChatCount?: number;
  onOpenProfileDrawer?: () => void;
}

export default function DashboardBottomNav({
  unreadCount = 0,
  unreadChatCount = 0
}: BottomNavProps) {
  const pathname = usePathname();
  const [activeTabOverride, setActiveTabOverride] = useState<string | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);
  const [userPhoto, setUserPhoto] = useState<string>(DEFAULT_FEMALE_AVATAR);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setActiveTabOverride(null);
  }, [pathname]);

  useEffect(() => {
    const updatePhotoFromStorage = () => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("user_details") || localStorage.getItem("user_session");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            const rawPhoto = parsed.mainPhotoUrl || parsed.photoUrl || parsed.PhotoUrl || parsed.mainPhoto || parsed.photo;
            if (rawPhoto && rawPhoto !== '/placeholder.png') {
              setUserPhoto(getOptimizedImageUrl(rawPhoto, parsed.userId || 1, parsed.gender));
              return;
            }
          } catch (e) {}
        }
        setUserPhoto(getStoredUserPhoto());
      }
    };

    updatePhotoFromStorage();
    if (typeof window !== "undefined") {
      window.addEventListener("user_photo_updated", updatePhotoFromStorage);
      return () => window.removeEventListener("user_photo_updated", updatePhotoFromStorage);
    }
  }, []);

  const isHome = activeTabOverride ? activeTabOverride === 'home' : pathname === '/dashboard';
  const isActivity = activeTabOverride ? activeTabOverride === 'activity' : pathname.startsWith('/dashboard/activity');
  const isSearch = activeTabOverride ? activeTabOverride === 'search' : pathname.startsWith('/dashboard/find-match');
  const isChat = activeTabOverride ? activeTabOverride === 'chat' : pathname.startsWith('/dashboard/messages');
  const isProfile = activeTabOverride ? activeTabOverride === 'profile' : (pathname.startsWith('/dashboard/my-profile') || pathname.startsWith('/dashboard/edit-profile'));

  const recordBrowseLocation = (url: string) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem('last_browse_page', url);
    }
  };

  const activeSlotIndex = isHome ? 0 : isActivity ? 1 : isSearch ? 2 : isChat ? 3 : isProfile ? 4 : -1;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[999] px-3 pb-[max(env(safe-area-inset-bottom,0px),10px)] pt-1 pointer-events-none lg:hidden touch-manipulation select-none">
      <div className="relative pointer-events-auto grid grid-cols-5 items-center h-[60px] px-1.5 rounded-[30px] bg-white/95 backdrop-blur-xl border border-rose-100 shadow-[0_10px_28px_rgba(226,30,91,0.14),0_2px_10px_rgba(15,23,42,0.06)]">

        {/* ✨ LIQUID SLIDING ROSE PILL INDICATOR (60fps GPU translate3d) */}
        {activeSlotIndex >= 0 && activeSlotIndex !== 2 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-[22px] bg-[#FFF1F5] border border-rose-100/80 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            style={{
              width: 'calc((100% - 12px) / 5)',
              transform: `translate3d(${activeSlotIndex * 100}%, 0, 0)`,
            }}
          />
        )}

        {/* 1. HOME */}
        <Link
          href="/dashboard"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('home');
            recordBrowseLocation('/dashboard');
          }}
          className={`relative z-10 touch-manipulation select-none active:scale-90 transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex flex-col items-center justify-center py-1 cursor-pointer ${
            isHome ? 'text-[#e21e5b]' : 'text-[#534344]/80 hover:text-[#e21e5b]'
          }`}
        >
          <Home size={20} className={`pointer-events-none ${isHome ? 'stroke-[2.5] text-[#e21e5b]' : 'stroke-[1.9]'}`} />
          <span className={`text-[10px] mt-1 tracking-tight pointer-events-none ${isHome ? 'font-extrabold text-[#e21e5b]' : 'font-medium text-[#534344]'}`}>
            Home
          </span>
          {isHome && <span className="w-4 h-[2.5px] rounded-full bg-gradient-to-r from-[#e21e5b] to-amber-400 mt-0.5" />}
        </Link>

        {/* 2. PROPOSALS / ACTIVITY */}
        <Link
          href="/dashboard/activity"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('activity');
            recordBrowseLocation('/dashboard/activity');
          }}
          className={`relative z-10 touch-manipulation select-none active:scale-90 transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex flex-col items-center justify-center py-1 cursor-pointer ${
            isActivity ? 'text-[#e21e5b]' : 'text-[#534344]/80 hover:text-[#e21e5b]'
          }`}
        >
          <div className="relative pointer-events-none">
            <Sparkles size={20} className={isActivity ? 'stroke-[2.5] text-[#e21e5b]' : 'stroke-[1.9]'} />
            {unreadCount > 0 && !isActivity && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-[#e21e5b] text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5 border-2 border-white shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-1 tracking-tight pointer-events-none ${isActivity ? 'font-extrabold text-[#e21e5b]' : 'font-medium text-[#534344]'}`}>
            Activity
          </span>
          {isActivity && <span className="w-4 h-[2.5px] rounded-full bg-gradient-to-r from-[#e21e5b] to-amber-400 mt-0.5" />}
        </Link>

        {/* 3. RAISED CENTER SEARCH SPOTLIGHT */}
        <Link
          href="/dashboard/find-match"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('search');
            recordBrowseLocation('/dashboard/find-match');
          }}
          aria-label="Find Matches"
          className="touch-manipulation select-none active:scale-90 transition-transform duration-100 flex items-center justify-center cursor-pointer -mt-7"
        >
          <div className={`w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#FF4D84] via-[#E21E5B] to-[#BE123C] text-white border-[3px] border-white flex items-center justify-center transition-all pointer-events-none ${
            isSearch ? 'shadow-[0_10px_24px_rgba(226,30,91,0.52)] scale-105' : 'shadow-[0_8px_18px_rgba(226,30,91,0.38)]'
          }`}>
            <Search size={22} strokeWidth={2.5} />
          </div>
        </Link>

        {/* 4. CHAT */}
        <Link
          href="/dashboard/messages"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('chat');
            recordBrowseLocation('/dashboard/messages');
          }}
          className={`relative z-10 touch-manipulation select-none active:scale-90 transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex flex-col items-center justify-center py-1 cursor-pointer ${
            isChat ? 'text-[#e21e5b]' : 'text-[#534344]/80 hover:text-[#e21e5b]'
          }`}
        >
          <div className="relative pointer-events-none">
            <MessageCircle size={20} className={isChat ? 'stroke-[2.5] text-[#e21e5b]' : 'stroke-[1.9]'} />
            {unreadChatCount > 0 && !isChat && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-[#e21e5b] text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5 border-2 border-white shadow-xs">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-1 tracking-tight pointer-events-none ${isChat ? 'font-extrabold text-[#e21e5b]' : 'font-medium text-[#534344]'}`}>
            Chat
          </span>
          {isChat && <span className="w-4 h-[2.5px] rounded-full bg-gradient-to-r from-[#e21e5b] to-amber-400 mt-0.5" />}
        </Link>

        {/* 5. PROFILE (User's Real Circular Photo) */}
        <Link
          href="/dashboard/my-profile"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('profile');
            recordBrowseLocation('/dashboard/my-profile');
          }}
          className={`relative z-10 touch-manipulation select-none active:scale-90 transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex flex-col items-center justify-center py-1 cursor-pointer ${
            isProfile ? 'text-[#e21e5b]' : 'text-[#534344]/80 hover:text-[#e21e5b]'
          }`}
        >
          <div className={`w-6 h-6 rounded-full overflow-hidden border-2 transition-all pointer-events-none ${
            isProfile ? 'border-[#e21e5b] ring-2 ring-[#e21e5b]/25' : 'border-slate-300'
          }`}>
            {mounted ? (
              <img
                src={userPhoto}
                alt="Profile"
                className="w-full h-full object-cover object-top"
                onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
              />
            ) : (
              <div className="w-full h-full bg-slate-200" />
            )}
          </div>
          <span className={`text-[10px] mt-1 tracking-tight pointer-events-none ${isProfile ? 'font-extrabold text-[#e21e5b]' : 'font-medium text-[#534344]'}`}>
            Profile
          </span>
          {isProfile && <span className="w-4 h-[2.5px] rounded-full bg-gradient-to-r from-[#e21e5b] to-amber-400 mt-0.5" />}
        </Link>

      </div>
    </div>
  );
}
