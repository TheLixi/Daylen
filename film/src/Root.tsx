import { Composition, Folder } from 'remotion';
import { Film, Teaser } from './Film';
import { S01Origin } from './scenes/S01Origin';
import { S02Chaos } from './scenes/S02Chaos';
import { S03Reveal } from './scenes/S03Reveal';
import { S04Day } from './scenes/S04Day';
import { S05Planner } from './scenes/S05Planner';
import { S06Focus } from './scenes/S06Focus';
import { S07Steps } from './scenes/S07Steps';
import { S08Hero } from './scenes/S08Hero';
import { S09Signature } from './scenes/S09Signature';
import { FPS, sec, SCENE } from './lib/time';
import { fontsReady } from './lib/theme';
import { EvolutionCompositions } from './evolution/register';

void fontsReady;

const scenes: Array<[string, React.FC, keyof typeof SCENE]> = [
  ['S01-Origin', S01Origin, 'origin'],
  ['S02-Chaos', S02Chaos, 'chaos'],
  ['S03-Reveal', S03Reveal, 'reveal'],
  ['S04-Day', S04Day, 'day'],
  ['S05-Planner', S05Planner, 'planner'],
  ['S06-Focus', S06Focus, 'focus'],
  ['S07-Steps', S07Steps, 'steps'],
  ['S08-Hero', S08Hero, 'hero'],
  ['S09-Signature', S09Signature, 'signature'],
];

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="DaylenLaunch" component={Film} width={1920} height={1080} fps={FPS} durationInFrames={sec(60)} defaultProps={{ audio: true }} />
    <Composition id="DaylenVertical" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={sec(60)} defaultProps={{ audio: true }} />
    <Composition id="DaylenStoryTR" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={sec(60)} defaultProps={{ audio: true, lang: 'tr' as const }} />
    <Composition id="DaylenTeaser" component={Teaser} width={1920} height={1080} fps={FPS} durationInFrames={sec(15)} />
    <EvolutionCompositions />
    <Folder name="Scenes">
      {scenes.map(([id, C, key]) => (
        <Composition key={id} id={id} component={C} width={1920} height={1080} fps={FPS} durationInFrames={sec(SCENE[key][1] - SCENE[key][0])} />
      ))}
    </Folder>
    <Folder name="Scenes-Vertical">
      {scenes.map(([id, C, key]) => (
        <Composition key={id} id={`${id}-V`} component={C} width={1080} height={1920} fps={FPS} durationInFrames={sec(SCENE[key][1] - SCENE[key][0])} />
      ))}
    </Folder>
  </>
);
