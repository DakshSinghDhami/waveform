import { AudioData } from '../audio';

export interface Visualizer {
  render(
    ctx: CanvasRenderingContext2D,
    data: AudioData,
    width: number,
    height: number,
  ): void;
}

export type VisualizerMode = 'spectrum' | 'circular' | 'particles' | 'neon';

import { SpectrumVisualizer } from './spectrum';
import { CircularVisualizer } from './circular';
import { ParticleFieldVisualizer } from './particles';
import { NeonLinesVisualizer } from './neonlines';

export { SpectrumVisualizer } from './spectrum';
export { CircularVisualizer } from './circular';
export { ParticleFieldVisualizer } from './particles';
export { NeonLinesVisualizer } from './neonlines';

export function createVisualizer(mode: VisualizerMode): Visualizer {
  switch (mode) {
    case 'spectrum':
      return new SpectrumVisualizer();
    case 'circular':
      return new CircularVisualizer();
    case 'particles':
      return new ParticleFieldVisualizer();
    case 'neon':
      return new NeonLinesVisualizer();
    default:
      return new SpectrumVisualizer();
  }
}
