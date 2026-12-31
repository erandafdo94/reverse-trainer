# Slice 1: Drive the car

> **Goal:** a small browser game that teaches a nervous beginner, with no physics background, which way a car moves when she steers, mainly in reverse and in tight gaps.

This slice is a top-down car in an open, empty yard. Later slices reuse this car unchanged.

**Car:** small hatchback, 4.0 m long, 1.7 m wide. Wheelbase 2.5 m, front overhang 0.8 m, rear overhang 0.7 m, track 1.5 m. Front wheels turn up to 35° each way, which gives a turning radius of about 5 m at the outer front wheel.

## Behaviour

**Steering**
- Given the wheel is centred, when she drags it round to the left, then it follows her finger and the front wheels on the car turn left.
- Given she has turned the wheel, when she lets go, then it stays where she left it.
- Given the wheel is one full turn from centre, when she keeps dragging the same way, then it stops there and the front wheels stay at 35°.
- Given the car is stopped, when she turns the wheel, then the front wheels turn and the car does not move.

**Moving**
- Given the car is in D, when she holds gas, then it moves forward and speeds up smoothly to at most 5 km/h.
- Given the car is in R, when she holds gas, then it moves backward, with the same top speed.
- Given the car is moving, when she lets go of gas, then it rolls to a stop within 1 m.
- Given the car is moving, when she holds brake, then it stops within 0.3 m.

**Direction of travel**
- Given D and the wheel turned left, when she drives, then the car curves left and the back wheels follow a tighter curve than the front wheels.
- Given R and the wheel turned left, when she drives, then the back of the car goes left and the nose swings right.
- Given the wheel is centred, when she drives in D or R, then the car moves in a straight line.

**D/R switch**
- Given the car is stopped, when she taps the switch, then it changes between D and R, and the current one is clearly shown.
- Given the car is moving, when she taps the switch, then nothing changes and a short hint says "Stop first".

**Predicted path**
- Given the car is in D or R, when she turns the wheel, then lines on the ground show where the car will go in that direction, and update as she turns.
- Given the wheel does not change, when she drives, then the car follows the lines shown.

**Screen and input**
- Given a touch screen, when she turns the wheel with one thumb and holds a pedal with the other, then both work together.
- Given a laptop, when she drags the wheel with the mouse, then W or Up is gas, Space is brake, and D and R select the direction.
- Given a phone in portrait, when the game is open, then it pauses and shows "Turn your phone sideways".

## Edge cases

- **Gas and brake together:** brake wins.
- **Edge of the yard:** the car stops at the edge and can still drive away from it.
- **Finger slides off a pedal, or a call or tab switch interrupts:** the pedal counts as released and the car rolls to a stop.
- **Finger slides off the wheel while still down:** the wheel keeps following the finger.
- **Phone turned to portrait while driving:** the car stops, and its position and wheel are kept for when it is turned back.
- **Slow device or low frame rate:** the car covers the same path and distance as on a fast one.
- **Left or right arrow keys:** they do nothing, because she must learn the wheel.

## Done when

- Every Given/When/Then above that is about car movement has an automated test.
- A test shows a full-lock circle has an outer front wheel radius of 5.0 m, within 0.1 m.
- A test shows driving forward then reversing the same distance with the wheel unchanged returns the car to its start, within 0.05 m.
- It has been played by hand on one real phone and one laptop browser.

## Open questions

None.
