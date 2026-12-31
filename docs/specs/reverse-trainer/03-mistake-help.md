# Slice 3: Mistake help

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice applies to every lesson, whenever the car touches a wall, cone or parked car. It explains the mistake in one sentence, then lets her go back a few seconds and retry that exact moment.

**Inner side** means the side the wheel is turned towards. **Outer side** is the other one.

## Behaviour

**Explaining**
- Given the car has touched something, when it stops, then the part that touched is highlighted on the car and one sentence says what happened and what to do next time.
- Given each cause below, when it happens, then its sentence is shown, with the real side and corner filled in.

| Direction | Part that touched | Sentence (example side) |
|---|---|---|
| D, turning | Inner side or inner back corner | "The back left cut the corner. Go a bit further forward before you turn." |
| D, turning | Inner front corner | "The front left turned in too soon. Go a bit further forward before you turn." |
| D, turning | Rest of the front | "The front ran out of room. Turn the wheel sooner or further." |
| R, turning | Outer front corner or outer side ahead of the back wheels | "The nose swung out to the right. Go back a bit further before you turn." |
| R, turning | Inner side or inner back corner | "The back went left too soon. Go back a bit further before you turn." |
| R, turning | Rear bumper or outer back corner | "The back ran out of room. Turn the wheel sooner or further." |
| D or R, wheel nearly straight | Any | "The car went straight into it. Turn the wheel a little, or stop sooner." |

**Rewinding**
- Given the car has touched something, when she taps "Go back a bit", then the car returns to where it was 3 seconds of movement earlier, stopped, with the same wheel position and D/R as at that moment.
- Given she has rewound, when she taps it again before driving, then the car goes back another 3 seconds.
- Given she has rewound, when she presses gas, then she continues from there.
- Given an unguided try with a touch, when she rewinds and finishes, then the try is complete but does not count as a clean run.
- Given the car has touched something, when she taps "Try again", then the try restarts from the beginning.

## Edge cases

- **Less than 3 seconds of movement so far:** it goes back to the start of the try.
- **Already at the start:** "Go back a bit" is hidden.
- **Time spent stopped:** it does not count towards the 3 seconds, so a rewind always moves the car.
- **Two parts touch at once:** only one sentence is shown, for the part that touched first, or the first matching table row if it was the same moment.
- **No table row matches:** show "The {part} touched. Go back a bit and try again."
- **Touching again straight after a rewind:** it works the same way, with no limit on rewinds.
- **Nothing touched yet:** "Go back a bit" is not shown.

## Done when

- Each table row has a test that drives into that contact, on both left and right, and checks the sentence.
- Rewind tests cover position, wheel, D/R, repeated rewinds and the start of a try.
- A test shows a rewound try never adds a clean run.
- No sentence contains a physics word such as radius, axle, angle or pivot.

## Open questions

None.
