"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Check,
  X,
  AlertCircle,
  ScanFace,
  EyeOff,
  Camera,
  Sparkles,
  UserCheck,
  Sun,
  ImageOff,
  Glasses,
  Users,
  Wand2,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// 1. PHOTO GUIDELINES MODAL (Screen 2)
// ============================================================================
export function PhotoGuidelinesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#E21E5B] text-[10px] font-black uppercase tracking-widest mb-1.5">
              <Sparkles size={11} /> Nikah Qubool Photo Standards
            </span>
            <h3 className="text-xl font-black text-slate-900">
              Use Clear, Genuine Photos
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Every photo is verified by AI to ensure a 100% authentic community
            </p>
          </div>

          {/* 2 Good Examples */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 overflow-hidden text-center shadow-sm">
              <div className="h-28 bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-100 flex flex-col items-center justify-center relative">
                <div className="w-16 h-16 rounded-full bg-white shadow-md flex items-center justify-center border-2 border-emerald-300">
                  <UserCheck size={30} className="text-emerald-600" />
                </div>
              </div>
              <div className="relative pt-4 pb-3 px-2 bg-white">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto -mt-7 shadow-md border-2 border-white">
                  <Check size={15} strokeWidth={3} />
                </div>
                <p className="text-xs font-extrabold text-slate-800 mt-1.5">
                  Solo Portrait
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  Only yourself in frame
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 overflow-hidden text-center shadow-sm">
              <div className="h-28 bg-gradient-to-br from-amber-50 via-emerald-50 to-teal-100 flex flex-col items-center justify-center relative">
                <div className="w-16 h-16 rounded-full bg-white shadow-md flex items-center justify-center border-2 border-emerald-300">
                  <Sun size={30} className="text-amber-500" />
                </div>
              </div>
              <div className="relative pt-4 pb-3 px-2 bg-white">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto -mt-7 shadow-md border-2 border-white">
                  <Check size={15} strokeWidth={3} />
                </div>
                <p className="text-xs font-extrabold text-slate-800 mt-1.5">
                  Clear Uncovered Face
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  Well-lit, looking forward
                </p>
              </div>
            </div>
          </div>

          <div className="text-center pt-1">
            <h4 className="text-sm font-black text-slate-900">
              Avoid These Mistakes
            </h4>
          </div>

          {/* 4 Avoid Examples */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                icon: ImageOff,
                title: "Not a Person",
                sub: "Quotes, flowers or scenery",
                bg: "from-slate-100 to-slate-200",
                iconColor: "text-slate-600",
              },
              {
                icon: Glasses,
                title: "Face Covered",
                sub: "Sunglasses, masks or hands",
                bg: "from-rose-50 to-orange-100",
                iconColor: "text-rose-600",
              },
              {
                icon: Users,
                title: "Group or Far Away",
                sub: "Multiple people or tiny face",
                bg: "from-sky-50 to-indigo-100",
                iconColor: "text-indigo-600",
              },
              {
                icon: Wand2,
                title: "AI, Filters & Actors",
                sub: "Heavy filters or celebrity pics",
                bg: "from-purple-50 to-pink-100",
                iconColor: "text-purple-600",
              },
            ].map((item, idx) => {
              const IconComp = item.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 overflow-hidden text-center shadow-sm"
                >
                  <div
                    className={`h-24 bg-gradient-to-br ${item.bg} flex items-center justify-center`}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white/90 shadow-sm flex items-center justify-center">
                      <IconComp size={24} className={item.iconColor} />
                    </div>
                  </div>
                  <div className="relative pt-3.5 pb-2.5 px-2 bg-white">
                    <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto -mt-6 shadow-md border-2 border-white">
                      <X size={13} strokeWidth={3} />
                    </div>
                    <p className="text-[11.5px] font-extrabold text-slate-800 mt-1">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-rose-600 text-white font-extrabold text-sm shadow-lg shadow-rose-500/25 hover:opacity-95 transition cursor-pointer"
          >
            Ok, Got It
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. PHOTO REJECTED / FACE NOT DETECTED MODAL (Screen 3)
// ============================================================================
export function PhotoRejectedModal({
  open,
  photoPreviewUrl,
  errorCode,
  message,
  onChangePhoto,
  onClose,
}: {
  open: boolean;
  photoPreviewUrl: string;
  errorCode?: string;
  message: string;
  onChangePhoto: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  let heading = "We were unable to detect a face in your photo";
  if (errorCode === "MULTIPLE_FACES") {
    heading = "Multiple faces detected in this photo";
  } else if (errorCode === "FACE_COVERED") {
    heading = "Your face or eyes appear covered";
  } else if (errorCode === "FACE_TOO_FAR") {
    heading = "Your face is too far away in this photo";
  } else if (errorCode === "CELEBRITY_DETECTED") {
    heading = "Public figure or celebrity photo detected";
  } else if (errorCode === "FACE_MISMATCH" || errorCode === "SELFIE_MISMATCH") {
    heading = "Face does not match your verified identity";
  } else if (errorCode === "DUPLICATE_ACCOUNT") {
    heading = "Account already exists with this face";
  }

  return (
    <div className="fixed inset-0 z-[130] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 text-center relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Rejected Photo Preview with Overlapping Red Warning Circle */}
        <div className="relative w-44 h-56 mx-auto mb-8">
          <div className="w-full h-full rounded-2xl overflow-hidden border-2 border-slate-200 shadow-lg bg-slate-100">
            {photoPreviewUrl ? (
              <img
                src={photoPreviewUrl}
                alt="Rejected preview"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300">
                <AlertCircle size={48} />
              </div>
            )}
          </div>
          <div className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xl border-4 border-white absolute -bottom-6 left-1/2 -translate-x-1/2">
            <span className="text-3xl font-black leading-none">!</span>
          </div>
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug mb-2.5">
          {heading}
        </h3>

        <p className="text-sm text-slate-600 leading-relaxed mb-7 max-w-xs mx-auto font-medium">
          {message ||
            "Our members value authentic, high-quality profiles. Please choose a clear solo photo that shows your face."}
        </p>

        <button
          type="button"
          onClick={onChangePhoto}
          className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-rose-600 text-white font-extrabold text-sm shadow-lg shadow-rose-500/25 hover:opacity-95 transition cursor-pointer"
        >
          Change Photo
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 3. VERIFY IDENTITY INTRO MODAL (Screen 4)
// ============================================================================
export function VerifyIdentityIntroModal({
  open,
  mainPhotoUrl,
  onStartVerification,
  onChangePhoto,
}: {
  open: boolean;
  mainPhotoUrl: string;
  onStartVerification: () => void;
  onChangePhoto: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[125] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 flex flex-col">
        {/* Top Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-6">
          <div className="w-4/5 h-full bg-[#E21E5B] rounded-full" />
        </div>

        {/* Main Photo Thumbnail with Face Scan Badge */}
        <div className="relative w-32 h-42 mb-6">
          <div className="w-32 h-40 rounded-2xl overflow-hidden shadow-md border-2 border-rose-200 bg-slate-100">
            <img
              src={mainPhotoUrl}
              alt="Main profile"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="w-10 h-10 rounded-xl bg-white shadow-lg border border-rose-100 flex items-center justify-center text-[#E21E5B] absolute -bottom-2 -right-3">
            <ScanFace size={22} />
          </div>
        </div>

        <h3 className="text-2xl font-black text-slate-900 leading-tight mb-2">
          Confirm it&apos;s you in this photo to get verified
        </h3>
        <p className="text-sm text-slate-500 font-medium mb-6">
          This ensures that you only meet genuine, real people on Nikah Qubool.
        </p>

        <div className="space-y-4 mb-7">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#E21E5B] flex items-center justify-center shrink-0 mt-0.5">
              <ScanFace size={20} />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900">
                Scan your face
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                This is an automated AI process to check that your live face
                matches your uploaded photo(s).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
              <EyeOff size={20} />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900">
                Won&apos;t be shown anywhere
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                Your verification selfie is stored privately in secure encrypted
                storage and will never be shown on your public profile.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartVerification}
          className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-rose-600 text-white font-extrabold text-sm shadow-lg shadow-rose-500/25 hover:opacity-95 transition cursor-pointer mb-2.5"
        >
          Verify Photo
        </button>

        <button
          type="button"
          onClick={onChangePhoto}
          className="w-full py-2.5 rounded-full text-slate-800 font-extrabold text-sm hover:bg-slate-100 transition cursor-pointer"
        >
          Change photo
        </button>

        <p className="text-[10.5px] text-slate-400 text-center mt-3 leading-relaxed">
          Powered by Nikah Qubool AI Biometric Security. Your privacy is 100%
          protected.
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 4. LIVE OVAL SELFIE SCANNER MODAL (Screen 5)
// ============================================================================
export function LiveOvalSelfieScannerModal({
  open,
  verifying,
  statusText,
  onCaptureSelfie,
  onClose,
}: {
  open: boolean;
  verifying: boolean;
  statusText?: string;
  onCaptureSelfie: (selfieDataUrl: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoCapturedRef = useRef<boolean>(false);
  const checkIntervalRef = useRef<any>(null);
  const verifyingRef = useRef<boolean>(verifying);
  verifyingRef.current = verifying;
  const onCaptureSelfieRef = useRef(onCaptureSelfie);
  onCaptureSelfieRef.current = onCaptureSelfie;

  const [cameraError, setCameraError] = useState<string>("");
  const [guidePrompt, setGuidePrompt] = useState<string>(
    "Align your face inside the circle"
  );
  const [faceInsideOval, setFaceInsideOval] = useState(false);

  // Un-mirror and capture image
  const captureFrame = useCallback(() => {
    if (!videoRef.current || autoCapturedRef.current) return;
    autoCapturedRef.current = true;
    const video = videoRef.current;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 800;
    const maxW = 640;
    const scale = vw > maxW ? maxW / vw : 1;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Un-mirror & compress captured selfie (~45 KB crisp JPEG for instant verification)
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    onCaptureSelfieRef.current(dataUrl);
  }, []);

  useEffect(() => {
    if (!open) {
      if (checkIntervalRef.current) {
        cancelAnimationFrame(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let mounted = true;
    autoCapturedRef.current = false;
    setCameraError("");
    setFaceInsideOval(false);
    setGuidePrompt("Starting live face scanner...");

    Promise.all([
      navigator.mediaDevices?.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 720 },
          height: { ideal: 960 },
        },
        audio: false,
      }),
      import("@/lib/mediapipeBlinkClient").then(async (m) => ({
        mod: m,
        detector: await m.getMediaPipeFaceLandmarker(),
      })),
    ])
      .then(([stream, mp]) => {
        if (!mounted || !stream) {
          stream?.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        if (!mp.detector) {
          setCameraError("Unable to initialize live face scanner. Please refresh and try again.");
          return;
        }

        mp.mod.resetMediaPipeVideoClock();
        setGuidePrompt("Position your face inside the circle");

        // 60 FPS GOOGLE MEDIAPIPE FACELANDMARKER + OFFICIAL BLENDSHAPE BLINK MACHINE:
        // 1. RED circle + exact directional prompt until face is centered & straight inside circle.
        // 2. GREEN circle -> waits for open eyes -> prompts "Perfect! Now BLINK your eyes".
        // 3. Detects blink (blinkScore >= 0.42) -> waits for eyes to reopen (blinkScore <= 0.24) -> captures EYES-OPEN frame!
        // 4. Immediately turns RED & resets if face moves out of circle.
        let blinkStage: "WAIT_OPEN" | "READY_FOR_BLINK" | "WAIT_REOPEN" = "WAIT_OPEN";
        let openFrames = 0;
        let closedFrames = 0;
        let reopenFrames = 0;
        let lastAligned = false;
        let lastPrompt = "";

        const setGuide = (aligned: boolean, prompt: string) => {
          if (lastAligned !== aligned) {
            lastAligned = aligned;
            setFaceInsideOval(aligned);
          }
          if (lastPrompt !== prompt) {
            lastPrompt = prompt;
            setGuidePrompt(prompt);
          }
        };

        const tick = () => {
          if (!mounted || autoCapturedRef.current) return;
          if (!verifyingRef.current && videoRef.current && mp.detector) {
            try {
              const frame = mp.mod.analyzeMediaPipeVideoFrame(videoRef.current, mp.detector);
              if (frame) {
                if (!frame.aligned) {
                  blinkStage = "WAIT_OPEN";
                  openFrames = 0;
                  closedFrames = 0;
                  reopenFrames = 0;
                  setGuide(false, frame.prompt);
                } else {
                  const bothOpen = frame.blinkLeft <= 0.18 && frame.blinkRight <= 0.18;
                  const bothClosed = frame.blinkLeft >= 0.52 && frame.blinkRight >= 0.52;

                  if (blinkStage === "WAIT_OPEN") {
                    if (bothOpen) {
                      openFrames += 1;
                      if (openFrames >= 4) {
                        blinkStage = "READY_FOR_BLINK";
                        closedFrames = 0;
                        setGuide(true, "Perfect! Now BLINK your eyes");
                      } else {
                        setGuide(true, "Hold steady with eyes open...");
                      }
                    } else {
                      openFrames = 0;
                      setGuide(true, "Open both eyes and look straight");
                    }
                  } else if (blinkStage === "READY_FOR_BLINK") {
                    if (bothClosed) {
                      closedFrames += 1;
                      if (closedFrames >= 2) {
                        blinkStage = "WAIT_REOPEN";
                        reopenFrames = 0;
                        setGuide(true, "Blink detected! Open eyes wide...");
                      }
                    } else {
                      closedFrames = 0;
                      setGuide(true, "Perfect! Now BLINK your eyes");
                    }
                  } else if (blinkStage === "WAIT_REOPEN") {
                    // STRICT: Require 3 consecutive wide-open frames after blink (ZERO closed-eye captures!)
                    if (bothOpen) {
                      reopenFrames += 1;
                      if (reopenFrames >= 3) {
                        setGuide(true, "Verified! Capturing...");
                        captureFrame();
                        return;
                      }
                    } else {
                      reopenFrames = 0;
                      setGuide(true, "Open both eyes wide to capture");
                    }
                  }
                }
              }
            } catch (_) {}
          }
          checkIntervalRef.current = requestAnimationFrame(tick);
        };

        checkIntervalRef.current = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (mounted) {
          setCameraError(
            "Unable to access front camera. Please allow camera permission in your browser settings."
          );
        }
      });

    return () => {
      mounted = false;
      if (checkIntervalRef.current) {
        cancelAnimationFrame(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, captureFrame]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] bg-white overflow-y-auto animate-in fade-in duration-200">
      <div className="min-h-screen w-full max-w-lg mx-auto px-5 py-5 sm:py-7 flex flex-col justify-between items-center">
        {/* Top Bar + Design 5 Persona Precision 3-Step HUD */}
        <div className="w-full space-y-3.5">
          <div className="w-full flex items-center justify-between pb-3.5 border-b border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={verifying}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-50 transition"
              aria-label="Go back"
            >
              <X size={17} />
            </button>
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.16em]">
                Biometric Verification
              </span>
              <h2 className="text-[15.5px] sm:text-base font-black text-slate-900 mt-0.5 tracking-tight">
                Live Selfie Check
              </h2>
            </div>
            <div className="w-9" />
          </div>

          {/* DESIGN 5: LIVE 3-STEP PROGRESS BAR (1. Center -> 2. Blink -> 3. Done) */}
          <div className="px-2 flex items-center justify-between text-[11px] font-bold">
            <span className={`flex items-center gap-1.5 ${faceInsideOval || verifying ? "text-emerald-600" : "text-slate-900"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${faceInsideOval || verifying ? "bg-emerald-600 text-white" : "bg-slate-900 text-white"}`}>
                {faceInsideOval || verifying ? "✓" : "1"}
              </span>
              Center
            </span>
            <span className={`flex-1 h-[2px] mx-2.5 rounded-full transition-colors ${faceInsideOval || verifying ? "bg-emerald-500" : "bg-slate-200"}`} />
            <span className={`flex items-center gap-1.5 ${verifying ? "text-emerald-600" : faceInsideOval ? "text-slate-900" : "text-slate-400"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${verifying ? "bg-emerald-600 text-white" : faceInsideOval ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500"}`}>
                {verifying ? "✓" : "2"}
              </span>
              Blink
            </span>
            <span className={`flex-1 h-[2px] mx-2.5 rounded-full transition-colors ${verifying ? "bg-emerald-500" : "bg-slate-200"}`} />
            <span className={`flex items-center gap-1.5 ${verifying ? "text-emerald-600" : "text-slate-400"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${verifying ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"}`}>
                3
              </span>
              Done
            </span>
          </div>
        </div>

        {/* Center Verification Stage */}
        <div className="w-full flex flex-col items-center my-auto py-4">
          {/* Dynamic Status Pill (Red while aligning -> Emerald Green when aligned) */}
          <div className="mb-5">
            <div className={`px-5 py-2.5 rounded-full text-white font-extrabold text-[13px] sm:text-sm shadow-sm transition-all text-center flex items-center gap-2 ${
              faceInsideOval || verifying
                ? "bg-emerald-600 shadow-emerald-600/25"
                : "bg-red-600 shadow-red-600/20"
            }`}>
              <span className={`w-2 h-2 rounded-full bg-white ${faceInsideOval || verifying ? "animate-pulse" : ""}`} />
              <span>
                {verifying
                  ? statusText || "Verifying & matching photos..."
                  : guidePrompt}
              </span>
            </div>
          </div>

          {/* DESIGN 5: BIG ROUND PRECISION CIRCLE (RED -> GREEN) */}
          <div className="relative flex items-center justify-center">
            <div className={`w-[282px] h-[282px] sm:w-[310px] sm:h-[310px] rounded-full p-2 border-[3.5px] transition-all duration-300 flex items-center justify-center bg-white ${
              faceInsideOval || verifying
                ? "border-emerald-500 shadow-[0_12px_36px_rgba(16,185,129,0.24)]"
                : "border-red-500 shadow-[0_12px_34px_rgba(239,68,68,0.16)]"
            }`}>
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 relative shadow-md">
                {cameraError ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white bg-slate-900">
                    <AlertCircle size={36} className="text-red-400 mb-2" />
                    <p className="text-xs font-semibold leading-relaxed">
                      {cameraError}
                    </p>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                )}

                {verifying && (
                  <div className="absolute inset-0 bg-white/88 backdrop-blur-sm flex flex-col items-center justify-center text-slate-900 p-5 text-center z-20">
                    <RefreshCw size={34} className="animate-spin text-emerald-600 mb-2.5" />
                    <p className="text-sm font-extrabold text-slate-900">
                      {statusText || "Verifying your identity..."}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      This takes just a second
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className={`text-xs sm:text-[13px] font-semibold text-center mt-5 max-w-[270px] leading-relaxed transition-colors ${
            faceInsideOval ? "text-emerald-700" : "text-slate-500"
          }`}>
            {faceInsideOval
              ? "Face aligned! Blink your eyes once for automatic open-eyes capture."
              : "Hold your camera at eye level in good lighting. Circle turns green automatically."}
          </p>
        </div>

        {/* Clean Privacy Guarantee Footer */}
        <div className="w-full pt-2">
          <div className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-white text-emerald-600 border border-slate-200 flex items-center justify-center shrink-0">
              <EyeOff size={16} />
            </div>
            <div className="text-left">
              <p className="text-xs font-extrabold text-slate-900">
                100% Private — Verification Only
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5 font-medium">
                Never shown on your profile or shared with anyone. Used solely to keep Nikah Qubool genuine.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
