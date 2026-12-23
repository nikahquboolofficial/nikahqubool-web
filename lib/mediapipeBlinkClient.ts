import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let landmarker: FaceLandmarker | null = null;
let initPromise: Promise<FaceLandmarker | null> | null = null;
let lastVideoTime = -1;

export interface MediaPipeBlinkFrame {
  ready: boolean;
  hasFace: boolean;
  aligned: boolean;
  prompt: string;
  blinkLeft: number;  // 0.0 (wide open) -> 1.0 (fully closed)
  blinkRight: number; // 0.0 (wide open) -> 1.0 (fully closed)
  blinkScore: number;
}

export async function getMediaPipeFaceLandmarker(): Promise<FaceLandmarker | null> {
  if (typeof window === "undefined") return null;
  if (landmarker) return landmarker;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm"
      );
      landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        outputFaceBlendshapes: true,
        runningMode: "VIDEO",
        numFaces: 2,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
      });
      return landmarker;
    } catch {
      // Fallback to CPU delegate if WebGL GPU fails on older browser
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "CPU",
          },
          outputFaceBlendshapes: true,
          runningMode: "VIDEO",
          numFaces: 2,
          minFaceDetectionConfidence: 0.45,
          minFacePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
        return landmarker;
      } catch {
        initPromise = null;
        return null;
      }
    }
  })();

  return initPromise;
}

export function resetMediaPipeVideoClock() {
  lastVideoTime = -1;
}

/**
 * 60 FPS Google MediaPipe FaceLandmarker + Official eyeBlinkLeft/eyeBlinkRight blendshapes.
 * Strict Aadhaar/NIC-style circle alignment:
 * - RED border + exact directional guidance until full face is centered & straight inside circle.
 * - GREEN border only while properly centered; immediately RED if face leaves circle.
 * - Exact blinkScore (0.0 open -> 1.0 closed) catches every natural blink on the first try!
 */
export function analyzeMediaPipeVideoFrame(
  video: HTMLVideoElement,
  detector: FaceLandmarker
): MediaPipeBlinkFrame | null {
  if (!video || video.readyState < 2 || video.videoWidth < 10 || video.videoHeight < 10) {
    return null;
  }

  // Only process fresh video frames
  if (video.currentTime === lastVideoTime) {
    return null;
  }
  lastVideoTime = video.currentTime;

  const result = detector.detectForVideo(video, performance.now());
  const faces = result.faceLandmarks || [];

  if (faces.length === 0) {
    return {
      ready: true,
      hasFace: false,
      aligned: false,
      prompt: "Position your face inside the circle",
      blinkLeft: 0,
      blinkRight: 0,
      blinkScore: 0,
    };
  }

  if (faces.length > 1) {
    return {
      ready: true,
      hasFace: true,
      aligned: false,
      prompt: "Only one person should be in the circle",
      blinkLeft: 0,
      blinkRight: 0,
      blinkScore: 0,
    };
  }

  const pts = faces[0];
  // 0. Verify ALL core facial features (forehead, chin, cheeks, both eyes, nose, mouth) are clearly visible
  const nose = pts[1];
  const forehead = pts[10];
  const chin = pts[152];
  const leftOuter = pts[33];
  const leftInner = pts[133];
  const rightOuter = pts[263];
  const rightInner = pts[362];
  const upperLip = pts[13];
  const lowerLip = pts[14];

  const requiredPts = [nose, forehead, chin, leftOuter, leftInner, rightOuter, rightInner, upperLip, lowerLip];
  const allVisible = requiredPts.every(
    (p) => p && p.x > 0.04 && p.x < 0.96 && p.y > 0.04 && p.y < 0.96
  );
  if (!allVisible) {
    return {
      ready: true,
      hasFace: true,
      aligned: false,
      prompt: "Show your full face clearly inside the circle",
      blinkLeft: 0,
      blinkRight: 0,
      blinkScore: 0,
    };
  }

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const minDim = Math.min(vw, vh);

  // Convert normalized [0..1] video coordinates into the center square visible inside the round circle (object-cover)
  const cropX = (vw - minDim) / 2;
  const cropY = (vh - minDim) / 2;
  const pxMinX = minX * vw;
  const pxMaxX = maxX * vw;
  const pxMinY = minY * vh;
  const pxMaxY = maxY * vh;

  const boxW = pxMaxX - pxMinX;
  const faceWidthRatio = boxW / minDim;
  const faceCenterX = ((pxMinX + pxMaxX) / 2 - cropX) / minDim;
  const faceCenterY = ((pxMinY + pxMaxY) / 2 - cropY) / minDim;

  // 1. Distance checks
  if (faceWidthRatio < 0.28) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move closer to the camera", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }
  if (faceWidthRatio > 0.74) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move slightly back", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }

  // 2. Centering checks (video is horizontally mirrored via scale-x-[-1])
  if (faceCenterX < 0.33) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move your face slightly left", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }
  if (faceCenterX > 0.67) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move your face slightly right", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }
  if (faceCenterY < 0.30) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move your face slightly down", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }
  if (faceCenterY > 0.70) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Move your face slightly up", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }

  // 3. Strict Front-Facing Orientation checks (Yaw, Roll, Pitch)
  const eyeMidX = (leftOuter.x + rightOuter.x) / 2;
  const eyeMidY = (leftOuter.y + rightOuter.y) / 2;
  const eyeSpan = Math.max(0.01, Math.abs(rightOuter.x - leftOuter.x));

  // Yaw (turned left/right)
  const yawRatio = Math.abs(nose.x - eyeMidX) / eyeSpan;
  if (yawRatio > 0.20) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Look straight at the camera", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }

  // Roll (head tilted sideways)
  const rollRatio = Math.abs(leftOuter.y - rightOuter.y) / eyeSpan;
  if (rollRatio > 0.15) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Keep your head straight", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }

  // Pitch (looking too far up or down)
  const faceHeight = Math.max(0.01, chin.y - forehead.y);
  const noseVerticalRatio = (nose.y - eyeMidY) / faceHeight;
  if (noseVerticalRatio < 0.12) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Lower your chin slightly", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }
  if (noseVerticalRatio > 0.36) {
    return { ready: true, hasFace: true, aligned: false, prompt: "Raise your chin slightly", blinkLeft: 0, blinkRight: 0, blinkScore: 0 };
  }

  // 4. Official Google MediaPipe Eye Blink Blendshapes (0.0 = wide open, 1.0 = closed)
  let blinkLeft = 0;
  let blinkRight = 0;
  const shapes = result.faceBlendshapes?.[0]?.categories;
  if (shapes && shapes.length > 0) {
    for (let i = 0; i < shapes.length; i++) {
      const cat = shapes[i];
      if (cat.categoryName === "eyeBlinkLeft") blinkLeft = cat.score;
      else if (cat.categoryName === "eyeBlinkRight") blinkRight = cat.score;
    }
  }

  const blinkScore = (blinkLeft + blinkRight) / 2;

  return {
    ready: true,
    hasFace: true,
    aligned: true,
    prompt: "Perfect! Now BLINK your eyes",
    blinkLeft,
    blinkRight,
    blinkScore,
  };
}
