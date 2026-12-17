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

import type { SpellType } from './spellRegistry';

export type { SpellType };

export type LiveEffectType = 'none' | 'rain_cloud' | 'love_spam' | 'disco' | 'monkey_face';

export interface LiveEffectRecognition {
  effect: LiveEffectType;
  origin: Point3D;
}

export interface TwoPinkyRecognitionResult {
  isTwoPinkyGesture: boolean;
  confidence: number;
  palmCenter: Point3D;
}

export type SingleHandPose =
  | 'thumb_up'
  | 'thumb_down'
  | 'index_only'
  | 'peace'
  | 'pistol'
  | 'three_magic'
  | 'ily'
  | 'four'
  | 'five'
  | 'other';

export interface SpellRecognitionResult {
  spellType: SpellType;
  palmCenter: Point3D;
  confidence: number;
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

function detectThumbDirection(
  landmarks: Point3D[],
  info: HandDetectionInfo,
  states: FingerStates
): 'up' | 'down' | null {
  if (!info.detected || states.index || states.middle || states.ring || states.pinky) {
    return null;
  }

  const thumbTip = landmarks[THUMB_TIP];
  const thumbMcp = landmarks[THUMB_MCP];
  const wrist = landmarks[WRIST];
  const pinkyMcp = landmarks[PINKY_MCP];

  const thumbOut = distance2D(thumbTip, pinkyMcp) > info.handScale * 0.72;
  if (!thumbOut) return null;

  // +y is downward in normalized camera coordinates
  if (
    thumbTip.y > thumbMcp.y + info.handScale * 0.25 &&
    thumbTip.y > wrist.y + info.handScale * 0.05
  ) {
    return 'down';
  }
  if (
    thumbTip.y < thumbMcp.y - info.handScale * 0.25 &&
    thumbTip.y < wrist.y - info.handScale * 0.05
  ) {
    return 'up';
  }
  return null;
}

/**
 * Classifies a single hand's landmarks into one of the canonical mutually-exclusive poses.
 */
export function classifySingleHandPose(
  landmarks: Point3D[] | null | undefined,
  handedness: HandednessLabel = 'Unknown'
): { pose: SingleHandPose; handInfo: HandDetectionInfo } {
  const handInfo = detectHand(landmarks);
  if (!handInfo.detected || !landmarks) {
    return { pose: 'other', handInfo };
  }

  const states = detectFingerStates(landmarks, handedness);
  const thumbDir = detectThumbDirection(landmarks, handInfo, states);
  if (thumbDir === 'up') return { pose: 'thumb_up', handInfo };
  if (thumbDir === 'down') return { pose: 'thumb_down', handInfo };

  if (!handInfo.facingCamera) {
    return { pose: 'other', handInfo };
  }

  const { thumb: t, index: i, middle: m, ring: r, pinky: p } = states;

  if (!t && i && !m && !r && !p) return { pose: 'index_only', handInfo };
  if (!t && i && m && !r && !p) return { pose: 'peace', handInfo };
  if (t && i && !m && !r && !p) {
    const spreadDist = distance2D(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);
    // Keep wide separation from single-hand finger-heart pinch (< 0.45 * handScale)
    if (spreadDist > handInfo.handScale * 0.7) {
      return { pose: 'pistol', handInfo };
    }
    return { pose: 'other', handInfo };
  }
  if ((!t && i && m && r && !p) || (t && i && m && !r && !p)) {
    return { pose: 'three_magic', handInfo };
  }
  if (t && i && !m && !r && p) return { pose: 'ily', handInfo };
  if (!t && i && m && r && p) return { pose: 'four', handInfo };
  if (t && i && m && r && p) return { pose: 'five', handInfo };

  return { pose: 'other', handInfo };
}

const TWO_HAND_POSE_TO_SPELL: Readonly<Record<string, SpellType>> = {
  'index_only+index_only': 'tri_riski',
  'thumb_up+thumb_up': 'firda',
  'peace+peace': 'holifatus',
  'pistol+pistol': 'sofiatul',
  'five+index_only': 'faiz',
  'three_magic+three_magic': 'neny',
  'four+four': 'jaka',
  'five+five': 'rohimatul',
  'index_only+thumb_up': 'abdulloh',
  'peace+thumb_up': 'agung',
  'index_only+peace': 'dandy',
  'five+four': 'sirojuddin',
};

const ONE_HAND_POSE_TO_SPELL: Readonly<Record<Exclude<SingleHandPose, 'other'>, SpellType>> = {
  three_magic: 'maganghub',
  index_only: 'haikal',
  thumb_up: 'fadillah',
  thumb_down: 'agiel',
  peace: 'windi',
  pistol: 'rizqiya',
  ily: 'kun_fadhilah',
  four: 'lailatul',
  five: 'fatmawati',
};

/**
 * Evaluates all detected hands against the Jari Password spell table.
 * Two-hand spells are prioritized over single-hand spells to prevent collisions.
 */
export function recognizeSpellGesture(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): SpellRecognitionResult | null {
  if (!handsLandmarks || handsLandmarks.length === 0) return null;

  const twoPinky = recognizeTwoPinkyGesture(handsLandmarks, handednessList);
  const classified = handsLandmarks.map((lm, idx) =>
    classifySingleHandPose(lm, handednessList[idx] ?? 'Unknown')
  );

  // 1. Two-hand passwords (2 Kelingking or 2-hand pose combinations)
  if (handsLandmarks.length >= 2) {
    if (twoPinky.isTwoPinkyGesture && twoPinky.confidence >= 1.0) {
      return {
        spellType: 'dafa_intro',
        palmCenter: twoPinky.palmCenter,
        confidence: twoPinky.confidence,
      };
    }

    const first = classified[0];
    const second = classified[1];
    if (first.pose !== 'other' && second.pose !== 'other') {
      const pairKey = [first.pose, second.pose].sort().join('+');
      const matchedTwoHand = TWO_HAND_POSE_TO_SPELL[pairKey];
      if (matchedTwoHand) {
        return {
          spellType: matchedTwoHand,
          palmCenter: {
            x: (first.handInfo.palmCenter.x + second.handInfo.palmCenter.x) / 2,
            y: (first.handInfo.palmCenter.y + second.handInfo.palmCenter.y) / 2,
            z: (first.handInfo.palmCenter.z + second.handInfo.palmCenter.z) / 2,
          },
          confidence: 1.0,
        };
      }
    }
  }

  // 2. Single-hand passwords (including 1-hand 2-finger pinky fallback for Dafa)
  if (twoPinky.isTwoPinkyGesture) {
    return {
      spellType: 'dafa_intro',
      palmCenter: twoPinky.palmCenter,
      confidence: twoPinky.confidence,
    };
  }

  for (const item of classified) {
    if (item.pose !== 'other') {
      const matchedSingle = ONE_HAND_POSE_TO_SPELL[item.pose];
      return {
        spellType: matchedSingle,
        palmCenter: item.handInfo.palmCenter,
        confidence: 1.0,
      };
    }
  }

  return null;
}

/**
 * Detects 2 thumbs pointing downward (other 4 fingers folded on both hands).
 */
export function recognizeTwoThumbsDown(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): boolean {
  if (!handsLandmarks || handsLandmarks.length < 2) return false;

  for (let i = 0; i < 2; i++) {
    const lm = handsLandmarks[i];
    const info = detectHand(lm);
    if (!info.detected) return false;
    const states = detectFingerStates(lm, handednessList[i] ?? 'Unknown');
    if (detectThumbDirection(lm, info, states) !== 'down') return false;
  }

  return true;
}

/**
 * Detects a heart/love gesture (either two-hand heart or single-hand finger heart)
 * and returns the center of the heart's hole for spawning hearts.
 */
export function recognizeHeartGesture(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): { detected: boolean; center: Point3D } {
  if (!handsLandmarks || handsLandmarks.length === 0) {
    return { detected: false, center: { x: 0.5, y: 0.5, z: 0 } };
  }

  // Case 1: Two-hand heart (index tips near each other, thumb tips near each other below index)
  if (handsLandmarks.length >= 2) {
    const h0 = handsLandmarks[0];
    const h1 = handsLandmarks[1];
    if (h0.length >= 21 && h1.length >= 21) {
      const idxDist = distance2D(h0[INDEX_TIP], h1[INDEX_TIP]);
      const thumbDist = distance2D(h0[THUMB_TIP], h1[THUMB_TIP]);
      const avgIndexY = (h0[INDEX_TIP].y + h1[INDEX_TIP].y) / 2;
      const avgThumbY = (h0[THUMB_TIP].y + h1[THUMB_TIP].y) / 2;

      if (idxDist < 0.15 && thumbDist < 0.15 && avgThumbY > avgIndexY + 0.02) {
        const cx =
          (h0[INDEX_TIP].x + h1[INDEX_TIP].x + h0[THUMB_TIP].x + h1[THUMB_TIP].x) / 4;
        const cy = (avgIndexY + avgThumbY) / 2;
        return { detected: true, center: { x: cx, y: cy, z: 0 } };
      }
    }
  }

  // Case 2: Single-hand Korean finger-heart (thumb tip & index tip crossed/touching, others folded)
  for (let i = 0; i < handsLandmarks.length; i++) {
    const lm = handsLandmarks[i];
    const info = detectHand(lm);
    if (!info.detected) continue;
    const states = detectFingerStates(lm, handednessList[i] ?? 'Unknown');
    if (states.middle || states.ring || states.pinky) continue;

    const pinchDist = distance2D(lm[THUMB_TIP], lm[INDEX_TIP]);
    if (pinchDist < info.handScale * 0.45 && lm[INDEX_TIP].y < lm[WRIST].y) {
      return {
        detected: true,
        center: {
          x: (lm[THUMB_TIP].x + lm[INDEX_TIP].x) / 2,
          y: (lm[THUMB_TIP].y + lm[INDEX_TIP].y) / 2 - info.handScale * 0.15,
          z: 0,
        },
      };
    }
  }

  return { detected: false, center: { x: 0.5, y: 0.5, z: 0 } };
}

/**
 * Detects both hands showing the rock/metal sign (index + pinky extended, middle + ring folded).
 */
export function recognizeTwoMetalGesture(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): boolean {
  if (!handsLandmarks || handsLandmarks.length < 2) return false;

  for (let i = 0; i < 2; i++) {
    const lm = handsLandmarks[i];
    const info = detectHand(lm);
    if (!info.detected) return false;

    const states = detectFingerStates(lm, handednessList[i] ?? 'Unknown');
    if (!states.index || !states.pinky || states.middle || states.ring) {
      return false;
    }
  }

  return true;
}

/**
 * Detects a middle-finger-only gesture (middle extended, index/ring/pinky folded).
 */
export function recognizeMiddleFingerGesture(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): boolean {
  if (!handsLandmarks || handsLandmarks.length === 0) return false;

  for (let i = 0; i < handsLandmarks.length; i++) {
    const lm = handsLandmarks[i];
    const info = detectHand(lm);
    if (!info.detected) continue;

    const states = detectFingerStates(lm, handednessList[i] ?? 'Unknown');
    if (states.middle && !states.index && !states.ring && !states.pinky) {
      return true;
    }
  }

  return false;
}

/**
 * Evaluates which live continuous effect gesture (if any) is currently held.
 */
export function recognizeLiveEffect(
  handsLandmarks: Point3D[][],
  handednessList: HandednessLabel[] = []
): LiveEffectRecognition {
  const heart = recognizeHeartGesture(handsLandmarks, handednessList);
  if (heart.detected) {
    return { effect: 'love_spam', origin: heart.center };
  }

  if (recognizeTwoMetalGesture(handsLandmarks, handednessList)) {
    return { effect: 'disco', origin: { x: 0.5, y: 0.5, z: 0 } };
  }

  if (recognizeTwoThumbsDown(handsLandmarks, handednessList)) {
    return { effect: 'rain_cloud', origin: { x: 0.5, y: 0.15, z: 0 } };
  }

  if (recognizeMiddleFingerGesture(handsLandmarks, handednessList)) {
    return { effect: 'monkey_face', origin: { x: 0.5, y: 0.36, z: 0 } };
  }

  return { effect: 'none', origin: { x: 0.5, y: 0.5, z: 0 } };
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
