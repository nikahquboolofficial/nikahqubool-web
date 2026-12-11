"use client";

import { useEffect, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Instant 0ms top progress bar on every route click so slow mobile networks
 * never make the site feel stuck or unresponsive.
 */
export default function TopProgressBar() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setProgress(100);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
  };

  useEffect(() => {
    finish();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (hideRef.current) clearTimeout(hideRef.current);
    };
  }, [pathname]);

  useEffect(() => {
    const start = () => {
      if (hideRef.current) clearTimeout(hideRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      setVisible(true);
      setProgress(22);
      timerRef.current = setInterval(() => {
        setProgress((prev) => (prev < 88 ? prev + (90 - prev) * 0.14 : prev));
      }, 220);
    };

    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (anchor.getAttribute('target') === '_blank') return;
      if (href === pathname) return;
      start();
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] h-[3px] pointer-events-none bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-[#E21E5B] via-[#ff4d88] to-[#E21E5B] transition-all duration-200 ease-out shadow-[0_0_8px_rgba(226,30,91,0.55)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
