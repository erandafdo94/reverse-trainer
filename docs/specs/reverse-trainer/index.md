# Reverse trainer

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

## Who it is for

One learner, in a right-hand-drive car. Text is in plain English, with no physics words and at most one sentence of explanation at a time.

## Slices, in build order

| # | File | What it adds |
|---|---|---|
| 1 | [01-drive-the-car.md](01-drive-the-car.md) | Top-down car in an open yard: wheel, pedals, D/R, predicted path |
| 2 | [02-first-full-lesson.md](02-first-full-lesson.md) | Lesson 1 end to end: demo, guided, unguided, pass rule, menu, saved progress |
| 3 | [03-mistake-help.md](03-mistake-help.md) | Which corner hit and why, then rewind |
| 4 | [04-reversing-basics.md](04-reversing-basics.md) | Lessons 2, 3, 4 |
| 5 | [05-tight-spaces.md](05-tight-spaces.md) | Lessons 5, 6 |
| 6 | [06-drivers-seat-view.md](06-drivers-seat-view.md) | Lessons 3, 5, 6 from the right-hand seat, with mirrors |

## Lessons

| # | Lesson | The one idea |
|---|---|---|
| 1 | Turning forward | The back wheels cut the corner, so turn later than feels natural |
| 2 | Reversing straight | Small wheel movements, then straighten up |
| 3 | Reversing with a turn | Turn the wheel left and the back goes left |
| 4 | Front swing | When reversing, the nose swings out the opposite way |
| 5 | Small gap turn | Go forward and back in several moves to turn around |
| 6 | Reverse into a parking bay | All of the above together |

## Changes after first play

The first version was not intuitive enough. These rules replace anything in the slice files that disagrees:

- **Controls:** Left/Right arrows (or A/D) turn the wheel, Up/Down (or W/S) go forward and back. There is no D/R switch and no brake pedal: letting go stops the car, and pressing the other way brakes first and then changes direction.
- **Phone:** drag the wheel, and hold Forward or Back.
- **First visit:** starts in the open yard with a five-step warm-up, not in the menu.
- **Lessons:** open in "With help". The demo is optional, under "Watch".
- **Ghost car:** replaces the wheel lines. It shows where the car will be, and turns red when it would touch something.
- **Cues:** one short cue at a time, shown on the wheel, the buttons and the ground.
- **With help:** the car stops by itself at the end of each move.
- **Camera:** follows the car up close after a short overview.

## Changes so she learns on her own

She should work it out by trying, not by following prompts. These rules replace anything above or in the slice files that disagrees:

- **No guide car, step cues, suggested route or auto-stop** while she drives. "Watch" still shows the route.
- **"With help" is now "Practice":** the wider layout, with path lines from her own car and a red dot where it would touch something.
- **"On my own":** the narrower layout without path lines, as before.
- **Goal:** one line says what to do until she starts driving.
- **Hint button:** gives one sentence for the next move, worked out from where the car stands. It goes away after that move. It glows after two touches. Using it does not stop a run from counting as clean.
- **Driver's seat:** Practice has no route on the ground, only hints.

## Changes so left and right match the driver

These rules replace anything above or in the slice files that disagrees:

- **View from above:** the car's nose always points up the screen and the ground turns around it, so her right is always the right of the screen. This holds in every lesson, "Watch", peeks and mistakes.
- **Driver:** a small driver sits in the right-hand seat of her car, seen from above.
- **Room to see:** the picture shifts towards the way the car is going, so there is more of it behind when reversing.
- **LEFT and RIGHT tags:** beside the car in the warm-up, "Watch" and "Practice", not in "On my own".
- **Back swing:** in reverse with the wheel turned, the back corner on that side is marked orange, wherever the tags show.

## More lessons

| # | Lesson | The one idea |
|---|---|---|
| 7 | Parallel parking | Swing the back in, then turn the wheel the other way |
| 8 | Busy car park | Drive past the bay first, then let the back lead |
| 9 | Park nose first | Keep to the far side, so the front has room to swing in |
| 10 | Get out of a tight space (harder) | Go back first to make room for the front |
| 11 | Reverse through an S-bend (harder) | One way for the first bend, the other way for the second |
| 12 | Tight car park (harder) | Where you stop before reversing matters most |

All six also have a driver's seat version. The driver's seat opens after lessons 1 to 6, so new lessons never lock it again.

## Changes so she can't pass from memory

She was memorising the hints and repeating the moves. These rules replace anything above or in the slice files that disagrees:

- **New place each try:** the start and the sizes change a little every time, and every version is checked to be possible. "Watch" always shows the same one. Practice can be mirrored too, once it has been finished once.
- **Hints in steps:** first a question, then how much to turn or what to look for, then the move. "On my own" stops at the second step.
- **Clean runs:** a run with a hint doesn't count. Lessons already passed stay passed.
- **Aiming:** in Practice the blue lines are longer while the car stands still, so she can set the wheel before she moves.
- **Steering practice (lesson 13):** an open space where one amount of wheel, held still, leads into the green box. The amount is different every time.

## Out of scope

Clutch and gears, traffic, road rules, hills, scores, timers, "game over", accounts, a server, sound, a car picker, other languages.
