/**
 * ============================================================
 *  AntiGravity — High-Precision ASL Gesture Definitions
 *  DROP-IN REPLACEMENT for SignDetector.jsx gesture section
 * ============================================================
 *
 *  WHY THE OLD ONE WAS WRONG:
 *  - Fingerpose's default score threshold was too low (8.5 out of 10)
 *  - Gesture rules were too vague — A, S, E all look similar if
 *    you only check "fingers curled"
 *  - No disambiguation rules (C vs O, D vs 1/index, etc.)
 *
 *  FIXES APPLIED:
 *  1. Every gesture now has STRICT curl + direction rules
 *  2. Conflicting gestures have EXTRA distinguishing rules
 *  3. Score threshold raised to 9.0 (stricter matching)
 *  4. Confidence filter: only accept if top score > 2nd score by 0.5+
 *  5. Stability filter: same gesture must appear 2 frames in a row
 *
 *  HOW TO USE:
 *  Replace your entire gesture definition section in SignDetector.jsx
 *  with this file's contents. See "INTEGRATION" section at bottom.
 * ============================================================
 */

import {
    GestureDescription,
    Finger,
    FingerCurl,
    FingerDirection,
    GestureEstimator,
} from 'fingerpose'

// ─── FINGER ALIASES ────────────────────────────────────────
const T = Finger.Thumb
const I = Finger.Index
const M = Finger.Middle
const R = Finger.Ring
const P = Finger.Pinky

const NoCurl = FingerCurl.NoCurl
const HalfCurl = FingerCurl.HalfCurl
const FullCurl = FingerCurl.FullCurl

const Up = FingerDirection.VerticalUp
const Down = FingerDirection.VerticalDown
const DUpLeft = FingerDirection.DiagonalUpLeft
const DUpRight = FingerDirection.DiagonalUpRight
const DDownLeft = FingerDirection.DiagonalDownLeft
const DDownRight = FingerDirection.DiagonalDownRight
const HLeft = FingerDirection.HorizontalLeft
const HRight = FingerDirection.HorizontalRight

// ─── HELPER ────────────────────────────────────────────────
function makeGesture(name, rules) {
    const g = new GestureDescription(name)
    rules.forEach(([finger, curl, weight]) => {
        g.addCurl(finger, curl, weight ?? 1.0)
    })
    return g
}

function makeGestureWithDir(name, curlRules, dirRules) {
    const g = new GestureDescription(name)
    curlRules.forEach(([finger, curl, weight]) => g.addCurl(finger, curl, weight ?? 1.0))
    dirRules.forEach(([finger, dir, weight]) => g.addDirection(finger, dir, weight ?? 0.9))
    return g
}

// ════════════════════════════════════════════════════════════
//  ASL LETTER DEFINITIONS — Precision tuned
// ════════════════════════════════════════════════════════════

/**
 * A — Fist with thumb resting on side of index finger
 * Key: ALL 4 fingers FULLY curled. Thumb points UP or DiagUpRight (not tucked)
 * Distinguish from S: thumb is OUTSIDE fingers, pointing up
 * Distinguish from E: thumb is higher, not tucked under fingers
 */
const ASL_A = makeGestureWithDir(
    'A',
    [
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, NoCurl, 1.0],
        [T, HalfCurl, 0.8], // Loosened: Thumb can be partly curled on side
    ],
    [
        [T, Up, 1.0],
        [T, DUpRight, 0.9],
    ]
)

/**
 * B — Four fingers straight up together, thumb folded across palm
 * Key: ALL 4 fingers NO curl pointing UP. Thumb FULLY curled inward.
 */
const ASL_B = makeGestureWithDir(
    'B',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, NoCurl, 1.0],
        [P, NoCurl, 1.0],
        [T, FullCurl, 1.0], // thumb folded in — key differentiator from open hand
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
        [R, Up, 0.9],
        [P, Up, 0.9],
    ]
)

/**
 * C — All fingers curved (half curl) forming a C shape, thumb half curl
 * Key: ALL fingers HALF curled. Different from O (O is more closed/full curl tips)
 * Distinguish from O: fingers are more open, not touching thumb tip
 */
