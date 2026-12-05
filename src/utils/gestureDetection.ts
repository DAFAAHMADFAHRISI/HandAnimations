export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export type HandednessLabel = 'Left' | 'Right' | 'Unknown';

export interface FingerStates {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface HandDetectionInfo {
  detected: boolean;
  palmCenter: Point3D;
  handScale: number;
  facingCamera: boolean;
  wrist: Point3D;
}

export interface ThreeFingerRecognitionResult {
  isThreeFingerGesture: boolean;
  confidence: number;
  fingerStates: FingerStates;
  extendedCount: number;
  handInfo: HandDetectionInfo;
}

export type GesturePhaseStatus =
  | 'waiting'
  | 'hand_detected'
  | 'gesture_recognized'
  | 'magic_activated';

export type SpellType = 'maganghub' | 'dafa_intro';

export interface TwoPinkyRecognitionResult {
  isTwoPinkyGesture: boolean;
  confidence: number;
  palmCenter: Point3D;
}

const WRIST = 0;
const THUMB_CMC = 1;
const THUMB_MCP = 2;
const THUMB_IP = 3;
const THUMB_TIP = 4;
const INDEX_MCP = 5;
const INDEX_PIP = 6;
const INDEX_DIP = 7;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const MIDDLE_PIP = 10;
const MIDDLE_DIP = 11;
const MIDDLE_TIP = 12;
const RING_MCP = 13;
const RING_PIP = 14;
const RING_DIP = 15;
const RING_TIP = 16;
const PINKY_MCP = 17;
const PINKY_PIP = 18;
const PINKY_DIP = 19;
const PINKY_TIP = 20;

function distance2D(a: Point3D, b: Point3D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function distance3D(a: Point3D, b: Point3D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.hypot(dx, dy, dz);
}

function vectorSub(a: Point3D, b: Point3D): Point3D {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function angleBetweenDegrees(a: Point3D, b: Point3D, c: Point3D): number {
  const ba = vectorSub(a, b);
  const bc = vectorSub(c, b);
  const magBA = Math.hypot(ba.x, ba.y, ba.z);
  const magBC = Math.hypot(bc.x, bc.y, bc.z);
  if (magBA < 1e-6 || magBC < 1e-6) return 0;
  const dot = ba.x * bc.x + ba.y * bc.y + ba.z * bc.z;
  const cosAngle = Math.max(-1, Math.min(1, dot / (magBA * magBC)));
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

/**
 * Validates hand landmarks and computes palm center, scale, and camera-facing orientation.
 */
export function detectHand(landmarks: Point3D[] | null | undefined): HandDetectionInfo {
  if (!landmarks || landmarks.length < 21) {
    return {
      detected: false,
      palmCenter: { x: 0.5, y: 0.5, z: 0 },
      handScale: 0,
      facingCamera: false,
      wrist: { x: 0.5, y: 0.5, z: 0 },
    };
  }

  const wrist = landmarks[WRIST];
  const indexMcp = landmarks[INDEX_MCP];
  const middleMcp = landmarks[MIDDLE_MCP];
  const ringMcp = landmarks[RING_MCP];
  const pinkyMcp = landmarks[PINKY_MCP];

  const palmCenter: Point3D = {
    x: (wrist.x + indexMcp.x + middleMcp.x + ringMcp.x + pinkyMcp.x) / 5,
    y: (wrist.y + indexMcp.y + middleMcp.y + ringMcp.y + pinkyMcp.y) / 5,
    z: (wrist.z + indexMcp.z + middleMcp.z + ringMcp.z + pinkyMcp.z) / 5,
  };

  const handScale = distance2D(wrist, middleMcp);
  const palmWidth = distance2D(indexMcp, pinkyMcp);

  // When the hand faces the camera (palm or back), palm width is substantial relative to palm height.
  // Edge-on hands have a collapsed palmWidth / handScale ratio.
  const facingCamera = handScale > 0.04 && palmWidth / handScale > 0.35;

  return {
    detected: true,
    palmCenter,
    handScale,
    facingCamera,
    wrist,
  };
}

/**
 * Evaluates whether a non-thumb finger is extended using joint angles and wrist-relative distances.
 */
function isFingerExtended(
  landmarks: Point3D[],
  mcpIdx: number,
  pipIdx: number,
  dipIdx: number,
  tipIdx: number,
  handScale: number
): boolean {
  const wrist = landmarks[WRIST];
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[pipIdx];
  const dip = landmarks[dipIdx];
  const tip = landmarks[tipIdx];

  const distWristTip = distance2D(wrist, tip);
  const distWristPip = distance2D(wrist, pip);
  const distWristMcp = distance2D(wrist, mcp);

  const pipAngle = angleBetweenDegrees(mcp, pip, dip);
  const dipAngle = angleBetweenDegrees(pip, dip, tip);

  // Extended finger: tip is meaningfully farther from wrist than PIP & MCP,
  // and PIP/DIP joints are relatively straight.
  const distanceExtended =
    distWristTip > distWristPip + handScale * 0.14 &&
    distWristTip > distWristMcp + handScale * 0.35;

  const angleExtended = pipAngle > 142 && dipAngle > 145;

  return distanceExtended && angleExtended;
}

/**
 * Evaluates whether the thumb is extended using palm-scale-normalized distance and IP/MCP angles.
 */
function isThumbExtended(
  landmarks: Point3D[],
  handScale: number,
  _handedness: HandednessLabel
): boolean {
  const cmc = landmarks[THUMB_CMC];
  const mcp = landmarks[THUMB_MCP];
  const ip = landmarks[THUMB_IP];
  const tip = landmarks[THUMB_TIP];
  const indexMcp = landmarks[INDEX_MCP];
  const pinkyMcp = landmarks[PINKY_MCP];

  const distTipToPinkyMcp = distance2D(tip, pinkyMcp);
  const distTipToIndexMcp = distance2D(tip, indexMcp);
  const distIpToPinkyMcp = distance2D(ip, pinkyMcp);
  const ipAngle = angleBetweenDegrees(mcp, ip, tip);
  const mcpAngle = angleBetweenDegrees(cmc, mcp, ip);

  // Thumb is extended if tip is far from pinky MCP and index MCP relative to hand scale,
  // and thumb joints are straight.
  const farFromPalm =
    distTipToPinkyMcp > handScale * 1.05 &&
    distTipToPinkyMcp > distIpToPinkyMcp + handScale * 0.08 &&
    distTipToIndexMcp > handScale * 0.45;

  const straightThumb = ipAngle > 140 && mcpAngle > 135;

  // Also check 3D distance in case of slight tilt
  const dist3d = distance3D(tip, pinkyMcp) > handScale * 1.08;

  return farFromPalm && straightThumb && dist3d;
}

/**
 * Determines the open/folded state of all five fingers from 21 MediaPipe landmarks.
 */
export function detectFingerStates(
  landmarks: Point3D[],
  handedness: HandednessLabel = 'Unknown'
): FingerStates {
  const handInfo = detectHand(landmarks);
  if (!handInfo.detected || handInfo.handScale <= 1e-4) {
    return {
      thumb: false,
      index: false,
      middle: false,
      ring: false,
      pinky: false,
    };
  }

  const scale = handInfo.handScale;

  return {
    thumb: isThumbExtended(landmarks, scale, handedness),
    index: isFingerExtended(landmarks, INDEX_MCP, INDEX_PIP, INDEX_DIP, INDEX_TIP, scale),
    middle: isFingerExtended(landmarks, MIDDLE_MCP, MIDDLE_PIP, MIDDLE_DIP, MIDDLE_TIP, scale),
    ring: isFingerExtended(landmarks, RING_MCP, RING_PIP, RING_DIP, RING_TIP, scale),
    pinky: isFingerExtended(landmarks, PINKY_MCP, PINKY_PIP, PINKY_DIP, PINKY_TIP, scale),
  };
}

/**
 * Counts how many fingers are currently extended.
 */
export function countExtendedFingers(fingerStates: FingerStates): number {
  let count = 0;
  if (fingerStates.thumb) count++;
  if (fingerStates.index) count++;
  if (fingerStates.middle) count++;
  if (fingerStates.ring) count++;
  if (fingerStates.pinky) count++;
  return count;
}

/**
 * Recognizes the canonical 3-finger magic gesture:
 * - Hand facing camera
 * - Exactly 3 fingers extended (primary: index, middle, ring extended; thumb & pinky folded)
 */
export function recognizeThreeFingerGesture(
  landmarks: Point3D[] | null | undefined,
  handedness: HandednessLabel = 'Unknown'
): ThreeFingerRecognitionResult {
  const handInfo = detectHand(landmarks);
  if (!handInfo.detected || !landmarks) {
    return {
      isThreeFingerGesture: false,
      confidence: 0,
      fingerStates: {
        thumb: false,
        index: false,
        middle: false,
        ring: false,
        pinky: false,
      },
      extendedCount: 0,
      handInfo,
    };
  }

  const fingerStates = detectFingerStates(landmarks, handedness);
  const extendedCount = countExtendedFingers(fingerStates);

  // Canonical 3-finger salute: thumb folded, index/middle/ring extended, pinky folded
  const isCanonicalThree =
    !fingerStates.thumb &&
    fingerStates.index &&
    fingerStates.middle &&
    fingerStates.ring &&
    !fingerStates.pinky;

  // Alternative natural 3-finger pose (thumb, index, middle extended)
  const isAltThree =
    fingerStates.thumb &&
    fingerStates.index &&
    fingerStates.middle &&
    !fingerStates.ring &&
    !fingerStates.pinky;

  const isThreeFingerGesture =
    handInfo.facingCamera && extendedCount === 3 && (isCanonicalThree || isAltThree);

  let confidence = 0;
  if (isThreeFingerGesture) {
    confidence = isCanonicalThree ? 1.0 : 0.88;
  } else if (handInfo.facingCamera && extendedCount === 3) {
    confidence = 0.5;
  }

  return {
    isThreeFingerGesture,
    confidence,
    fingerStates,
    extendedCount,
    handInfo,
  };
}

/**
 * Recognizes the "2 jari kelingking" gesture:
 * - Two hands visible, each extending its pinky finger (with index/middle/ring folded), OR
 * - Single hand extending 2 fingers where one of them is the pinky (e.g. pinky + index or pinky + thumb).
 */
export function recognizeTwoPinkyGesture(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): TwoPinkyRecognitionResult {
  if (!handsLandmarks || handsLandmarks.length === 0) {
    return {
      isTwoPinkyGesture: false,
      confidence: 0,
      palmCenter: { x: 0.5, y: 0.5, z: 0 },
    };
  }

  // Case 1: Two hands, both showing pinky finger extended
  if (handsLandmarks.length >= 2) {
    const h1 = detectHand(handsLandmarks[0]);
    const h2 = detectHand(handsLandmarks[1]);
    if (h1.detected && h2.detected) {
      const f1 = detectFingerStates(handsLandmarks[0], handednessList[0] ?? 'Unknown');
      const f2 = detectFingerStates(handsLandmarks[1], handednessList[1] ?? 'Unknown');
      const c1 = countExtendedFingers(f1);
      const c2 = countExtendedFingers(f2);

      const h1PinkyOnly = f1.pinky && !f1.index && !f1.middle && !f1.ring && c1 <= 2;
      const h2PinkyOnly = f2.pinky && !f2.index && !f2.middle && !f2.ring && c2 <= 2;

      if (h1PinkyOnly && h2PinkyOnly) {
        return {
          isTwoPinkyGesture: true,
          confidence: 1.0,
          palmCenter: {
            x: (h1.palmCenter.x + h2.palmCenter.x) / 2,
            y: (h1.palmCenter.y + h2.palmCenter.y) / 2,
            z: (h1.palmCenter.z + h2.palmCenter.z) / 2,
          },
        };
      }
    }
  }

  // Case 2: Single hand with 2 fingers extended including pinky
  for (let i = 0; i < handsLandmarks.length; i++) {
    const info = detectHand(handsLandmarks[i]);
    if (!info.detected || !info.facingCamera) continue;
    const states = detectFingerStates(handsLandmarks[i], handednessList[i] ?? 'Unknown');
    const count = countExtendedFingers(states);
    if (count === 2 && states.pinky) {
      return {
        isTwoPinkyGesture: true,
        confidence: 0.9,
        palmCenter: info.palmCenter,
      };
    }
  }

  return {
    isTwoPinkyGesture: false,
    confidence: 0,
    palmCenter: { x: 0.5, y: 0.5, z: 0 },
  };
}

export interface StabilityUpdateResult {
  shouldTrigger: boolean;
  stabilityProgress: number; // 0 to 1
  inCooldown: boolean;
  cooldownRemainingMs: number;
}

/**
 * Debounces gesture detection over time and enforces a post-activation cooldown
 * so a held 3-finger pose triggers the skill cleanly once per cast.
 */
export class GestureStabilityDetector {
  private holdDurationMs: number;
  private cooldownMs: number;
  private gracePeriodMs: number;

  private gestureStartTime: number | null = null;
  private lastValidTime: number | null = null;
  private lastTriggerTime: number | null = null;
  private waitingForRelease = false;

  constructor(options?: {
    holdDurationMs?: number;
    cooldownMs?: number;
    gracePeriodMs?: number;
  }) {
    this.holdDurationMs = options?.holdDurationMs ?? 380;
    this.cooldownMs = options?.cooldownMs ?? 5200;
    this.gracePeriodMs = options?.gracePeriodMs ?? 140;
  }

  public update(isGestureActive: boolean, now: number = performance.now()): StabilityUpdateResult {
    const cooldownElapsed =
      this.lastTriggerTime !== null ? now - this.lastTriggerTime : Infinity;
    const inCooldown = cooldownElapsed < this.cooldownMs;
    const cooldownRemainingMs = inCooldown
      ? Math.max(0, this.cooldownMs - cooldownElapsed)
      : 0;

    if (!isGestureActive) {
      // Allow brief tracking jitter within gracePeriodMs
      if (this.lastValidTime !== null && now - this.lastValidTime > this.gracePeriodMs) {
        this.gestureStartTime = null;
        this.waitingForRelease = false;
      }
      return {
        shouldTrigger: false,
        stabilityProgress: 0,
        inCooldown,
        cooldownRemainingMs,
      };
    }

    this.lastValidTime = now;

    if (inCooldown || this.waitingForRelease) {
      return {
        shouldTrigger: false,
        stabilityProgress: 0,
        inCooldown,
        cooldownRemainingMs,
      };
    }

    if (this.gestureStartTime === null) {
      this.gestureStartTime = now;
    }

    const heldMs = now - this.gestureStartTime;
    const stabilityProgress = Math.min(1, heldMs / this.holdDurationMs);

    if (heldMs >= this.holdDurationMs) {
      this.lastTriggerTime = now;
      this.gestureStartTime = null;
      this.waitingForRelease = true;
      return {
        shouldTrigger: true,
        stabilityProgress: 1,
        inCooldown: true,
        cooldownRemainingMs: this.cooldownMs,
      };
    }

    return {
      shouldTrigger: false,
      stabilityProgress,
      inCooldown: false,
      cooldownRemainingMs: 0,
    };
  }

  public reset(): void {
    this.gestureStartTime = null;
    this.lastValidTime = null;
    this.lastTriggerTime = null;
    this.waitingForRelease = false;
  }
}
