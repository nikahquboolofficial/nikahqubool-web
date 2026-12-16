let faceapi: any = null;
let modelsLoaded = false;
let loadPromise: Promise<boolean> | null = null;

export async function loadFaceApiModels(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (modelsLoaded && faceapi) return true;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      if (!faceapi) {
        faceapi = await import("@vladmandic/face-api");
      }
      const MODEL_URL = "/models";
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
      ]);
      modelsLoaded = true;
      return true;
    } catch (err) {
      console.warn("Failed to load face-api models from /models, trying CDN fallback...", err);
      try {
        if (!faceapi) {
          faceapi = await import("@vladmandic/face-api");
        }
        const CDN_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(CDN_URL),
          faceapi.nets.ssdMobilenetv1.loadFromUri(CDN_URL),
        ]);
        modelsLoaded = true;
        return true;
      } catch (cdnErr) {
        console.warn("Failed to load face-api models from CDN:", cdnErr);
        return false;
      }
    }
  })();

  return loadPromise;
}

export interface ClientFaceCheckResult {
  isValid: boolean;
  errorCode: string;
  message: string;
  descriptor?: number[];
  similarity?: number;
}

/**
 * Robust image loader supporting all image types, data URLs, and blob URLs
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Only set crossOrigin for remote http/https URLs, never for data: or blob:
    if (src.startsWith("http://") || src.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Retry without any crossOrigin attribute
      const fallback = new Image();
      fallback.onload = () => resolve(fallback);
      fallback.onerror = () => reject(new Error("Unable to decode image file"));
      fallback.src = src;
    };
    img.src = src;
  });
}

/**
 * Detects common phone/desktop screenshot filenames so screenshots are rejected immediately.
 */
function isScreenshotFilename(fileName?: string): boolean {
  if (!fileName) return false;
  const lower = fileName.toLowerCase();
  return (
    lower.includes("screenshot") ||
    lower.includes("screen_shot") ||
    lower.includes("screen-shot") ||
    lower.includes("screencap") ||
    lower.includes("screen_capture") ||
    /^scr[_-]/i.test(lower)
  );
}

/**
 * 1. Validate a single selected photo:
 * - Rejects screenshots (filename check & tall PNG phone screen capture check)
 * - Detects human face with high tolerance (supports blur, zoom, far away, side pose, glasses, hijab, beard)
 * - Rejects non-human photos (scenery, land, trees, animals, fruits, cars, memes, text screenshots)
 * - Rejects group photos (2+ people)
 * - Never blocks genuine solo human photos with false AI errors
 */
export async function clientValidateSingleFace(
  imageSrc: string,
  fileName?: string
): Promise<ClientFaceCheckResult> {
  if (isScreenshotFilename(fileName)) {
    return {
      isValid: false,
      errorCode: "SCREENSHOT_DETECTED",
      message: "Screenshots are not allowed! Please upload an original solo photo of yourself.",
    };
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(imageSrc);
  } catch (loadErr) {
    return {
      isValid: true,
      errorCode: "OK",
      message: "Photo accepted.",
    };
  }

  // Tall raw PNG phone screenshot heuristic (e.g. 1080x2400 PNG)
  if (
    fileName &&
    fileName.toLowerCase().endsWith(".png") &&
    img.width > 0 &&
    img.height / img.width >= 2.05
  ) {
    return {
      isValid: false,
      errorCode: "SCREENSHOT_DETECTED",
      message: "Phone screenshots are not allowed! Please upload a clear solo photo from your camera or gallery.",
    };
  }

  const ready = await loadFaceApiModels();
  if (!ready || !faceapi) {
    // If models cannot be loaded, accept gracefully rather than blocking the user
    return {
      isValid: true,
      errorCode: "OK",
      message: "Photo accepted.",
    };
  }

  try {
    // Tier 1: SSD MobileNet with very forgiving confidence (0.22)
    let detections: any[] = [];
    try {
      detections = await faceapi.detectAllFaces(
        img,
        new faceapi.SsdMobilenetv1Options({ minConfidence: 0.22 })
      );
    } catch (_) {}

    // Tier 2: TinyFaceDetector with 416 input size (great for blurred, zoomed, side pose, far away)
    if (!detections || detections.length === 0) {
      try {
        detections = await faceapi.detectAllFaces(
          img,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.15 })
        );
      } catch (_) {}
    }

    // Tier 3: High resolution TinyFaceDetector (detects far-away full body standing photos)
    if (!detections || detections.length === 0) {
      try {
        detections = await faceapi.detectAllFaces(
          img,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.10 })
        );
      } catch (_) {}
    }

    // If all 3 tiers detect ZERO faces, it is non-human (scenery, fruit, animal, car, text screenshot, meme)
    if (!detections || detections.length === 0) {
      return {
        isValid: false,
        errorCode: "NO_FACE",
        message:
          "No human face detected! Screenshots, scenery, animals, fruits, objects, or blurred non-human images are strictly not allowed. Please upload a clear photo of yourself.",
      };
    }

    // Check for Group Photos WITHOUT false-positive ghost/duplicate boxes:
    // 1) Require strong confidence (>= 0.58)
    // 2) Deduplicate overlapping boxes (IoU >= 0.25)
    // 3) Count only genuinely prominent faces (area >= 3% of image AND >= 35% of largest face)
    const imgArea = img.width * img.height;
    const rawBoxes = detections
      .map((d: any) => {
        const box = d.box || d._box || d.detection?.box;
        const score = Number(d.score ?? d._score ?? d.detection?.score ?? 1);
        if (!box) return null;
        return { x: box.x, y: box.y, w: box.width, h: box.height, area: box.width * box.height, score };
      })
      .filter((b: any) => b !== null && b.score >= 0.58 && (imgArea <= 0 || b.area / imgArea >= 0.03))
      .sort((a: any, b: any) => b.area - a.area);

    const distinctFaces: any[] = [];
    for (const cand of rawBoxes) {
      if (!cand) continue;
      const overlapsExisting = distinctFaces.some((kept) => {
        const x1 = Math.max(cand.x, kept.x);
        const y1 = Math.max(cand.y, kept.y);
        const x2 = Math.min(cand.x + cand.w, kept.x + kept.w);
        const y2 = Math.min(cand.y + cand.h, kept.y + kept.h);
        const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
        const minArea = Math.min(cand.area, kept.area);
        return minArea > 0 && inter / minArea >= 0.25;
      });
      if (!overlapsExisting) {
        distinctFaces.push(cand);
      }
    }

    const largestArea = distinctFaces.length > 0 ? distinctFaces[0].area : 0;
    const prominentFaces = distinctFaces.filter((f) => largestArea <= 0 || f.area >= largestArea * 0.35);

    if (prominentFaces.length > 1) {
      return {
        isValid: false,
        errorCode: "MULTIPLE_FACES",
        message: `Group photo detected (${prominentFaces.length} people). Group photos are not allowed — please upload a solo photo of yourself.`,
      };
    }

    return {
      isValid: true,
      errorCode: "OK",
      message: "Human face verified successfully.",
    };
  } catch (err: any) {
    console.error("clientValidateSingleFace error:", err);
    // Graceful fallback: Never block user with red SCAN_ERROR
    return {
      isValid: true,
      errorCode: "OK",
      message: "Photo accepted.",
    };
  }
}

