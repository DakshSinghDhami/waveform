import { AudioData } from '../audio';
import { Visualizer } from './index';

export class SpectrumVisualizer implements Visualizer {
  private readonly BAR_MIN_HEIGHT = 2;
  private readonly BAR_SPACING = 1;
  private readonly NUM_BARS = 64;

  render(ctx: CanvasRenderingContext2D, data: AudioData, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);

    const frequencies = data.frequencies;
    const volume = data.volume;
    const barWidth = (width - this.NUM_BARS * this.BAR_SPACING) / this.NUM_BARS;

    // Background gradient
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.7);
    bgGrad.addColorStop(0, 'rgba(10, 10, 24, 0.5)');
    bgGrad.addColorStop(1, 'rgba(5, 5, 10, 1)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Draw bars
    const step = Math.floor(frequencies.length / this.NUM_BARS);

    for (let i = 0; i < this.NUM_BARS; i++) {
      // Average frequency in this band
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += frequencies[i * step + j] || 0;
      }
      const avg = sum / step;
      const normalized = avg / 255;
      const barHeight = Math.max(this.BAR_MIN_HEIGHT, normalized * height * 0.8);

      const x = i * (barWidth + this.BAR_SPACING);
      const y = height - barHeight;

      // Color based on frequency and volume
      const hue = 200 + (i / this.NUM_BARS) * 160 + volume * 30;
      const saturation = 80 + normalized * 20;
      const lightness = 40 + normalized * 40;

      // Glow effect
      ctx.shadowBlur = 15 + normalized * 20;
      ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;

      // Bar with gradient
      const grad = ctx.createLinearGradient(x, y, x + barWidth, height);
      grad.addColorStop(0, `hsl(${hue}, ${saturation}%, ${lightness}%)`);
      grad.addColorStop(1, `hsl(${hue + 20}, ${saturation}%, ${lightness - 20}%)`);

      ctx.fillStyle = grad;

      // Rounded rect
      const radius = Math.min(barWidth / 2, 4);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barWidth - radius, y);
      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
      ctx.lineTo(x + barWidth, height);
      ctx.lineTo(x, height);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.fill();
    }

    ctx.shadowBlur = 0;

    // Mirror overlay
    const mirrorGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
    mirrorGrad.addColorStop(0, 'rgba(5, 5, 10, 0)');
    mirrorGrad.addColorStop(1, 'rgba(5, 5, 10, 0.6)');
    ctx.fillStyle = mirrorGrad;
    ctx.fillRect(0, height * 0.5, width, height * 0.5);
  }
}
