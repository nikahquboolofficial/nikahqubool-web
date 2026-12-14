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

  const baselineEarRef = useRef<number>(0);
  const openSamplesRef = useRef<number>(0);
  const eyesClosedFramesRef = useRef<number>(0);
  const capturedLockRef = useRef<boolean>(false);

  const [phase, setPhase] = useState<ScannerPhase>("initializing");
  const [guidance, setGuidance] = useState<string>("Starting camera...");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);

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

    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    setFlashActive(true);
    setTimeout(() => mountedRef.current && setFlashActive(false), 240);
    setCapturedPreview(dataUrl);
    setPhase("verifying");
    setGuidance("Verifying face...");
    stopCamera();

    try {
      const res = await onCaptured(dataUrl);
      if (!mountedRef.current) return;
      if (res.success) {
        setPhase("success");
        setGuidance("Verified!");
      } else {
        setPhase("error");
        setErrorMsg(res.message || "Face did not match your profile photo.");
        setGuidance("Verification failed");
      }
    } catch {
      if (!mountedRef.current) return;
      setPhase("error");
      setErrorMsg("Network error. Please try again.");
      setGuidance("Verification failed");
    }
  }, [onCaptured, stopCamera]);

  const startScanner = useCallback(async () => {
    stopCamera();
    capturedLockRef.current = false;
    baselineEarRef.current = 0;
    openSamplesRef.current = 0;
    eyesClosedFramesRef.current = 0;
    setCapturedPreview(null);
    setErrorMsg("");
    setPhase("initializing");
    setGuidance("Starting camera...");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setPhase("no_camera");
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
      return;
    }

    let faceapi: any = null;
    try {
      faceapi = await import("@vladmandic/face-api");
      if (faceapi?.tf) {
        try {
          await faceapi.tf.ready();
        } catch {
          await faceapi.tf.setBackend("cpu");
          await faceapi.tf.ready();
        }
      }
      const MODEL_URL = "/models";
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
      ]);
    } catch {
      try {
        if (!faceapi) faceapi = await import("@vladmandic/face-api");
        if (faceapi?.tf) {
          await faceapi.tf.setBackend("cpu").catch(() => {});
          await faceapi.tf.ready().catch(() => {});
        }
        const CDN = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(CDN),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(CDN),
        ]);
      } catch {
        if (!mountedRef.current) return;
        setPhase("error");
        setErrorMsg("Could not load face detector.");
        return;
      }
    }

    if (!mountedRef.current) return;
    setPhase("align_face");
    setGuidance("Position face in circle");

    const detectorOpts = new faceapi.TinyFaceDetectorOptions({
      inputSize: 160,
      scoreThreshold: 0.45,
    });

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
          setPhase("align_face");
          setGuidance("Position face in circle");
          return;
        }

        if (detections.length > 1) {
          eyesClosedFramesRef.current = 0;
          setPhase("align_face");
          setGuidance("Only 1 face allowed");
          return;
        }

        const det = detections[0];
        const box = det.detection.box;
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;

        const cx = (box.x + box.width / 2) / vw;
        const cy = (box.y + box.height / 2) / vh;
        const widthRatio = box.width / vw;

        const isCentered = Math.abs(cx - 0.5) <= 0.20 && Math.abs(cy - 0.48) <= 0.20;
        const isGoodSize = widthRatio >= 0.20 && widthRatio <= 0.76;

        // Always sample open-eye EAR early so baseline is ready the instant oval turns green
        const leftEye = det.landmarks.getLeftEye();
        const rightEye = det.landmarks.getRightEye();
        const ear = (computeEAR(leftEye) + computeEAR(rightEye)) / 2.0;

        if (!isGoodSize) {
          eyesClosedFramesRef.current = 0;
          setPhase("align_face");
          setGuidance(widthRatio < 0.20 ? "Move closer" : "Move slightly back");
          return;
        }

        if (!isCentered) {
          eyesClosedFramesRef.current = 0;
          setPhase("align_face");
          setGuidance("Center face in circle");
          return;
        }

        // Face detected & centered -> GREEN CIRCLE! Instant blink detection
        setPhase("face_locked");
        setGuidance("Blink your eyes to capture");

        // Fast 2-frame baseline calibration
        if (openSamplesRef.current < 2 && ear > 0.20) {
          baselineEarRef.current =
            (baselineEarRef.current * openSamplesRef.current + ear) / (openSamplesRef.current + 1);
          openSamplesRef.current += 1;
          return;
        }

        const openBaseline = Math.max(baselineEarRef.current || 0.29, 0.25);
        // Responsive dip threshold: catches fast natural 150ms blinks on the very first try!
        const blinkDipThreshold = Math.min(openBaseline * 0.85, 0.255);

        if (ear < blinkDipThreshold) {
          // Blink detected! Wait 220ms so eyes reopen for a crisp, eyes-open selfie, then auto-capture!
          if (!capturedLockRef.current) {
            setPhase("blink_detected");
            setGuidance("Captured!");
            if (rafTimerRef.current !== null) {
              window.clearInterval(rafTimerRef.current);
              rafTimerRef.current = null;
            }
            setTimeout(() => {
              if (mountedRef.current) {
                triggerAutoCapture();
              }
            }, 220);
          }
        } else if (ear > openBaseline * 0.92) {
          baselineEarRef.current = baselineEarRef.current * 0.85 + ear * 0.15;
        }
      } catch {
      } finally {
        busyRef.current = false;
      }
    }, 50);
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
  const isVerifying = phase === "verifying";

  if (phase === "no_camera") {
    return (
      <div className="py-8 px-4 flex flex-col items-center text-center space-y-5 bg-white">
        <div className="w-24 h-24 rounded-full bg-rose-50 border-2 border-dashed border-rose-200 flex items-center justify-center text-[#d91b5c]">
          <Camera size={36} />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-slate-900">Camera not found</h3>
          <p className="text-xs text-slate-500">Scan QR code on your phone to verify</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onSwitchToQr && (
            <button
              type="button"
              onClick={onSwitchToQr}
              className="px-6 py-3 rounded-full bg-[#d91b5c] hover:bg-[#be1650] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-500/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Smartphone size={15} />
              Scan QR on Phone
            </button>
          )}
          <button
            type="button"
            onClick={startScanner}
            className="px-5 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 flex flex-col items-center bg-white">
      {/* BIG VIP CIRCULAR CAMERA — RED BORDER -> GREEN BORDER ON FACE DETECT */}
      <div className="relative flex items-center justify-center">
        {/* Soft Outer Halo */}
        <div
          className={`absolute -inset-2.5 rounded-full transition-all duration-300 pointer-events-none ${
            isGreen
              ? "bg-emerald-500/15 scale-105"
              : isVerifying
              ? "bg-sky-500/15"
              : "bg-red-500/10"
          }`}
        />

        {/* Circular Camera Frame */}
        <div
          className={`relative w-[264px] h-[264px] sm:w-[290px] sm:h-[290px] rounded-full overflow-hidden bg-slate-100 transition-all duration-300 shadow-[0_14px_40px_rgba(15,23,42,0.10)] ${
            isGreen
              ? "border-[6px] border-emerald-500"
              : isVerifying
              ? "border-[6px] border-sky-500"
              : "border-[6px] border-red-500"
          }`}
        >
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
              alt="Live Selfie"
              className="w-full h-full object-cover"
            />
          )}

          <canvas ref={canvasRef} className="hidden" />

          {/* Shutter Flash */}
          <AnimatePresence>
            {flashActive && (
              <motion.div
                initial={{ opacity: 0.95 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                className="absolute inset-0 bg-white z-30 pointer-events-none"
              />
            )}
          </AnimatePresence>

          {/* Verifying Spinner Overlay */}
          {isVerifying && (
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center gap-2">
              <Loader2 size={34} className="text-sky-600 animate-spin" />
              <span className="text-xs font-extrabold text-slate-800">Matching face...</span>
            </div>
          )}

          {/* Success Check Overlay */}
          {phase === "success" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-emerald-500/90 z-20 flex flex-col items-center justify-center gap-2 text-white"
            >
              <CheckCircle2 size={56} className="stroke-[2.4]" />
              <span className="text-base font-black tracking-tight">Verified!</span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Clean Minimal Live Status Pill */}
      <div className="mt-6">
        <div
          className={`px-5 py-2.5 rounded-full border text-xs sm:text-[13px] font-extrabold flex items-center gap-2 transition-all ${
            isGreen
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : isVerifying
              ? "bg-sky-50 border-sky-200 text-sky-700"
              : phase === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {phase === "initializing" && <Loader2 size={15} className="animate-spin" />}
          {phase === "face_locked" && <Eye size={16} className="animate-pulse" />}
          {phase === "error" && <AlertCircle size={15} />}
          {phase === "align_face" && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          <span>{guidance}</span>
        </div>
      </div>

      {/* Error Message + Retry */}
      {phase === "error" && (
        <div className="mt-4 max-w-xs text-center space-y-3">
          <p className="text-xs text-rose-600 font-medium leading-relaxed">{errorMsg}</p>
          <button
            type="button"
            onClick={startScanner}
            className="px-6 py-2.5 rounded-full bg-[#d91b5c] hover:bg-[#be1650] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <RefreshCw size={13} />
            Try Again
          </button>
        </div>
      )}

      {/* Subtle Laptop QR Switch */}
      {showQrSwitch && onSwitchToQr && phase !== "success" && phase !== "verifying" && (
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onSwitchToQr();
          }}
          className="mt-5 text-xs font-bold text-slate-500 hover:text-[#d91b5c] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Smartphone size={14} />
          No camera? Scan QR on phone
        </button>
      )}
    </div>
  );
}
