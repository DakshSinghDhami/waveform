import { AudioData } from '../audio';
import { Visualizer } from './index';

export class NeonLinesVisualizer implements Visualizer {
  private readonly NUM_LINES = 6;
  private readonly NUM_POINTS = 100;
  private phase = 0;
  private trail: Array<Float32Array> = [];

  constructor() {
    // Initialize trail buffers
    for (let i = 0; i < this.NUM_LINES; i++) {
      this.trail.push(new Float32Array(this.NUM_POINTS));
    }
  }

  render(ctx: CanvasRenderingContext2D, data: AudioData, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);

    // Dark gradient background
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.8);
    bgGrad.addColorStop(0, 'rgba(10, 5, 20, 0.9)');
    bgGrad.addColorStop(1, 'rgba(5, 5, 10, 1)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const frequencies = data.frequencies;
    const volume = data.volume;
    this.phase += 0.02 + volume * 0.03;

    const midX = width / 2;
    const midY = height / 2;
    const maxRadius = Math.min(width, height) * 0.4;
    const step = Math.floor(frequencies.length / this.NUM_LINES);
    const pointStep = Math.floor(frequencies.length / (this.NUM_POINTS * this.NUM_LINES));

    // Draw multiple neon lines
    for (let line = 0; line < this.NUM_LINES; line++) {
      const baseHue = (line / this.NUM_LINES) * 360 + this.phase * 20;
      const lineRadius = maxRadius * (0.4 + (line / this.NUM_LINES) * 0.6);

      ctx.beginPath();

      for (let i = 0; i < this.NUM_POINTS; i++) {
        // Get frequency data for this point
        const freqIdx = Math.min(
          Math.floor(((i / this.NUM_POINTS) + (line / this.NUM_LINES)) * frequencies.length * 0.5),
          frequencies.length - 1,
        );
        const freqVal = frequencies[freqIdx] || 0;
        const normalized = freqVal / 255;

        // Angle around circle with phase offset per line
        const angle = (i / this.NUM_POINTS) * Math.PI * 2 + this.phase + line * 0.5;

        // Radius modulation by frequency and line
        const radiusMod = 0.6 + normalized * 0.5 + Math.sin(angle * 2 + this.phase * 0.5 + line) * 0.1;
        const r = lineRadius * radiusMod;

        const x = midX + Math.cos(angle) * r;
        const y = midY + Math.sin(angle) * r;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.closePath();

      // Neon glow
      const hue = baseHue % 360;
      const alpha = 0.3 + volume * 0.4;

      ctx.shadowBlur = 20 + volume * 30;
      ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
      ctx.strokeStyle = `hsla(${hue}, 100%, ${50 + volume * 30}%, ${alpha})`;
      ctx.lineWidth = 1.5 + volume * 3;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;

    // Draw center-reactive circle
    ctx.shadowBlur = 30;
    ctx.shadowColor = `hsl(${180 + volume * 60}, 100%, 60%)`;
    ctx.beginPath();
    ctx.arc(midX, midY, 5 + volume * 15, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${180 + volume * 60}, 100%, 60%, ${0.3 + volume * 0.4})`;
    ctx.fill();

    ctx.shadowBlur = 0;

    // Draw horizontal waveform at bottom
    this.drawWaveform(ctx, data, width, height);
  }

  private drawWaveform(ctx: CanvasRenderingContext2D, data: AudioData, width: number, height: number): void {
    const waveform = data.waveform;
    const volume = data.volume;
    const bottomY = height - 40;
    const waveHeight = 30 + volume * 50;
    const step = Math.floor(waveform.length / 200);

    ctx.shadowBlur = 15;
    ctx.shadowColor = `hsla(${200 + volume * 60}, 100%, 60%, 0.5)`;

    ctx.beginPath();
    ctx.moveTo(0, bottomY);

    for (let i = 0; i <= 200; i++) {
      const idx = Math.min(i * step, waveform.length - 1);
      const val = (waveform[idx] - 128) / 128;
      const x = (i / 200) * width;
      const y = bottomY + val * waveHeight;
      ctx.lineTo(x, y);
    }

    ctx.strokeStyle = `hsla(${200 + volume * 60}, 100%, ${50 + volume * 30}%, 0.6)`;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.shadowBlur = 0;
  }
}
