import { AbsoluteFill, Sequence, staticFile } from 'remotion';
import { Audio } from '@remotion/media';
import { sec, SCENE } from './lib/time';
import { C } from './lib/theme';
import { Grain, Vignette } from './components/Atmosphere';
import { S01Origin } from './scenes/S01Origin';
import { S02Chaos } from './scenes/S02Chaos';
import { S03Reveal } from './scenes/S03Reveal';
import { S04Day } from './scenes/S04Day';
import { S05Planner } from './scenes/S05Planner';
import { S06Focus } from './scenes/S06Focus';
import { S07Steps } from './scenes/S07Steps';
import { S08Hero } from './scenes/S08Hero';
import { S09Signature } from './scenes/S09Signature';
import { LangContext, type Lang } from './lib/lang';

const span = (key: keyof typeof SCENE) => ({
  from: sec(SCENE[key][0]),
  durationInFrames: sec(SCENE[key][1] - SCENE[key][0]),
});

/** DAYLEN — Make every day yours. A Lixi Development launch film (60 s). */
export const Film = ({ audio = true, lang = 'en' }: { audio?: boolean; lang?: Lang }) => (
  <LangContext.Provider value={lang}>
  <AbsoluteFill lang={lang} style={{ background: C.black }}>
    <Sequence name="01 The Origin" {...span('origin')}>
      <S01Origin />
    </Sequence>
    <Sequence name="02 The Chaos" {...span('chaos')}>
      <S02Chaos />
    </Sequence>
    <Sequence name="03 The Reveal" {...span('reveal')}>
      <S03Reveal />
    </Sequence>
    <Sequence name="04 Your Day, Reimagined" {...span('day')}>
      <S04Day />
    </Sequence>
    <Sequence name="05 Plan With Clarity" {...span('planner')}>
      <S05Planner />
    </Sequence>
    <Sequence name="06 Find Your Focus" {...span('focus')}>
      <S06Focus />
    </Sequence>
    <Sequence name="07 Small Steps, Big Change" {...span('steps')}>
      <S07Steps />
    </Sequence>
    <Sequence name="08 The Hero Moment" {...span('hero')}>
      <S08Hero />
    </Sequence>
    <Sequence name="09 The Signature" {...span('signature')}>
      <S09Signature />
    </Sequence>
    <Vignette />
    <Grain />
    {audio && <Audio src={staticFile('audio/daylen-score.wav')} />}
  </AbsoluteFill>
  </LangContext.Provider>
);

/** 15 s teaser: the reveal (11–19 s) cut straight into the hero moment (49–56 s). */
export const Teaser = () => {
  const a = sec(8);
  const b = sec(7);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Sequence durationInFrames={a}>
        <Sequence from={-sec(SCENE.reveal[0])}>
          <Film audio={false} />
        </Sequence>
      </Sequence>
      <Sequence from={a} durationInFrames={b}>
        <Sequence from={-sec(SCENE.hero[0])}>
          <Film audio={false} />
        </Sequence>
      </Sequence>
      <Audio src={staticFile('audio/daylen-score.wav')} trimBefore={sec(SCENE.reveal[0])} trimAfter={sec(SCENE.reveal[0]) + a} volume={(f) => Math.min(1, f / 6) * Math.min(1, (a - f) / 4)} />
      <Sequence from={a}>
        <Audio src={staticFile('audio/daylen-score.wav')} trimBefore={sec(SCENE.hero[0])} trimAfter={sec(SCENE.hero[0]) + b} volume={(f) => Math.min(1, (b - f) / 20)} />
      </Sequence>
    </AbsoluteFill>
  );
};
