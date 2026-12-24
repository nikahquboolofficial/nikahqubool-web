"use client";

import { useEffect } from "react";

const RELOAD_KEY = "nq_chunk_recovery_ts";
const COOLDOWN_MS = 15000;

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const msg =
    typeof err === "string"
      ? err
      : (err as { message?: string; name?: string })?.message ||
        (err as { name?: string })?.name ||
        "";
  const lower = String(msg).toLowerCase();
  return (
    lower.includes("chunkloaderror") ||
    lower.includes("failed to load chunk") ||
    lower.includes("loading chunk") ||
    lower.includes("loading css chunk") ||
    lower.includes("importing a module script failed") ||
    lower.includes("failed to fetch dynamically imported module")
  );
}

export function triggerSilentChunkReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
    if (Date.now() - last < COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    const url = new URL(window.location.href);
    url.searchParams.set("_v", String(Date.now()));
    window.location.replace(url.toString());
    return true;
  } catch {
    window.location.reload();
    return true;
  }
}

export default function ChunkRecoveryGuard() {
  useEffect(() => {
    // Clean temporary _v cache-bust param from URL bar after recovery
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("_v")) {
        url.searchParams.delete("_v");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore
    }

    const onError = (event: ErrorEvent) => {
      if (isChunkLoadError(event.error) || isChunkLoadError(event.message)) {
        event.preventDefault();
        triggerSilentChunkReload();
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadError(event.reason)) {
        event.preventDefault();
        triggerSilentChunkReload();
      }
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
