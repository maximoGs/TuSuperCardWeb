/**
 * ============================================================================
 * TUSUPERCARD - LIENZO DIGITAL DE FONDO (CANVAS REACTIVO & ACCESIBLE)
 * ============================================================================
 * Renderiza una red de partículas interactivas y constelaciones digitales
 * con bajo consumo de CPU, soporte para prefers-reduced-motion y reacción
 * cromática según la sección activa (Perfil Público vs Contacto Directo).
 */

class DigitalAmbientCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    this.particles = [];
    this.mouse = { x: -1000, y: -1000, radius: 145 };
    this.particleCount = 72;
    this.isVisible = true;
    this.animationFrameId = null;
    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener("resize", () => this.resize(), { passive: true });

    window.addEventListener("mousemove", (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    }, { passive: true });

    window.addEventListener("mouseleave", () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      this.isVisible = !document.hidden;
      if (this.isVisible && !this.animationFrameId && !this.reducedMotionQuery.matches) {
        this.animate();
      }
    });

    if (this.reducedMotionQuery.matches) {
      this.renderStaticFrame();
    } else {
      this.animate();
    }
  }

  resize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;

    const area = this.width * this.height;
    this.particleCount = Math.min(Math.max(Math.floor(area / 18000), 34), 90);
    this.createParticles();

    if (this.reducedMotionQuery.matches) {
      this.renderStaticFrame();
    }
  }

  createParticles() {
    this.particles = [];
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 1.7 + 0.7,
        baseAlpha: Math.random() * 0.42 + 0.14,
        alpha: Math.random() * 0.42 + 0.14,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.018 + 0.007,
        tintIndex: i % 6
      });
    }
  }

  getPalette() {
    const isPersonal = document.body?.dataset?.activeDeck === "personal";
    if (isPersonal) {
      return {
        primary: "#818cf8",
        secondary: "#34d399",
        neutral: "#94a3b8",
        edgeRgb: "129, 140, 248",
        cursorRgb: "52, 211, 153"
      };
    }
    return {
      primary: "#38bdf8",
      secondary: "#60a5fa",
      neutral: "#94a3b8",
      edgeRgb: "56, 189, 248",
      cursorRgb: "56, 189, 248"
    };
  }

  renderStaticFrame() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    const palette = this.getPalette();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      this.ctx.fillStyle = p.tintIndex === 0 ? palette.primary : (p.tintIndex === 2 ? palette.secondary : palette.neutral);
      this.ctx.globalAlpha = p.baseAlpha;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  drawAmbientNetwork(palette) {
    const maxDist = 108;
    const pLen = this.particles.length;

    for (let i = 0; i < pLen; i++) {
      const p1 = this.particles[i];

      const dxMouse = this.mouse.x - p1.x;
      const dyMouse = this.mouse.y - p1.y;
      const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);

      if (distMouse < this.mouse.radius) {
        const mouseAlpha = (1 - distMouse / this.mouse.radius) * 0.36;
        this.ctx.strokeStyle = `rgba(${palette.cursorRgb}, ${mouseAlpha})`;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(this.mouse.x, this.mouse.y);
        this.ctx.stroke();

        p1.x -= dxMouse * 0.004;
        p1.y -= dyMouse * 0.004;
      }

      for (let j = i + 1; j < pLen; j++) {
        const p2 = this.particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDist) {
          const edgeAlpha = (1 - dist / maxDist) * 0.16;
          this.ctx.strokeStyle = `rgba(${palette.edgeRgb}, ${edgeAlpha})`;
          this.ctx.lineWidth = 0.75;
          this.ctx.beginPath();
          this.ctx.moveTo(p1.x, p1.y);
          this.ctx.lineTo(p2.x, p2.y);
          this.ctx.stroke();
        }
      }
    }
  }

  animate() {
    if (!this.isVisible || this.reducedMotionQuery.matches) {
      this.animationFrameId = null;
      return;
    }

    this.ctx.clearRect(0, 0, this.width, this.height);
    const palette = this.getPalette();

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > this.width) p.vx *= -1;
      if (p.y < 0 || p.y > this.height) p.vy *= -1;

      p.phase += p.pulseSpeed;
      p.alpha = p.baseAlpha + Math.sin(p.phase) * 0.14;

      this.ctx.fillStyle = p.tintIndex === 0 ? palette.primary : (p.tintIndex === 2 ? palette.secondary : palette.neutral);
      this.ctx.globalAlpha = Math.max(0.08, Math.min(0.95, p.alpha));
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.globalAlpha = 1;
    this.drawAmbientNetwork(palette);

    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.ambientCanvas = new DigitalAmbientCanvas("celestial-bg");
  window.celestialCanvas = window.ambientCanvas;
});
