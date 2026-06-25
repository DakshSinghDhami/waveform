import { AudioData } from '../audio';
import { Visualizer } from './index';

export class CircularVisualizer implements Visualizer {
  private readonly NUM_POINTS = 128;
  private readonly MAX_RADIUS = 0;
  private rotation = 0;
  private particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; hue: number }> = [];

  render(ctx: CanvasRenderingContext2D, data: AudioData, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = Math.min(width, height) * 0.35;
    const volume = data.volume;
    const frequencies = data.frequencies;

    this.rotation += 0.003 + volume * 0.01;

    // Background glow
    const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius * 1.5);
    bgGrad.addColorStop(0, `rgba(0, 245, 255, ${0.03 + volume * 0.05})`);
    bgGrad.addColorStop(0.5, `rgba(179, 0, 255, ${0.02 + volume * 0.03})`);
    bgGrad.addColorStop(1, 'rgba(5, 5, 10, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Draw circular spectrum
    const step = Math.floor(frequencies.length / this.NUM_POINTS);

    for (let i = 0; i < this.NUM_POINTS; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += frequencies[i * step + j] || 0;
      }
      const avg = sum / step;
      const normalized = avg / 255;

      const angle = (i / this.NUM_POINTS) * Math.PI * 2 + this.rotation;
      const radius = maxRadius * 0.3 + normalized * maxRadius * 0.7;

      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;

      // Outer ring radius at full height
      const outerX = cx + Math.cos(angle) * maxRadius * 1.1;
      const outerY = cy + Math.sin(angle) * maxRadius * 1.1;

      const hue = 180 + (i / this.NUM_POINTS) * 180 + volume * 40;
      const alpha = 0.2 + normalized * 0.8;

      ctx.shadowBlur = 10 + normalized * 25;
      ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
      ctx.strokeStyle = `hsla(${hue}, 100%, ${50 + normalized * 40}%, ${alpha})`;
      ctx.lineWidth = 2 + normalized * 4;

      // Draw line from center to point
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;

    // Inner glow ring
    ctx.beginPath();
    ctx.arc(cx, cy, maxRadius * 0.2 + volume * maxRadius * 0.1, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 245, 255, ${0.1 + volume * 0.2})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center dot
    ctx.shadowBlur = 30;
    ctx.shadowColor = `hsl(${180 + volume * 60}, 100%, 60%)`;
    ctx.beginPath();
    ctx.arc(cx, cy, 2 + volume * 4, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${180 + volume * 60}, 100%, ${60 + volume * 30}%)`;
    ctx.fill();

    ctx.shadowBlur = 0;

    // Spawn particles from audio energy
    this.spawnParticles(cx, cy, data, maxRadius);

    // Draw and update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life--;

      const lifeRatio = p.life / p.maxLife;

      ctx.shadowBlur = 8;
      ctx.shadowColor = `hsl(${p.hue}, 100%, 60%)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, lifeRatio * 2, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${lifeRatio * 0.6})`;
      ctx.fill();

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    ctx.shadowBlur = 0;
  }

  private spawnParticles(cx: number, cy: number, data: AudioData, maxRadius: number): void {
    const spawnCount = Math.floor(data.volume * 5);
    for (let i = 0; i < spawnCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + data.volume * 3;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 10,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30 + Math.random() * 40,
        maxLife: 70,
        hue: 180 + Math.random() * 180,
      });
    }

    // Limit particles
    if (this.particles.length > 300) {
      this.particles.splice(0, this.particles.length - 300);
    }
  }
}