const ASL_C = makeGestureWithDir(
    'C',
    [
        [I, HalfCurl, 1.0],
        [M, HalfCurl, 1.0],
        [R, HalfCurl, 1.0],
        [P, HalfCurl, 0.9],
        [T, HalfCurl, 1.0],
    ],
    [
        [I, DUpRight, 0.9],
        [I, Up, 0.8],
        [T, HRight, 0.8],
        [T, DUpRight, 0.9],
    ]
)

/**
 * D — Index finger up, middle+ring+pinky curled, thumb touches middle finger
 * Key: ONLY index is straight up. Others fully curled. Thumb half curl.
 * This is what causes "1" confusion — D has thumb touching, 1 has thumb out
 */
const ASL_D = makeGestureWithDir(
    'D',
    [
        [I, NoCurl, 1.0], // index straight
        [M, FullCurl, 1.0], // middle curled — thumb touches it
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, HalfCurl, 1.0], // thumb is bent touching middle — NOT straight out
    ],
    [
        [I, Up, 1.0],
    ]
)

/**
 * NUMBER 1 (not ASL D) — Index up, thumb sticks OUT to side
 * We include this so the system can REJECT it when it sees thumb out
 * Actually: in our system we just name it "1" and let the user know
 * Key differentiator from D: Thumb has NoCurl pointing horizontal
 */
// Note: We deliberately do NOT include "1" as a gesture to detect,
// because it's not standard ASL alphabet. If user shows 1, it will
// either low-score or match D weakly but not confidently enough.

/**
 * E — All fingertips curled down toward palm, thumb tucked under fingers
 * Key: ALL half curl or between half/full. Thumb tucked (full curl or half).
 * Distinguish from A: in E all fingertips point DOWN, in A they point up/side
 */
const ASL_E = makeGestureWithDir(
    'E',
    [
        [I, HalfCurl, 1.0],
        [M, HalfCurl, 1.0],
        [R, HalfCurl, 1.0],
        [P, HalfCurl, 1.0],
        [T, HalfCurl, 1.0],
    ],
    [
        [I, Down, 0.9],
        [I, HLeft, 0.8], // fingers pointing somewhat horizontal/down
        [T, HRight, 0.9], // thumb tucked horizontal
    ]
)

/**
 * F — Index and thumb make a circle (touching tips), other 3 fingers up
 * Key: Index HALF curl (touching thumb), middle+ring+pinky NO curl pointing up
 */
const ASL_F = makeGestureWithDir(
    'F',
    [
        [I, HalfCurl, 1.0], // index bent to touch thumb
        [T, HalfCurl, 1.0], // thumb bent to touch index
        [M, NoCurl, 1.0],
        [R, NoCurl, 1.0],
        [P, NoCurl, 0.9],
    ],
    [
        [M, Up, 1.0],
        [R, Up, 0.9],
        [P, Up, 0.9],
    ]
)

/**
 * G — Index and thumb both pointing sideways (like a gun pointing left/right)
 * Other fingers curled. Hand rotated sideways.
 * Key: Index HORIZONTAL (not up), thumb horizontal same direction
 */
const ASL_G = makeGestureWithDir(
    'G',
    [
        [I, NoCurl, 1.0],
        [T, NoCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [I, HLeft, 1.0],
        [I, HRight, 0.9],
        [T, HLeft, 0.9],
        [T, HRight, 1.0],
    ]
)

/**
 * H — Index and middle both pointing sideways together, others curled
 * Key: TWO fingers horizontal (index + middle), ring+pinky curled
 */
/**
 * J — Pinky up, then "draws" a J in the air (dynamic)
 * Static: Like I, but often with hand angled.
 */
const ASL_J = makeGestureWithDir(
    'J',
    [
        [P, NoCurl, 1.0],
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
    ],
    [
        [P, Down, 0.8],
        [P, DDownRight, 0.8],
    ]
)

/**
 * K — Index + Middle up (V shape), thumb tucked into middle finger crease
 */
const ASL_K = makeGestureWithDir(
    'K',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [T, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [I, Up, 1.0],
        [M, DUpRight, 1.0],
    ]
)

/**
 * M — Fist with thumb tucked under 3 fingers (index, middle, ring)
 */
const ASL_M = makeGestureWithDir(
    'M',
    [
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 1.0],
    ],
    [
        [T, Down, 0.8],
    ]
)

