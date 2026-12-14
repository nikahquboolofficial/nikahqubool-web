"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Smartphone,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

type ScannerPhase =
  | "initializing"
  | "no_camera"
  | "align_face"
  | "face_locked"
  | "blink_detected"
  | "verifying"
  | "success"
  | "error";

interface AutoBlinkSelfieScannerProps {
  onCaptured: (selfieBase64: string) => Promise<{ success: boolean; message?: string }>;
  onSwitchToQr?: () => void;
  showQrSwitch?: boolean;
}

// Compute Eye Aspect Ratio (EAR) from 6 eye landmark points
function computeEAR(pts: Array<{ x: number; y: number }>): number {
  if (!pts || pts.length < 6) return 0.3;
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const v1 = dist(pts[1], pts[5]);
  const v2 = dist(pts[2], pts[4]);
  const h = dist(pts[0], pts[3]);
  if (h < 1e-4) return 0.3;
  return (v1 + v2) / (2.0 * h);
}

export default function AutoBlinkSelfieScanner({
  onCaptured,
  onSwitchToQr,
  showQrSwitch = false,
}: AutoBlinkSelfieScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafTimerRef = useRef<number | null>(null);
  const busyRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  // Blink state refs (no React re-render overhead during 12fps loop)
  const baselineEarRef = useRef<number>(0);
  const openSamplesRef = useRef<number>(0);
  const eyesClosedFramesRef = useRef<number>(0);
  const faceLockedSinceRef = useRef<number>(0);
  const capturedLockRef = useRef<boolean>(false);

  const [phase, setPhase] = useState<ScannerPhase>("initializing");
  const [guidance, setGuidance] = useState<string>("Starting AI camera & face liveness...");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [blinkProgress, setBlinkProgress] = useState<number>(0);

  const stopCamera = useCallback(() => {
    if (rafTimerRef.current !== null) {
      window.clearInterval(rafTimerRef.current);
      rafTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const triggerAutoCapture = useCallback(async () => {
    if (capturedLockRef.current || !videoRef.current || !canvasRef.current) return;
    capturedLockRef.current = true;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Mirror horizontally to match preview orientation naturally
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    // Shutter flash + freeze frame
    setFlashActive(true);
    setTimeout(() => mountedRef.current && setFlashActive(false), 260);
    setCapturedPreview(dataUrl);
    setBlinkProgress(100);
    setPhase("verifying");
    setGuidance("Matching live selfie with your profile photo...");
    stopCamera();

    try {
      const res = await onCaptured(dataUrl);
      if (!mountedRef.current) return;
      if (res.success) {
        setPhase("success");
        setGuidance(res.message || "Identity verified! Blue badge activated.");
      } else {
        setPhase("error");
        setErrorMsg(res.message || "Face did not match your profile photo. Please try again in good light.");
        setGuidance("Verification failed");
      }
    } catch {
      if (!mountedRef.current) return;
      setPhase("error");
      setErrorMsg("Network error while verifying selfie. Please retry.");
      setGuidance("Verification failed");
    }
  }, [onCaptured, stopCamera]);

  const startScanner = useCallback(async () => {
    stopCamera();
    capturedLockRef.current = false;
    baselineEarRef.current = 0;
    openSamplesRef.current = 0;
    eyesClosedFramesRef.current = 0;
    faceLockedSinceRef.current = 0;
    setCapturedPreview(null);
    setErrorMsg("");
    setBlinkProgress(0);
    setPhase("initializing");
    setGuidance("Loading AI liveness scanner...");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setPhase("no_camera");
      setGuidance("No camera detected on this device.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      if (!mountedRef.current) return;
      setPhase("no_camera");
      setGuidance("Camera unavailable or permission denied.");
      return;
    }

    // Load lightweight TinyFaceDetector + 68-Tiny Landmarks for real eye-blink detection
    let faceapi: any = null;
    try {
      faceapi = await import("@vladmandic/face-api");
      const MODEL_URL = "/models";
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
      ]);
    } catch {
      try {
        if (!faceapi) faceapi = await import("@vladmandic/face-api");
        const CDN = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(CDN),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(CDN),
        ]);
      } catch {
        if (!mountedRef.current) return;
        setPhase("error");
        setErrorMsg("Could not load face liveness models. Please check your internet connection.");
        return;
      }
    }

    if (!mountedRef.current) return;
    setPhase("align_face");
    setGuidance("Position your face inside the oval");

    const detectorOpts = new faceapi.TinyFaceDetectorOptions({
      inputSize: 224,
      scoreThreshold: 0.45,
    });

    // ~12 FPS real-time face alignment & blink detection loop
    rafTimerRef.current = window.setInterval(async () => {
      if (busyRef.current || capturedLockRef.current || !videoRef.current || videoRef.current.readyState < 2) {
        return;
      }
      busyRef.current = true;
      try {
        const video = videoRef.current;
        const detections = await faceapi
          .detectAllFaces(video, detectorOpts)
          .withFaceLandmarks(true);

        if (!mountedRef.current || capturedLockRef.current) return;

        if (!detections || detections.length === 0) {
          eyesClosedFramesRef.current = 0;
          faceLockedSinceRef.current = 0;
          setBlinkProgress(0);
          setPhase("align_face");
          setGuidance("Position your face inside the oval");
          return;
        }

        if (detections.length > 1) {
          eyesClosedFramesRef.current = 0;
          faceLockedSinceRef.current = 0;
          setBlinkProgress(0);
          setPhase("align_face");
          setGuidance("Only 1 person allowed in frame");
          return;
        }

        const det = detections[0];
        const box = det.detection.box;
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;

        // Check centering & face size inside oval
        const cx = (box.x + box.width / 2) / vw;
        const cy = (box.y + box.height / 2) / vh;
        const widthRatio = box.width / vw;

        const isCentered = Math.abs(cx - 0.5) <= 0.17 && Math.abs(cy - 0.48) <= 0.18;
        const isGoodSize = widthRatio >= 0.22 && widthRatio <= 0.72;

        if (!isGoodSize) {
          eyesClosedFramesRef.current = 0;
          faceLockedSinceRef.current = 0;
          setBlinkProgress(15);
          setPhase("align_face");
          setGuidance(widthRatio < 0.22 ? "Move a little closer" : "Move slightly back");
          return;
        }

        if (!isCentered) {
          eyesClosedFramesRef.current = 0;
          faceLockedSinceRef.current = 0;
          setBlinkProgress(25);
          setPhase("align_face");
          setGuidance("Center your face inside the oval");
          return;
        }

        // Face is locked inside oval -> GREEN OVAL! Now watch for natural eye blink
        const now = Date.now();
        if (faceLockedSinceRef.current === 0) {
          faceLockedSinceRef.current = now;
        }

        setPhase("face_locked");
        setGuidance("Face locked! Blink your eyes to auto-capture");

        const leftEye = det.landmarks.getLeftEye();
        const rightEye = det.landmarks.getRightEye();
        const ear = (computeEAR(leftEye) + computeEAR(rightEye)) / 2.0;

        // Calibrate user's natural open-eye EAR over first few frames
        if (openSamplesRef.current < 6 && ear > 0.21) {
          baselineEarRef.current =
            (baselineEarRef.current * openSamplesRef.current + ear) / (openSamplesRef.current + 1);
          openSamplesRef.current += 1;
          setBlinkProgress(50);
          return;
        }

        const openBaseline = Math.max(baselineEarRef.current || 0.28, 0.24);
        const closeThreshold = Math.min(openBaseline * 0.78, 0.225);
        const reopenThreshold = Math.max(openBaseline * 0.86, 0.235);

        if (ear < closeThreshold) {
          eyesClosedFramesRef.current += 1;
          setBlinkProgress(80);
          setGuidance("Blink detected... hold steady");
        } else if (eyesClosedFramesRef.current >= 1 && ear >= reopenThreshold) {
          // Complete blink cycle (Open -> Closed -> Reopened) -> AUTO CAPTURE!
          setPhase("blink_detected");
          setBlinkProgress(100);
          setGuidance("Captured! Verifying...");
          await triggerAutoCapture();
        } else {
          // Gradually refine baseline when eyes are clearly open
          if (ear > reopenThreshold) {
            baselineEarRef.current = baselineEarRef.current * 0.9 + ear * 0.1;
          }
          setBlinkProgress(55);
        }
      } catch {
        // Ignore single-frame detection errors
      } finally {
        busyRef.current = false;
      }
    }, 85);
  }, [stopCamera, triggerAutoCapture]);

  useEffect(() => {
    mountedRef.current = true;
    startScanner();
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, [startScanner, stopCamera]);

  const isGreen = phase === "face_locked" || phase === "blink_detected" || phase === "success";
  const isError = phase === "error" || phase === "no_camera";

  const ringStroke = isGreen
    ? "#10b981"
    : phase === "verifying"
    ? "#38bdf8"
    : isError
    ? "#f43f5e"
    : "#f59e0b";

  if (phase === "no_camera") {
    return (
      <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 text-center border border-slate-800 space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <Camera size={30} />
        </div>
        <h3 className="text-lg font-extrabold tracking-tight">Camera Not Detected on This Device</h3>
        <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
          No webcam found or camera permission was blocked. Scan a QR code with your phone to finish auto-blink selfie verification in 10 seconds!
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {onSwitchToQr && (
            <button
              type="button"
              onClick={onSwitchToQr}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#d91b5c] to-[#f43f5e] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Smartphone size={17} />
              Continue on Phone (QR Code)
            </button>
          )}
          <button
            type="button"
            onClick={startScanner}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw size={15} />
            Retry Camera
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-[#070B14] text-white p-4 sm:p-6 border border-slate-800/90 shadow-2xl overflow-hidden">
      {/* Top Status Bar */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isGreen
                ? "bg-emerald-400 animate-ping"
                : phase === "verifying"
                ? "bg-sky-400 animate-pulse"
                : isError
                ? "bg-rose-500"
                : "bg-amber-400 animate-pulse"
            }`}
          />
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
            AI Liveness Auto-Capture
          </span>
        </div>

        {showQrSwitch && onSwitchToQr && phase !== "success" && phase !== "verifying" && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onSwitchToQr();
            }}
            className="text-[11px] font-bold text-rose-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Smartphone size={13} />
            Use Phone QR
          </button>
        )}
      </div>

      {/* Camera Viewport with NIC-Style Animated Oval Guide */}
      <div className="relative w-full max-w-[330px] aspect-[3/4] mx-auto rounded-[28px] overflow-hidden bg-slate-950 border border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.65)]">
        <video
          ref={videoRef}
          playsInline
          muted
          style={{ transform: "scaleX(-1)" }}
          className={`w-full h-full object-cover ${capturedPreview ? "hidden" : "block"}`}
        />

        {capturedPreview && (
          <img
            src={capturedPreview}
            alt="Captured Live Selfie"
            className="w-full h-full object-cover"
          />
        )}

        <canvas ref={canvasRef} className="hidden" />

        {/* Shutter Flash Overlay */}
        <AnimatePresence>
          {flashActive && (
            <motion.div
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 bg-white z-30 pointer-events-none"
            />
          )}
        </AnimatePresence>

        {/* Dark Vignette Mask + Dynamic Animated SVG Oval */}
        {!capturedPreview && (
          <svg
            viewBox="0 0 300 400"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            preserveAspectRatio="none"
          >
            <defs>
              <mask id="oval-cutout-mask">
                <rect width="300" height="400" fill="white" />
                <ellipse cx="150" cy="185" rx="96" ry="126" fill="black" />
              </mask>
            </defs>
            {/* Translucent dark frame outside oval */}
            <rect
              width="300"
              height="400"
              fill="rgba(5, 8, 18, 0.72)"
              mask="url(#oval-cutout-mask)"
            />
            {/* Soft outer glow ring */}
            <ellipse
              cx="150"
              cy="185"
              rx="100"
              ry="130"
              fill="none"
              stroke={ringStroke}
              strokeOpacity={isGreen ? 0.35 : 0.18}
              strokeWidth="8"
            />
            {/* Main dynamic oval border */}
            <ellipse
              cx="150"
              cy="185"
              rx="96"
              ry="126"
              fill="none"
              stroke={ringStroke}
              strokeWidth={isGreen ? "4.5" : "3"}
              strokeDasharray={isGreen ? "none" : "10 8"}
              style={{ transition: "stroke 220ms ease, stroke-width 220ms ease" }}
            />
          </svg>
        )}

        {/* Scanning Laser Sweep when Face Locked */}
        {phase === "face_locked" && !capturedPreview && (
          <motion.div
            initial={{ top: "18%" }}
            animate={{ top: ["18%", "74%", "18%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-1/2 -translate-x-1/2 w-[176px] h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_#10b981] z-20 pointer-events-none"
          />
        )}

        {/* Verifying / Success Overlay */}
        {phase === "verifying" && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-5 text-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
              <Loader2 size={28} className="text-sky-400 animate-spin" />
            </div>
            <p className="text-sm font-extrabold text-white">AI Face Matching...</p>
            <p className="text-[11px] text-slate-300">Checking liveness & matching your profile photo</p>
          </div>
        )}

        {phase === "success" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 bg-emerald-950/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-5 text-center gap-3"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.65)]">
              <CheckCircle2 size={36} />
            </div>
            <p className="text-base font-black text-white">Selfie Verified!</p>
            <p className="text-xs text-emerald-200 max-w-[230px]">{guidance}</p>
          </motion.div>
        )}

        {/* Bottom Live Guidance Pill */}
        {phase !== "verifying" && phase !== "success" && (
          <div className="absolute bottom-4 inset-x-3 z-20 flex justify-center">
            <div
              className={`px-4 py-2 rounded-full backdrop-blur-md border text-xs font-bold flex items-center gap-2 shadow-lg transition-all ${
                isGreen
                  ? "bg-emerald-500/25 border-emerald-400/60 text-emerald-100"
                  : isError
                  ? "bg-rose-500/25 border-rose-400/60 text-rose-100"
                  : "bg-black/70 border-white/15 text-amber-200"
              }`}
            >
              {phase === "initializing" && <Loader2 size={14} className="animate-spin text-amber-300" />}
              {phase === "face_locked" && <Eye size={15} className="text-emerald-300 animate-pulse" />}
              {isError && <AlertCircle size={15} className="text-rose-300" />}
              <span>{guidance}</span>
            </div>
          </div>
        )}
      </div>

      {/* Progress Bar + Helper Steps */}
      <div className="mt-4 max-w-[330px] mx-auto space-y-3">
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${blinkProgress}%`,
              background: isGreen
                ? "linear-gradient(90deg, #10b981, #34d399)"
                : "linear-gradient(90deg, #f59e0b, #fbbf24)",
            }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold">
          <div className={`py-1.5 rounded-xl border ${blinkProgress >= 50 ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/5 border-white/10 text-slate-400"}`}>
            1. Center Face
          </div>
          <div className={`py-1.5 rounded-xl border ${blinkProgress >= 80 ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/5 border-white/10 text-slate-400"}`}>
            2. Blink Eyes
          </div>
          <div className={`py-1.5 rounded-xl border ${phase === "success" ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/5 border-white/10 text-slate-400"}`}>
            3. Auto Verify
          </div>
        </div>

        {phase === "error" && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-center space-y-2.5">
            <p className="text-xs text-rose-200 leading-relaxed">{errorMsg}</p>
            <button
              type="button"
              onClick={startScanner}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw size={13} />
              Try Again
            </button>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
          <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
          <span>No button needed — automatically captures when you blink</span>
        </div>
      </div>
    </div>
  );
}
