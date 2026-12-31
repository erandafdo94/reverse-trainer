import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-900.css';
import './ui/style.css';
import type { LessonId } from './lessons/layout';
import { Progress, type View } from './session/progress';
import { showMenu } from './ui/menu';
import { PlayScreen, type Place } from './ui/play';
import { blockZoom } from './ui/zoom';

const app = document.querySelector<HTMLElement>('#app')!;
const progress = new Progress(() => window.localStorage);
let seatWorks = document.createElement('canvas').getContext('webgl2') !== null;
let screen: PlayScreen | null = null;

function openMenu() {
  screen?.dispose();
  screen = null;
  showMenu(app, progress, seatWorks, {
    openLesson: (id: LessonId, view: View) => play({ id, view }),
    openYard: () => play('yard'),
  });
}

function play(place: Place) {
  screen?.dispose();
  screen = new PlayScreen(app, progress, place, {
    toMenu: openMenu,
    toLesson: (id, view) => play({ id, view }),
    seatFailed: () => {
      seatWorks = false;
      openMenu();
    },
  });
}

blockZoom();
if (progress.introDone) openMenu();
else play('yard');
