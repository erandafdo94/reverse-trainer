# Slice 2: First full lesson

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice turns the drivable top-down car into a real lesson: "Turning forward". It also builds the lesson flow, menu and saved progress that every later lesson reuses.

**The one idea:** "The back wheels cut the corner, so turn later than feels natural."

**Layout:** an L-shaped lane with walls and one 90° corner. The lane is 4.5 m wide in the guided try and 4.0 m wide in the unguided try. The finish zone is past the corner.

**Guide lines** means the predicted path plus a suggested route on the ground. The front wheel angles are always visible, with or without guide lines.

## Behaviour

**Menu**
- Given the game opens, when the menu shows, then it lists every built lesson with its name and state: new, started or passed.
- Given any lesson state, when she taps a lesson, then it opens. No lesson is locked.

**Lesson flow**
- Given a new lesson, when it opens, then a demo of under 20 seconds plays, showing the car do it correctly with the one-idea sentence on screen.
- Given the demo is playing, when she taps skip, then the guided try starts.
- Given the guided try, when she reaches the finish, then the unguided try is offered. Touching a wall on the way does not prevent this.
- Given the unguided try, when it starts, then the guide lines are hidden.
- Given a lesson she has started, when she reopens it, then it opens at her first unfinished stage, and she can still replay the demo or guided try.

**Finish**
- Given a try, when the whole car is inside the finish zone and stopped, then the try is complete.

**Touching something**
- Given the car is moving, when any part of its body touches a wall or cone, then it stops at once, the touched spot is marked, and "Try again" is offered.
- Given the car has touched something, when she presses gas, then it does not move until she taps "Try again", which restarts the try from the beginning.

**Passing**
- Given the unguided try, when she finishes without touching anything, then it counts as one clean run, and the screen shows 1 of 2 or 2 of 2.
- Given one clean run, when the next unguided try starts, then the corner turns the other way, so passing covers both left and right.
- Given one clean run, when she touches something on a later try, then she keeps the clean run and that try does not count.
- Given two clean runs, when the second one ends, then the lesson is marked passed and the next lesson is offered if there is one.

**Saved progress**
- Given she has made progress, when she closes and reopens the browser on the same device, then lesson states and clean run counts are the same.

## Edge cases

- **Browser closed mid-try:** that try is lost, and finished stages and clean runs are kept.
- **Storage blocked or private browsing:** the game still works, with one message: "Progress won't be saved on this device".
- **Saved data unreadable:** progress starts from zero with no crash.
- **Car partly in the finish zone, or passing through without stopping:** not complete.
- **Lesson already passed and replayed badly:** it stays passed.
- **Leaving a lesson for the menu:** always possible with one tap, with no warning dialog.

## Done when

- Every Given/When/Then above about flow, touching, passing and saving has an automated test.
- An automated drive using only wheel, gas, brake and D/R finishes the 4.0 m layout cleanly, both left and right.
- A test shows that turning to full lock as soon as the nose reaches the corner's inner edge line or earlier makes the inner side touch the wall. If it does not, adjust the start position, not the car.
- No timer, score or "game over" appears anywhere.

## Open questions

None.
