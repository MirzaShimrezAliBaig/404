/**
 * The Night Registry — Atmosphere Controller
 * Handles subtle environmental effects
 */
(function() {
  'use strict';

  // Check reduced motion preference
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) return;

  // Subtle parallax on mouse move for desktop
  const heroSection = document.querySelector('.hero, .case-file-wrapper');
  if (heroSection && window.innerWidth > 768) {
    document.addEventListener('mousemove', function(e) {
      const moveX = (e.clientX - window.innerWidth / 2) * 0.005;
      const moveY = (e.clientY - window.innerHeight / 2) * 0.005;
      heroSection.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
  }

  // Subtle random flicker on case file (if present)
  const caseFile = document.querySelector('.case-file');
  if (caseFile) {
    function flicker() {
      const opacity = 0.97 + Math.random() * 0.03;
      caseFile.style.opacity = opacity;
      setTimeout(flicker, 3000 + Math.random() * 5000);
    }
    setTimeout(flicker, 5000);
  }
})();
