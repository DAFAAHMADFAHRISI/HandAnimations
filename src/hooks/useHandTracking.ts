import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  GestureStabilityDetector,
  recognizeThreeFingerGesture,
  type FingerStates,
  type GesturePhaseStatus,
  type HandednessLabel,
  type Point3D,
  type ThreeFingerRecognitionResult,
} from '../utils/gestureDetection';

export interface LiveTrackingRefData {
  landmarks: Point3D[] | null;
  handedness: HandednessLabel;
  recognition: ThreeFingerRecognitionResult;
  stabilityProgress: number;
  timestamp: number;
}

export interface UseHandTrackingOptions {
  onThreeFingerTrigger?: (palmCenter: Point3D) => void;
  isSpellActiveRef: React.MutableRefObject<boolean>;
}

const DEFAULT_FINGERS: FingerStates = {
  thumb: false,
  index: false,
  middle: false,
  ring: false,
  pinky: false,
};

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export function useHandTracking({
  onThreeFingerTrigger,
  isSpellActiveRef,
}: UseHandTrackingOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const stabilityDetectorRef = useRef(
    new GestureStabilityDetector({
      holdDurationMs: 360,
      cooldownMs: 4100,
      gracePeriodMs: 160,
    })
  );

  // High-frequency ref data read directly by the 60fps Canvas without React re-renders
  const liveDataRef = useRef<LiveTrackingRefData>({
    landmarks: null,
    handedness: 'Unknown',
    recognition: recognizeThreeFingerGesture(null),
    stabilityProgress: 0,
    timestamp: 0,
  });

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [status, setStatus] = useState<GesturePhaseStatus>('waiting');
  const [fps, setFps] = useState(0);
  const [fingerStates, setFingerStates] = useState<FingerStates>(DEFAULT_FINGERS);
  const [extendedCount, setExtendedCount] = useState(0);

  const onTriggerRef = useRef(onThreeFingerTrigger);
  onTriggerRef.current = onThreeFingerTrigger;

  // Initialize MediaPipe HandLandmarker once
  useEffect(() => {
    let cancelled = false;

    async function initLandmarker() {
      try {
        setIsModelLoading(true);
        const vision = await FilesetResolver.forVisionTasks('/wasm');
        let landmarker: HandLandmarker;
        try {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MODEL_URL,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        } catch {
          // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MODEL_URL,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        }

        if (!cancelled) {
          landmarkerRef.current = landmarker;
          setIsModelLoading(false);
        } else {
          landmarker.close();
        }
      } catch (err) {
        if (!cancelled) {
          setIsModelLoading(false);
          setCameraError(
            err instanceof Error
              ? `Gagal memuat model MediaPipe: ${err.message}`
              : 'Gagal memuat model MediaPipe HandLandmarker.'
          );
        }
      }
    }

    void initLandmarker();

    return () => {
      cancelled = true;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    lastVideoTimeRef.current = -1;
    stabilityDetectorRef.current.reset();
    liveDataRef.current = {
      landmarks: null,
      handedness: 'Unknown',
      recognition: recognizeThreeFingerGesture(null),
      stabilityProgress: 0,
      timestamp: 0,
    };

    setIsCameraActive(false);
    setFps(0);
    setExtendedCount(0);
    setFingerStates(DEFAULT_FINGERS);
    setStatus('waiting');
  }, []);

  const resetGestureDetector = useCallback(() => {
    stabilityDetectorRef.current.reset();
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser ini tidak mendukung akses webcam (getUserMedia).');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraActive(true);
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError(
            'Izin webcam ditolak. Aktifkan izin kamera pada browser lalu coba lagi.'
          );
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setCameraError('Perangkat webcam tidak ditemukan.');
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setCameraError('Webcam sedang digunakan oleh aplikasi lain.');
        } else {
          setCameraError(`Error webcam: ${err.message}`);
        }
      } else {
        setCameraError('Gagal mengakses webcam.');
      }
      setIsCameraActive(false);
    }
  }, []);

  // Real-time detection loop using requestAnimationFrame
  useEffect(() => {
    if (!isCameraActive) return;

    let frameCounter = 0;
    let fpsWindowStart = performance.now();
    let lastStatusRef: GesturePhaseStatus = 'waiting';
    let lastCountRef = -1;
    let lastFingerKey = '';

    const processFrame = (now: number) => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2) {
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          frameCounter++;

          const results = landmarker.detectForVideo(video, now);
          const rawLandmarks = results.landmarks?.[0] ?? null;
          const rawHandedness =
            (results.handedness?.[0]?.[0]?.categoryName as HandednessLabel | undefined) ??
            'Unknown';

          const recognition = recognizeThreeFingerGesture(rawLandmarks, rawHandedness);
          const stability = stabilityDetectorRef.current.update(
            recognition.isThreeFingerGesture,
            now
          );

          liveDataRef.current = {
            landmarks: rawLandmarks,
            handedness: rawHandedness,
            recognition,
            stabilityProgress: stability.stabilityProgress,
            timestamp: now,
          };

          if (stability.shouldTrigger) {
            onTriggerRef.current?.(recognition.handInfo.palmCenter);
          }

          // Determine UI status without unnecessary re-renders
          let nextStatus: GesturePhaseStatus = 'waiting';
          if (isSpellActiveRef.current) {
            nextStatus = 'magic_activated';
          } else if (recognition.isThreeFingerGesture) {
            nextStatus = 'gesture_recognized';
          } else if (recognition.handInfo.detected) {
            nextStatus = 'hand_detected';
          }

          if (nextStatus !== lastStatusRef) {
            lastStatusRef = nextStatus;
            setStatus(nextStatus);
          }

          if (recognition.extendedCount !== lastCountRef) {
            lastCountRef = recognition.extendedCount;
            setExtendedCount(recognition.extendedCount);
          }

          const f = recognition.fingerStates;
          const fingerKey = `${+f.thumb}${+f.index}${+f.middle}${+f.ring}${+f.pinky}`;
          if (fingerKey !== lastFingerKey) {
            lastFingerKey = fingerKey;
            setFingerStates(f);
          }
        }
      }

      if (now - fpsWindowStart >= 500) {
        const measuredFps = Math.round((frameCounter * 1000) / (now - fpsWindowStart));
        setFps(measuredFps);
        frameCounter = 0;
        fpsWindowStart = now;
      }

      rafIdRef.current = requestAnimationFrame(processFrame);
    };

    rafIdRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isCameraActive, isSpellActiveRef]);

  // Ensure camera stops when component unmounts
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    liveDataRef,
    isCameraActive,
    isModelLoading,
    cameraError,
    status,
    fps,
    fingerStates,
    extendedCount,
    startCamera,
    stopCamera,
    resetGestureDetector,
  };
}
