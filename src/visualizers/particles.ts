import { AudioData } from '../audio';
import { Visualizer } from './index';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hue: number;
  saturation: number;
  life: number;
  maxLife: number;
}

export class ParticleFieldVisualizer implements Visualizer {
  private particles: Particle[] = [];
  private readonly MAX_PARTICLES = 500;

  render(ctx: CanvasRenderingContext2D, data: AudioData, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);

    // Background
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.6);
    bgGrad.addColorStop(0, 'rgba(20, 10, 40, 0.8)');
    bgGrad.addColorStop(1, 'rgba(5, 5, 10, 1)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const frequencies = data.frequencies;
    const volume = data.volume;
    const step = Math.floor(frequencies.length / 16);

    // Spawn particles based on audio energy
    for (let band = 0; band < 16; band++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += frequencies[band * step + j] || 0;
      }
      const avg = sum / step;
      const normalized = avg / 255;

      if (normalized > 0.05 && Math.random() < normalized * 0.8) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + normalized * 3;
        const hue = 180 + (band / 16) * 180 + volume * 30;

        this.particles.push({
          x: width / 2 + (Math.random() - 0.5) * width * 0.2,
          y: height / 2 + (Math.random() - 0.5) * height * 0.2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1 + normalized * 4,
          hue,
          saturation: 70 + normalized * 30,
          life: 40 + normalized * 60,
          maxLife: 100,
        });
      }
    }

    // Update and draw particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      // Audio-reactive forces
      const time = performance.now() / 1000;
      p.vx += Math.sin(p.y * 0.01 + time) * 0.02 + (Math.random() - 0.5) * 0.05;
      p.vy += Math.cos(p.x * 0.01 + time * 1.3) * 0.02 + (Math.random() - 0.5) * 0.05;

      // Damping
      p.vx *= 0.99;
      p.vy *= 0.99;

      p.x += p.vx;
      p.y += p.vy;
      p.life--;

      // Wrap around screen with soft edges
      if (p.x < -50) p.x = width + 50;
      if (p.x > width + 50) p.x = -50;
      if (p.y < -50) p.y = height + 50;
      if (p.y > height + 50) p.y = -50;

      const lifeRatio = p.life / p.maxLife;

      // Glow
      ctx.shadowBlur = p.size * 4;
      ctx.shadowColor = `hsl(${p.hue}, 100%, 60%)`;

      // Draw particle with connecting lines to nearby particles
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * lifeRatio, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, ${p.saturation}%, 70%, ${lifeRatio * 0.8})`;
      ctx.fill();
    }

    // Draw connections between nearby particles
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const a = this.particles[i];
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 100) {
          const alpha = (1 - dist / 100) * 0.15 * (a.life / a.maxLife) * (b.life / b.maxLife);
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `hsla(${(a.hue + b.hue) / 2}, 100%, 60%, ${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    ctx.shadowBlur = 0;

    // Limit particles
    if (this.particles.length > this.MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - this.MAX_PARTICLES);
    }
  }
}
