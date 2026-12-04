import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const C = {
  black: '#06080D',
  surface: '#111722',
  surface2: '#192333',
  line: '#202C3D',
  neon: '#00C8FF',
  electric: '#2563EB',
  ice: '#67E8F9',
  white: '#F5F9FF',
  muted: '#8996AA',
};

export const FONT = 'Geist, ui-sans-serif, system-ui, sans-serif';

export const fontsReady = loadFont({ family: 'Geist', url: staticFile('fonts/Geist.woff2'), weight: '100 900', display: 'block' });
