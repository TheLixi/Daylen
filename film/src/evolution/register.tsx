import { Composition, Folder } from "remotion";
import { E01Awakening } from "./scenes/E01Awakening";
import { E02Evolution } from "./scenes/E02Evolution";
import { E03OrbitUi } from "./scenes/E03OrbitUi";
import { E04Living } from "./scenes/E04Living";
import { E05Windows } from "./scenes/E05Windows";
import { E06Replay } from "./scenes/E06Replay";
import { E07Masterpiece } from "./scenes/E07Masterpiece";
import { E08Signature } from "./scenes/E08Signature";
import { Evolution } from "./Evolution";
import { f, SCN, type SceneKey } from "./lib";

const scenes: Array<[string, React.FC, SceneKey]> = [
  ["E01-Awakening", E01Awakening, "awakening"],
  ["E02-Evolution", E02Evolution, "evolution"],
  ["E03-OrbitUi", E03OrbitUi, "orbitUi"],
  ["E04-Living", E04Living, "living"],
  ["E05-Windows", E05Windows, "windows"],
  ["E06-Replay", E06Replay, "replay"],
  ["E07-Masterpiece", E07Masterpiece, "masterpiece"],
  ["E08-Signature", E08Signature, "signature"],
];

/** Compositions for "DAYLEN — The Next Evolution" (1080×1920, 60 fps). */
export const EvolutionCompositions = () => (
  <>
    <Composition
      id="DaylenEvolution"
      component={Evolution}
      width={1080}
      height={1920}
      fps={60}
      durationInFrames={f(45)}
      defaultProps={{ audio: true }}
    />
    <Folder name="Evolution">
      {scenes.map(([id, Comp, key]) => (
        <Composition
          key={id}
          id={id}
          component={Comp}
          width={1080}
          height={1920}
          fps={60}
          durationInFrames={f(SCN[key][1] - SCN[key][0])}
        />
      ))}
    </Folder>
  </>
);
