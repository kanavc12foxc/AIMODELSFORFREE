/* ==========================================================================
   LOCAL AI FLIGHT MANUAL — SHARED UI, TELEMETRY & ANIMATION ENGINE
   ========================================================================== */

(function () {
  'use strict';

  // 1. Fixed Nav Scroll State & Mobile Drawer
  function initNavigation() {
    const nav = document.querySelector('.nav-bar-overlay');
    const hamburger = document.querySelector('.nav-hamburger');
    const drawer = document.querySelector('.nav-drawer');

    if (nav) {
      const onScroll = () => {
        if (window.scrollY > 40) {
          nav.classList.add('is-scrolled');
        } else {
          nav.classList.remove('is-scrolled');
        }
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    if (hamburger && drawer) {
      const closeDrawer = () => {
        if (!drawer.classList.contains('is-open')) return;
        drawer.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      };

      hamburger.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('is-open');
        hamburger.setAttribute('aria-expanded', String(isOpen));
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });

      drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeDrawer);
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 960) closeDrawer();
      });
    }
  }

  // 2. Precision Scroll Reveal Observer
  function initScrollReveals() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  // 3. Copy Code Blueprint Handler
  function initCodeCopyButtons() {
    document.querySelectorAll('.code-blueprint').forEach((block) => {
      const btn = block.querySelector('.code-blueprint__copy');
      const body = block.querySelector('.code-blueprint__body');
      if (!btn || !body) return;

      btn.addEventListener('click', async () => {
        const lines = Array.from(body.querySelectorAll('.code-line__text')).map((el) => el.textContent);
        const rawText = lines.length ? lines.join('\n') : body.innerText;
        try {
          await navigator.clipboard.writeText(rawText);
          const original = btn.textContent;
          btn.textContent = 'COPIED';
          setTimeout(() => {
            btn.textContent = original;
          }, 1600);
        } catch {
          btn.textContent = 'SELECT & COPY';
        }
      });
    });
  }

  // 4. Monochrome Orbital / Tensor Telemetry Canvas (Zero Glow, Zero Color)
  function initTelemetryCanvases() {
    const canvases = document.querySelectorAll('canvas[data-telemetry-canvas]');
    canvases.forEach((canvas) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const mode = canvas.getAttribute('data-telemetry-canvas') || 'orbit';
      let width = 0;
      let height = 0;
      let rafId = null;
      let isInView = true;

      const particles = Array.from({ length: 42 }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00018,
        vy: (Math.random() - 0.5) * 0.00018,
        r: i % 5 === 0 ? 1.5 : 1,
        alpha: 0.12 + (i % 4) * 0.08
      }));

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      resize();
      window.addEventListener('resize', resize);

      let t = 0;
      function draw() {
        if (!isInView || document.hidden) {
          rafId = null;
          return;
        }
        t += 0.004;
        ctx.clearRect(0, 0, width, height);

        // Subtle crisp orbital arc on right side
        if (mode === 'orbit' || mode === 'agent') {
          const cx = width * 0.78;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.34;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;

          [0.65, 1, 1.32].forEach((scale, idx) => {
            ctx.beginPath();
            ctx.arc(cx, cy, baseR * scale, t * (idx % 2 === 0 ? 0.5 : -0.35), t * (idx % 2 === 0 ? 0.5 : -0.35) + Math.PI * 1.4);
            ctx.stroke();
          });

          // Orbiting telemetry node
          const angle = t * 0.9;
          const nx = cx + Math.cos(angle) * baseR;
          const ny = cy + Math.sin(angle) * baseR;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Precision coordinate particles & sparse hairlines
        particles.forEach((p, idx) => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;
          if (p.y < 0) p.y = 1;
          if (p.y > 1) p.y = 0;

          const px = p.x * width;
          const py = p.y * height;

          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
          ctx.fillRect(px, py, p.r, p.r);

          if (mode === 'matrix' && idx % 3 === 0) {
            const next = particles[(idx + 1) % particles.length];
            const dist = Math.hypot(px - next.x * width, py - next.y * height);
            if (dist < 180) {
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(next.x * width, next.y * height);
              ctx.stroke();
            }
          }
        });

        rafId = requestAnimationFrame(draw);
      }

      function syncLoop() {
        if (isInView && !document.hidden) {
          if (rafId === null) rafId = requestAnimationFrame(draw);
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      const observer = new IntersectionObserver(
        (entries) => {
          isInView = entries[0].isIntersecting;
          syncLoop();
        },
        { threshold: 0.01 }
      );
      observer.observe(canvas);
      document.addEventListener('visibilitychange', syncLoop);
      syncLoop();
      window.addEventListener('beforeunload', () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        observer.disconnect();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initScrollReveals();
    initCodeCopyButtons();
    initTelemetryCanvases();
  });
})();
