"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, HeartHandshake, SlidersHorizontal, MessageCircle } from 'lucide-react';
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

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[999] lg:hidden px-3 pb-[max(env(safe-area-inset-bottom,0px),10px)] pt-1 pointer-events-none select-none">
      {/* SIGNATURE DETACHED FLOATING MIDNIGHT-PLUM GLASS DOCK */}
      <nav className="max-w-md mx-auto bg-[#1A1025]/95 backdrop-blur-xl rounded-[26px] border border-white/12 shadow-[0_14px_38px_rgba(26,16,37,0.38)] px-1.5 py-1.5 grid grid-cols-5 items-center pointer-events-auto touch-manipulation">

        {/* 1. DISCOVER */}
        <Link
          href="/dashboard"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('home');
            recordBrowseLocation('/dashboard');
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-92 cursor-pointer ${
            isHome
              ? 'bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white shadow-md shadow-rose-600/30'
              : 'text-white/65 hover:text-white'
          }`}
        >
          <Compass size={20} className={isHome ? 'stroke-[2.4]' : 'stroke-[1.9]'} />
          <span className={`text-[10px] mt-0.5 tracking-tight ${isHome ? 'font-extrabold text-white' : 'font-semibold'}`}>
            Discover
          </span>
        </Link>

        {/* 2. RISHTA BOX */}
        <Link
          href="/dashboard/activity"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('activity');
            recordBrowseLocation('/dashboard/activity');
          }}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-92 cursor-pointer ${
            isActivity
              ? 'bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white shadow-md shadow-rose-600/30'
              : 'text-white/65 hover:text-white'
          }`}
        >
          <div className="relative">
            <HeartHandshake size={20} className={isActivity ? 'stroke-[2.4]' : 'stroke-[1.9]'} />
            {unreadCount > 0 && !isActivity && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-[#E21E5B] text-white text-[9px] font-black rounded-full flex items-center justify-center px-1 border border-[#1A1025] shadow-xs">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-0.5 tracking-tight ${isActivity ? 'font-extrabold text-white' : 'font-semibold'}`}>
            Rishta
          </span>
        </Link>

        {/* 3. EXPLORE / SEARCH */}
        <Link
          href="/dashboard/find-match"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('search');
            recordBrowseLocation('/dashboard/find-match');
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-92 cursor-pointer ${
            isSearch
              ? 'bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white shadow-md shadow-rose-600/30'
              : 'text-white/65 hover:text-white'
          }`}
        >
          <SlidersHorizontal size={20} className={isSearch ? 'stroke-[2.4]' : 'stroke-[1.9]'} />
          <span className={`text-[10px] mt-0.5 tracking-tight ${isSearch ? 'font-extrabold text-white' : 'font-semibold'}`}>
            Explore
          </span>
        </Link>

        {/* 4. SALAAM / CHAT */}
        <Link
          href="/dashboard/messages"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('chat');
            recordBrowseLocation('/dashboard/messages');
          }}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-92 cursor-pointer ${
            isChat
              ? 'bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white shadow-md shadow-rose-600/30'
              : 'text-white/65 hover:text-white'
          }`}
        >
          <div className="relative">
            <MessageCircle size={20} className={isChat ? 'stroke-[2.4]' : 'stroke-[1.9]'} />
            {unreadChatCount > 0 && !isChat && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-amber-400 text-slate-950 text-[9px] font-black rounded-full flex items-center justify-center px-1 border border-[#1A1025] shadow-xs">
                {unreadChatCount > 99 ? '99+' : unreadChatCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-0.5 tracking-tight ${isChat ? 'font-extrabold text-white' : 'font-semibold'}`}>
            Salaam
          </span>
        </Link>

        {/* 5. ACCOUNT / MY PROFILE */}
        <Link
          href="/dashboard/my-profile"
          prefetch={true}
          onClick={() => {
            setActiveTabOverride('profile');
            recordBrowseLocation('/dashboard/my-profile');
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all active:scale-92 cursor-pointer ${
            isProfile
              ? 'bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white shadow-md shadow-rose-600/30'
              : 'text-white/65 hover:text-white'
          }`}
        >
          <div className={`w-5 h-5 rounded-lg overflow-hidden border transition-all ${
            isProfile ? 'border-white ring-1 ring-white/50' : 'border-white/30'
          }`}>
            {mounted ? (
              <img
                src={userPhoto}
                alt="Account"
                className="w-full h-full object-cover object-top"
                onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
              />
            ) : (
              <div className="w-full h-full bg-white/20" />
            )}
          </div>
          <span className={`text-[10px] mt-0.5 tracking-tight ${isProfile ? 'font-extrabold text-white' : 'font-semibold'}`}>
            Account
          </span>
        </Link>

      </nav>
    </div>
  );
}
