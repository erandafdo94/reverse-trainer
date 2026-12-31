# Slice 4: Reversing basics

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice adds three top-down lessons. Each one uses the existing flow: a demo, a guided try with guide lines, then unguided tries. Two clean unguided runs pass it, and touching anything offers the explanation and rewind.

| Lesson | The one idea |
|---|---|
| 2. Reversing straight | "Make small wheel movements, then straighten up." |
| 3. Reversing with a turn | "Turn the wheel left and the back goes left." |
| 4. Front swing | "When you reverse and turn, the nose swings out the other way." |

## Behaviour

**Lesson 2: Reversing straight**
- Given a straight walled lane, 3.0 m wide guided and 2.6 m unguided, when the try starts, then the car is in R and points 3° off straight.
- Given that start, when she reverses 12 m with the wheel centred, then the car touches the wall, so a small correction is needed. This applies to the unguided lane.
- Given she corrects and straightens up, when the whole car stops in the finish zone, then the try is complete.

**Lesson 3: Reversing with a turn**
- Given an L-shaped lane, 4.5 m wide guided and 4.0 m unguided, when the try starts, then the car is in R with its back towards the corner.
- Given she reverses round the corner, when the whole car stops in the finish zone, then the try is complete.
- Given the try is running, when she turns the wheel, then the back of the car is highlighted with an arrow showing the way it will go. The arrow is shown in the guided try only.

**Lesson 4: Front swing**
- Given a wall 0.5 m from one side of the car, running from ahead of the nose to level with the rear bumper, when the try starts, then the car is in R and the finish zone is behind it, on the side away from the wall.
- Given that start, when she goes to full lock away from the wall straight away, then the outer front corner touches the wall.
- Given she reverses straight until the nose is past the wall and then turns, when the whole car stops in the finish zone, then the try is complete.

**All three**
- Given one clean run in lesson 3 or 4, when the next unguided try starts, then the layout is mirrored, so passing covers both sides.
- Given one clean run in lesson 2, when the next unguided try starts, then the car points 3° off the other way.

## Edge cases

- **She switches to D to correct herself:** allowed, and the run stays clean if nothing is touched.
- **She drives forward out of the start of the lane:** a wall closes it at least 3 m ahead of the nose, so she has room to correct but cannot leave.
- **She reaches the finish zone nose first:** not complete. In lessons 2, 3 and 4 the car must enter it backwards.
- **She opens lesson 4 without doing 2 or 3:** allowed, and its demo makes sense alone.

## Done when

- An automated drive using only wheel, gas, brake and D/R finishes every unguided layout cleanly, in both mirrored forms.
- Tests show the typical mistake fails in lesson 2 (wheel left centred) and lesson 4 (full lock straight away).
- All three lessons appear in the menu, and their progress is saved.
- She, or someone else who does not drive, can say each lesson's one idea after playing it.

## Open questions

None.
