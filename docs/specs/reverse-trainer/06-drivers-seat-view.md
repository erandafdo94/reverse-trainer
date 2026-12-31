# Slice 6: Driver's seat view

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice replays three lessons as seen from inside the car, so what she learned from above carries over to a real one. The car, its movement and the lesson layouts are identical to the top-down versions. The three lessons are 3 (reversing with a turn), 5 (small gap turn) and 6 (reverse into a parking bay).

## Behaviour

**Unlocking**
- Given fewer than 6 top-down lessons are passed, when the menu shows, then "Driver's seat" is visible but locked, with "Pass all 6 lessons to open this".
- Given all 6 are passed, when the menu shows, then the three driver's seat lessons are open, in any order.

**View**
- Given a driver's seat lesson, when it starts, then she sees the road from the right-hand seat, with the steering wheel in front of her on the right and more of the car to her left.
- Given that view, then three mirrors are visible at all times: left door, right door and centre.
- Given an object behind and to the left of the car, when it is in range, then it appears in the left door mirror, and flipped as in a real mirror.
- Given the door mirrors, then each one shows a strip of the car's own side, so she can judge the gap.
- Given R is selected, when she taps "Look back", then the view turns to the rear window until she taps again.

**Peek from above**
- Given the car is stopped, when she holds "Peek from above", then the top-down view shows the car where it really is, without guide lines.
- Given the car is moving, when she holds "Peek from above", then the car stops first and then the view changes.
- Given she is peeking, when she presses gas, then the car does not move.
- Given she lets go, when the view returns, then everything is as she left it.

**Flow**
- Given a driver's seat lesson, when she plays it, then it has a guided try with the suggested route drawn on the ground, then unguided tries without it. There is no demo.
- Given two clean unguided runs, when the second ends, then the lesson is passed in driver's seat view, saved separately from the top-down pass.
- Given a peek during an unguided try, when she finishes without touching anything, then it still counts as clean.
- Given a touch, when the car stops, then the view switches to top-down to show the part that touched, with the explanation, "Go back a bit" and "Try again".

## Edge cases

- **Small phone screen:** the mirrors, wheel and pedals never cover each other, and the mirrors stay readable.
- **Device cannot show the driver's view:** the top-down lessons still work, and the menu says "This view doesn't work on this device".
- **Slow device:** the picture may get simpler, but the car moves the same.
- **After a rewind:** the view returns to the driver's seat at the rewound position.
- **Motion discomfort:** the view has no head bob, shake or added camera movement.

## Done when

- A test shows the same inputs move the car identically in the top-down and driver's seat views.
- Tests cover unlocking, separate saved progress, no driving while peeking, and clean runs with a peek.
- By hand: an object on the left appears only in the left and centre mirrors, never in the right one, and the same check passes for the right.
- It has been played by hand on one real phone, with the mirrors usable while reversing into the bay.

## Open questions

None.
