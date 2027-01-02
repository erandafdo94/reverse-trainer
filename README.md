# Reverse trainer

A little browser game I made to help my wife learn to drive. Mostly reversing, because reversing is where it all goes wrong. lol

**Play it:** https://reverse-trainer-production.up.railway.app (on a phone, turn it sideways)

![Driving through the busy car park](docs/screenshot.png)

## What's in it

- **12 lessons:** turning, reversing, bay parking, parallel parking, car parks and a few nasty tight ones.
- **Steering practice:** a new turn every time, to get a feel for how much to turn the wheel.
- **Never the same twice:** the start and the gaps change a little on every try, so you can't just memorise the moves.
- **Hints ask first:** a question, then a clue. Only Practice tells you the move, and a run with hints doesn't count as a pass.
- **Left is always left:** the car's nose always points up the screen, so you never have to flip directions in your head.
- **Blue lines** show where the car will go, and a **red dot** shows what you're about to hit.
- **Crashing is free:** it tells you what went wrong and rewinds a few seconds.
- **Driver's seat view:** the same manoeuvres from inside the car, with working mirrors. Pass lessons 1 to 6 to open it.

The driver sits on the right, because that's how our car is.

## Controls

| | Phone | Keyboard |
|---|---|---|
| Steer | Drag the wheel | Left / Right |
| Drive | Hold Forward or Back | Up / Down |
| Stop | Let go | Let go |

## Run it

```
npm install
npm run dev
```

`npm test` runs the tests, which include driving every lesson to the finish without touching anything.

Built with TypeScript, Vite and three.js. No accounts and no tracking. Progress is saved in your browser.

Not a replacement for a real instructor, or a patient husband.