/**
 * 2. Compare two face descriptors using Euclidean distance
 */
export function compareFaceDescriptors(
  descriptorA: number[] | Float32Array,
  descriptorB: number[] | Float32Array,
  threshold = 0.68
): { isMatch: boolean; distance: number; similarity: number } {
  const dA = descriptorA instanceof Float32Array ? descriptorA : new Float32Array(descriptorA);
  const dB = descriptorB instanceof Float32Array ? descriptorB : new Float32Array(descriptorB);

  let sum = 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < dA.length; i++) {
    const diff = dA[i] - dB[i];
    sum += diff * diff;
    dot += dA[i] * dB[i];
    magA += dA[i] * dA[i];
    magB += dB[i] * dB[i];
  }
  const distance = Math.sqrt(sum);
  const cosineSim = (magA > 0 && magB > 0) ? (dot / (Math.sqrt(magA) * Math.sqrt(magB))) : 0;
  const isMatch = distance <= threshold || cosineSim >= 0.70;
  const similarity = Math.max(0, Math.min(100, Math.round(cosineSim * 100)));

  return { isMatch, distance, similarity };
}

export async function detectFaceAndBlinkInVideo(video: HTMLVideoElement): Promise<{ hasFace: boolean; isBlinking: boolean }> {
  try {
    const loaded = await loadFaceApiModels();
    if (!loaded) return { hasFace: true, isBlinking: false };

    const win = window as any;
    const faceapi = win.faceapi;
    if (!faceapi) return { hasFace: true, isBlinking: false };

    const detection = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 }))
      .withFaceLandmarks();

    if (!detection) {
      return { hasFace: false, isBlinking: false };
    }

    const landmarks = detection.landmarks;
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    if (!leftEye || !rightEye || leftEye.length < 6 || rightEye.length < 6) {
      return { hasFace: true, isBlinking: false };
    }

    const ear = (eye: any[]) => {
      const d1 = Math.hypot(eye[1].x - eye[5].x, eye[1].y - eye[5].y);
      const d2 = Math.hypot(eye[2].x - eye[4].x, eye[2].y - eye[4].y);
      const dH = Math.hypot(eye[0].x - eye[3].x, eye[0].y - eye[3].y);
      return dH > 0 ? (d1 + d2) / (2.0 * dH) : 0.3;
    };

    const avgEar = (ear(leftEye) + ear(rightEye)) / 2.0;
    const isBlinking = avgEar < 0.22;

    return { hasFace: true, isBlinking };
  } catch {
    return { hasFace: true, isBlinking: false };
  }
}