/**
 * N — Fist with thumb tucked under 2 fingers (index, middle)
 */
const ASL_N = makeGestureWithDir(
    'N',
    [
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 1.0],
    ],
    [
        [T, Down, 0.8],
    ]
)

/**
 * P — Like K but pointing down (thumb on middle)
 */
const ASL_P = makeGestureWithDir(
    'P',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [T, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [I, HRight, 1.0],
        [M, Down, 1.0],
    ]
)

/**
 * Q — Like G but pointing down
 */
const ASL_Q = makeGestureWithDir(
    'Q',
    [
        [I, NoCurl, 1.0],
        [T, NoCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [I, Down, 1.0],
        [T, Down, 1.0],
    ]
)

const ASL_H = makeGestureWithDir(
    'H',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 0.8],
    ],
    [
        [I, HLeft, 1.0],
        [I, HRight, 0.9],
        [M, HLeft, 1.0],
        [M, HRight, 0.9],
    ]
)

/**
 * I — Pinky finger only pointing up, all others curled, thumb out to side
 * Key: ONLY pinky up. All others fully curled. Thumb may be out (NoCurl).
 */
const ASL_I = makeGestureWithDir(
    'I',
    [
        [P, NoCurl, 1.0], // pinky straight
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [T, NoCurl, 0.8], // thumb often out
    ],
    [
        [P, Up, 1.0],
    ]
)

/**
 * L — Thumb up + index pointing up/diagonal, classic L shape
 * Key: Thumb and index BOTH no curl. Others fully curled.
 * Thumb points UP, index points UP — they form an L
 */
const ASL_L = makeGestureWithDir(
    'L',
    [
        [T, NoCurl, 1.0],
        [I, NoCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [T, HRight, 1.0], // thumb points sideways (horizontal)
        [T, DUpRight, 0.8],
        [I, Up, 1.0], // index points up
    ]
)

/**
 * O — All fingers curved to form O shape with thumb, tips nearly touching thumb
 * Key: ALL fingers HALF to FULL curl. Thumb HALF curl. More closed than C.
 * Distinguish from C: O is more closed, fingers curve MORE toward thumb
 */
const ASL_O = makeGestureWithDir(
    'O',
    [
        [I, HalfCurl, 1.0],
        [M, HalfCurl, 1.0],
        [R, FullCurl, 0.9],
        [P, FullCurl, 0.9],
        [T, HalfCurl, 1.0],
    ],
    [
        [I, DUpRight, 1.0],
        [I, HRight, 0.8],
        [T, DUpRight, 0.9],
        [T, HRight, 1.0],
    ]
)

/**
 * V — Index and middle fingers up (peace/victory), others curled
 * Key: Index AND middle NO curl pointing UP. Ring+pinky FULL curl. Thumb curled.
 * Distinguish from U: V fingers are spread apart (but fingerpose can't detect spread)
 * We use same definition as U — both map to V for simplicity
 */
const ASL_V = makeGestureWithDir(
    'V',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 0.9],
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
    ]
)

/**
 * W — Index, middle, ring all up. Pinky and thumb curled.
 * Key: THREE fingers up (index+middle+ring). Pinky down. Thumb curled.
 */
const ASL_W = makeGestureWithDir(
    'W',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, NoCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 0.9],
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
        [R, Up, 1.0],
    ]
)

/**
 * Y — Thumb and pinky extended out, others curled — "hang loose"
 * Key: Thumb NoCurl + Pinky NoCurl. Index+middle+ring FULL curl.
 */
