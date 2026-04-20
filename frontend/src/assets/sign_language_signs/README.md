# AntiGravity — Sign Language Reference Images

## How to Use These in Your Project

Each image filename = the word that sign represents.
When your MediaPipe detects a matching hand pattern, display that word.

### Integration Approach
Instead of (or alongside) fingerpose letter detection, use these as
**visual reference cards** to show users what signs to make.

### Recommended: Landmark-Based Word Matching

Add this to your SignDetector.jsx for whole-word signs:

```js
// Word signs mapped to their landmark patterns
// Each pattern is: [finger states] where 0=curled, 1=half, 2=straight
// Order: [Thumb, Index, Middle, Ring, Pinky]
const WORD_SIGNS = {
  'I_LOVE_YOU': { thumb: 2, index: 2, middle: 0, ring: 0, pinky: 2 },
  'YES':        { thumb: 2, index: 0, middle: 0, ring: 0, pinky: 0 }, // fist nod
  'NO':         { thumb: 0, index: 2, middle: 2, ring: 0, pinky: 0 },
  'OKAY':       { thumb: 1, index: 1, middle: 2, ring: 2, pinky: 2 },
  'STOP':       { thumb: 2, index: 2, middle: 2, ring: 2, pinky: 2 }, // open hand vertical
  'GOOD':       { thumb: 2, index: 2, middle: 2, ring: 2, pinky: 2 }, // flat hand
  'THANK_YOU':  { thumb: 2, index: 2, middle: 2, ring: 2, pinky: 2 }, // flat hand from chin
}
```

## Sign List

| Filename | Sign Word | Hand Shape Description |
|---|---|---|
| i_love_you.png | I LOVE YOU | Thumb + Index + Pinky extended |
| i.png | I / ME | Index finger pointing to self |
| you.png | YOU | Index finger pointing outward |
| we.png | WE | Index + Middle up |
| us.png | US | U-shape, small circle motion |
| go.png | GO | Index points forward with motion |
| okay.png | OKAY | Thumb + Index form circle |
| fine.png | FINE | 5-hand, thumb touches chest |
| thank_you.png | THANK YOU | Flat hand from chin moves forward |
| please.png | PLEASE | Flat hand circles on chest |
| sorry.png | SORRY | Fist circles on chest |
| yes.png | YES | Fist nods up and down |
| no.png | NO | Index + Middle snap to thumb |
| help.png | HELP | Fist on flat palm, lifts up |
| stop.png | STOP | Flat hand chops down on palm |
| more.png | MORE | Both O-hands tap fingertips together |
| water.png | WATER | W-hand taps chin twice |
| eat_food.png | EAT / FOOD | Flat O-hand taps mouth |
| good.png | GOOD | Flat hand from chin forward |
| bad.png | BAD | Flat hand flips/twists down |
| where.png | WHERE | Index wags side to side |
| what.png | WHAT | Index brushes down over palm |
| name.png | NAME | H-hands tap together |
| understand.png | UNDERSTAND | Index flicks up from forehead |
| want.png | WANT | Curved hands pull toward body |
| friend.png | FRIEND | Index fingers hook together |
| happy.png | HAPPY | Flat hand brushes up chest |
| sad.png | SAD | Both hands slide down face |
| come.png | COME | Index arcs toward body |

## Source
American Sign Language (ASL) — Standard signs
Images generated for AntiGravity project reference
