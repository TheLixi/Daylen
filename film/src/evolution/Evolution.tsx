import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Audio } from '@remotion/media';
import { E01Awakening } from './scenes/E01Awakening';
import { E02Evolution } from './scenes/E02Evolution';
import { E03OrbitUi } from './scenes/E03OrbitUi';
import { E04Living } from './scenes/E04Living';
import { E05Windows } from './scenes/E05Windows';
import { E06Replay } from './scenes/E06Replay';
import { E07Masterpiece } from './scenes/E07Masterpiece';
import { E08Signature } from './scenes/E08Signature';
import { f, SCN, type SceneKey } from './lib';

/** Scene order = stacking order: a later scene sits on top during an overlap. */
export const EVOLUTION_SCENES: Array<[SceneKey, React.FC]> = [
  ['awakening', E01Awakening],
  ['evolution', E02Evolution],
  ['orbitUi', E03OrbitUi],
  ['living', E04Living],
  ['windows', E05Windows],
  ['replay', E06Replay],
  ['masterpiece', E07Masterpiece],
  ['signature', E08Signature],
];

/** Fine film grain: a seeded SVG noise, re-seeded every frame (deterministic). */
const Grain = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.06 }}>
      <svg width="100%" height="100%">
        <filter id="evo-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#evo-grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/** DAYLEN — The Next Evolution (TR, 1080×1920, 60 fps, 45 s). */
export const Evolution = ({ audio = true }: { audio?: boolean }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    {EVOLUTION_SCENES.map(([key, Comp]) => (
      <Sequence key={key} from={f(SCN[key][0])} durationInFrames={f(SCN[key][1] - SCN[key][0])} name={key}>
        <Comp />
      </Sequence>
    ))}
    <Grain />
    {audio && <Audio src={staticFile('audio/evolution-score.wav')} />}
  </AbsoluteFill>
);