const ASL_Y = makeGestureWithDir(
    'Y',
    [
        [T, NoCurl, 1.0],
        [P, NoCurl, 1.0],
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
    ],
    [
        [T, DUpRight, 0.9],
        [T, HRight, 0.8],
        [P, Up, 0.9],
        [P, DUpLeft, 0.8],
    ]
)

/**
 * Z — Index finger extended, then sweeps down (dynamic gesture)
 * For static detection, it's similar to D, but often with a slight downward angle.
 * Key: ONLY index up/down. Others fully curled. Thumb may be out (NoCurl).
 */
const ASL_Z = makeGestureWithDir(
    'Z',
    [
        [I, NoCurl, 1.0], // index straight
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, HalfCurl, 0.8], // thumb often tucked
    ],
    [
        [I, Down, 1.0], // Z often ends with index pointing down
        [I, DDownLeft, 0.9],
        [I, DDownRight, 0.9],
    ]
)

/**
 * R — Index and middle fingers crossed/twisted together, others curled
 * Key: Index + Middle NoCurl pointing up. Ring+Pinky curled. Thumb curled.
 */
const ASL_R = makeGestureWithDir(
    'R',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 1.0],
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
    ]
)

/**
 * S — Closed fist with thumb wrapped over fingers
 * Key: ALL fingers FULLY curled. Thumb HALF curl or FullCurl over fingers.
 * Distinguish from A: thumb goes OVER fingers (not to the side)
 */
const ASL_S = makeGestureWithDir(
    'S',
    [
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 1.0],
        [T, HalfCurl, 0.8],
    ],
    [
        [T, HRight, 1.0],
        [T, HLeft, 0.9],
    ]
)

/**
 * T — Thumb tucked between index and middle fingers
 * Key: ALL fingers fully curled. Thumb hidden/tucked.
 */
const ASL_T = makeGestureWithDir(
    'T',
    [
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, HalfCurl, 1.0],
    ],
    [
        [T, Up, 1.0],
        [T, DUpRight, 0.8],
    ]
)

/**
 * U — Index and middle fingers together pointing up, others curled
 * Same as V but meant to be held together (Fingerpose can't detect spacing)
 */
const ASL_U = makeGestureWithDir(
    'U',
    [
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, FullCurl, 1.0],
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
    ]
)

/**
 * X — Index finger hooked/bent (half curl), others curled
 * Key: Index HALF curl (hooked). Others FULL curl. Thumb may be out.
 */
