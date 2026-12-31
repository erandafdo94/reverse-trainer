# Slice 5: Tight spaces

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice adds the two top-down lessons closest to her real trouble. Each one uses the existing flow: a demo, a guided try with guide lines, then unguided tries. Two clean unguided runs pass it, and touching anything offers the explanation and rewind.

| Lesson | The one idea |
|---|---|
| 5. Small gap turn | "Go forward and back in several moves, turning the wheel the other way each time." |
| 6. Reverse into a parking bay | "Drive past the bay, turn towards it as you reverse, then straighten up." |

## Behaviour

**Lesson 5: Small gap turn**
- Given a road with a wall on each side, 8 m wide guided and 7 m unguided, when the try starts, then the car is in D, close to one side and parallel to it.
- Given that width, when she goes forward at full lock, then she cannot turn round in one move.
- Given the guided try, when she stops at the end of a move, then the suggested route for the next move appears, including which way to turn the wheel.
- Given any number of moves, when the car is stopped and faces the opposite way within 10°, then the try is complete.

**Lesson 6: Reverse into a parking bay**
- Given a row of bays 5 m deep with a parked car on each side of the empty one, when the try starts, then the car is in D, in the lane in front of the bays, just before the empty bay and parallel to the row.
- Given the guided try, then the bay is 3.0 m wide and the lane 7 m. Given the unguided try, then the bay is 2.6 m wide and the lane 6 m.
- Given the guided try, when she drives past the bay, then a marker on the ground shows where to stop before reversing.
- Given any number of moves, when the whole car is inside the bay, back end in first, stopped and straight within 5°, then the try is complete.
- Given one clean run, when the next unguided try starts, then the layout is mirrored, so passing covers bays on both sides. This applies to both lessons.

## Edge cases

- **Many small moves:** allowed. The game never counts or comments on the number of moves.
- **Guided car is far from the suggested route:** the route is redrawn from where the car is. If there is no simple next move, only the predicted path is shown.
- **Driving nose first into the bay:** not complete, and a hint says "This one is back end first".
- **In the bay but crooked:** not complete, and a hint says "Nearly there, straighten up a little".
- **Driving off along the road or lane:** walls close both ends, at least 10 m from the start.
- **Parked cars:** touching one counts the same as touching a wall.

## Done when

- An automated drive using only wheel, gas, brake and D/R finishes both unguided layouts cleanly, in both mirrored forms.
- That drive turns round in the 7 m road in 3 moves, which shows the gap is fair.
- A test shows a single full-lock forward move touches the wall in both the 8 m and 7 m roads.
- Both lessons appear in the menu, and their progress is saved.

## Open questions

None.