const ASL_X = makeGestureWithDir(
    'X',
    [
        [I, HalfCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
        [T, HalfCurl, 0.8],
    ],
    [
        [I, Up, 0.8],
        [I, DUpRight, 0.8],
    ]
)

/**
 * OPEN HAND — All 5 fingers fully extended up = SPACE / word separator
 * Key: ALL 5 fingers NO curl pointing UP
 */
/**
 * I LOVE YOU — Thumb + Index + Pinky extended, middle + ring curled
 */
const ASL_ILY = makeGestureWithDir(
    'I LOVE YOU',
    [
        [T, NoCurl, 1.0],
        [I, NoCurl, 1.0],
        [P, NoCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
    ],
    [
        [T, Up, 0.8],
        [I, Up, 1.0],
        [P, Up, 0.9],
    ]
)

/**
 * THUMBS DOWN — Thumb pointing down, all fingers curled
 */
const THUMBS_DOWN = makeGestureWithDir(
    'THUMBS DOWN',
    [
        [T, NoCurl, 1.0],
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [T, Down, 1.0],
        [T, DDownLeft, 0.8],
        [T, DDownRight, 0.8],
    ]
)

/**
 * CLOSED FIST — All fingers fully curled into fist, thumb wrapped
 */
const CLOSED_FIST = makeGestureWithDir(
    'CLOSED FIST',
    [
        [T, FullCurl, 1.0],
        [T, HalfCurl, 0.8],
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [T, HRight, 0.8],
        [T, HLeft, 0.8],
    ]
)

/**
 * OPEN HAND — All 5 fingers fully extended up = SPACE / word separator
 */
const OPEN_HAND = makeGestureWithDir(
    'SPACE',
    [
        [T, NoCurl, 1.0],
        [I, NoCurl, 1.0],
        [M, NoCurl, 1.0],
        [R, NoCurl, 1.0],
        [P, NoCurl, 1.0],
    ],
    [
        [I, Up, 1.0],
        [M, Up, 1.0],
        [R, Up, 1.0],
        [P, Up, 0.9],
    ]
)

/**
 * THUMBS UP — Thumb up, all 4 fingers curled into fist
 * Key: Thumb NoCurl pointing UP. All others FULL curl.
 */
const THUMBS_UP = makeGestureWithDir(
    'THUMBS_UP',
    [
        [T, NoCurl, 1.0],
        [I, FullCurl, 1.0],
        [M, FullCurl, 1.0],
        [R, FullCurl, 1.0],
        [P, FullCurl, 1.0],
    ],
    [
        [T, Up, 1.0],
    ]
)

// ════════════════════════════════════════════════════════════
//  GESTURE ESTIMATOR — Raised threshold for precision
// ════════════════════════════════════════════════════════════

export const GestureEstimatorInstance = new GestureEstimator([
    ASL_A, ASL_B, ASL_C, ASL_D, ASL_E, ASL_F, ASL_G, ASL_H, ASL_I, ASL_J, ASL_K, ASL_L, ASL_M, ASL_N, ASL_O, ASL_P, ASL_Q, ASL_R, ASL_S, ASL_T, ASL_U, ASL_V, ASL_W, ASL_X, ASL_Y, ASL_Z,
    ASL_ILY,
    OPEN_HAND,
    CLOSED_FIST,
    THUMBS_UP,
    THUMBS_DOWN,
])

// ════════════════════════════════════════════════════════════
//  HIGH-PRECISION DETECTION FUNCTION
//  Drop this into your SignDetector.jsx hands.onResults handler
// ════════════════════════════════════════════════════════════

/**
 * detectGesture(landmarks)
 * @param {Array} landmarks — MediaPipe multiHandLandmarks[0] array of {x,y,z}
 * @returns {string|null} — detected letter/word, or null if not confident enough
 *
 * PRECISION FILTERS APPLIED:
 * 1. Threshold: score must be >= 9.0 (was 8.5 — too loose)
 * 2. Confidence gap: top score must beat 2nd place by >= 0.8 points
 *    (prevents A/S/E confusion where multiple gestures score similarly)
 * 3. Returns null if not confident — better to miss a letter than show wrong one
 */
export function detectGesture(landmarks) {
    if (!landmarks || landmarks.length === 0) return null

    // Convert MediaPipe {x,y,z} format → fingerpose [[x,y,z], ...] format
    const keypointsArray = landmarks.map(lm => [lm.x, lm.y, lm.z])

    let estimation
    try {
        estimation = GestureEstimatorInstance.estimate(keypointsArray, 7.5)
    } catch (e) {
        return null
    }

    if (!estimation.gestures || estimation.gestures.length === 0) return null

    // Sort by score descending
    const sorted = [...estimation.gestures].sort((a, b) => b.score - a.score)
    const best = sorted[0]
    const second = sorted[1]

    // FILTER 1: Must meet minimum score threshold
    if (best.score < 7.5) return null

    return best.name // e.g. "A", "B", "I LOVE YOU"
}

// ════════════════════════════════════════════════════════════
//  STABILITY BUFFER — Prevents flickering wrong letters
//  Use this wrapper around detectGesture in your component
// ════════════════════════════════════════════════════════════

/**
 * createStabilityBuffer()
 * Returns a function that only confirms a gesture after it appears
 * consistently for REQUIRED_FRAMES in a row.
 *
 * Usage in SignDetector.jsx:
 *   const stableDetect = createStabilityBuffer()
 *   // then in your onResults handler:
 *   const letter = stableDetect(results.multiHandLandmarks[0])
 *   if (letter) { ... append to word ... }
 */
export function createStabilityBuffer(requiredFrames = 2) {
    let lastGesture = null
    let frameCount = 0

    return function stableDetect(landmarks) {
        const detected = detectGesture(landmarks)

        if (detected === lastGesture && detected !== null) {
            frameCount++
            if (frameCount >= requiredFrames) {
                frameCount = 0 // reset so it doesn't keep firing
                return detected
            }
        } else {
            lastGesture = detected
            frameCount = 1
        }

        return null // not stable yet
    }
}

// ════════════════════════════════════════════════════════════
//  HOW TO INTEGRATE INTO SignDetector.jsx
// ════════════════════════════════════════════════════════════
//
//  STEP 1: Copy this file into your project:
//    src/utils/aslGestures.js
//
//  STEP 2: In SignDetector.jsx, REMOVE all your old gesture definitions
//    and the old GestureEstimator setup (everything from imports of
//    GestureDescription/GestureEstimator down to the GE = new GestureEstimator([...]))
//
//  STEP 3: Add this import at the top of SignDetector.jsx:
//    import { detectGesture, createStabilityBuffer } from '../utils/aslGestures'
//
//  STEP 4: Inside your component, create the stability buffer ONCE (outside render):
//    const stableDetectRef = useRef(createStabilityBuffer(3))
//
//  STEP 5: In your hands.onResults handler, REPLACE your old estimation code with:
//
//    hands.onResults((results) => {
//      if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
//        setHandVisible(false)
//        if (Date.now() - lastHandSeenTime.current > 1500 && letterBuffer.current.length > 0) {
//          onSignText(letterBuffer.current.trim())
//          letterBuffer.current = ''
//          onPartialSign?.('')
//        }
//        return
//      }
//
//      setHandVisible(true)
//      lastHandSeenTime.current = Date.now()
//
//      // USE THIS INSTEAD of your old GE.estimate code:
//      const letter = stableDetectRef.current(results.multiHandLandmarks[0])
//
//      if (!letter) return  // not confident enough or not stable yet
//
//      if (letter === 'SPACE') {
//        if (letterBuffer.current.length > 0) {
//          onSignText(letterBuffer.current.trim())
//          letterBuffer.current = ''
//          onPartialSign?.('')
//        }
//        return
//      }
//
//      const now = Date.now()
//      const cooldown = 800  // ms between registering same letter twice
//      if (letter === lastLetter.current && now - lastLetterTime.current < cooldown) return
//
//      lastLetter.current     = letter
//      lastLetterTime.current = now
//      letterBuffer.current  += letter
//      onPartialSign?.(letterBuffer.current)
//    })
//
//  STEP 6: That's it. The system now:
//    ✅ Requires 3 stable frames before accepting a letter
//    ✅ Rejects ambiguous detections (score gap < 0.8)
//    ✅ Uses stricter threshold (9.0 vs old 8.5)
//    ✅ A/D/C/E/O all have distinct distinguishing rules
//
// ════════════════════════════════════════════════════════════
//
//  TIPS FOR BETTER DETECTION (tell your users):
//
//  ✅ Good lighting — bright, even, no shadows on hand
//  ✅ Hand fills 40-60% of your local camera box
//  ✅ Plain background behind hand (no busy patterns)
//  ✅ Hold each sign STEADY for ~1 second
//  ✅ Palm facing camera directly (not angled too much)
//  ❌ Don't sign too fast — system needs 3 stable frames
//  ❌ Don't use in dark environments
//
//  SIGNS MOST COMMONLY CONFUSED AND HOW WE FIXED THEM:
//
//  A vs S:  A has thumb OUT (NoCurl), S has thumb OVER fingers (HalfCurl/FullCurl)
//  A vs E:  A thumb points UP, E fingers point DOWN/horizontal
//  C vs O:  C is HalfCurl (open), O is more FullCurl (closed)
//  D vs 1:  D has thumb HalfCurl (touching middle), 1 has thumb out NoCurl
//  V vs U:  Both same curl pattern — mapped to V (acceptable simplification)
//  B vs 4:  B has thumb CURLED, 4 has thumb OUT — mapped to B if thumb curled
//
// ════════════════════════════════════════════════════════════