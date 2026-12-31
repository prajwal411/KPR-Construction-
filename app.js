/* ==========================================================================
   KPR Constructions — Main Application Controller
   Connects scroll position to Three.js 3D home construction stage + UI.
   ========================================================================== */

import { initBuildHouse3D, BUILD_STAGES } from './house3d.js';

const PROJECTS = {
  banyan: {
    category: 'RESIDENTIAL · BENGALURU · 2025',
    title: 'The Banyan Courtyard',
    image: 'assets/project-villa.jpg',
    alt: 'The Banyan Courtyard limestone and teak villa in Bengaluru',
    description:
      'Conceived around a mature rain tree, this serene courtyard residence blends hand-dressed warm limestone masonry, operable Burma teak louvers, and deep cantilevered slabs that keep living spaces naturally cooled throughout Bengaluru summers.',
    specs: [
      ['Built-Up Area', '6,400 sq. ft.'],
      ['Delivery Mode', 'Turnkey Design-Build'],
      ['Structural System', 'RCC Frame + Cantilever'],
      ['Primary Facade', 'Limestone & Burma Teak'],
      ['Passive Feature', 'Central Cooling Pond'],
      ['Duration', '16 Months (Demo)']
    ],
    scopeType: 'Luxury Villa'
  },
  indiranagar: {
    category: 'COMMERCIAL · BENGALURU · 2025',
    title: 'Terraced Studio Block',
    image: 'assets/project-commercial.jpg',
    alt: 'Terraced Studio Block Grade-A commercial architecture in Bengaluru',
    description:
      'A boutique five-level workplace designed for creative and engineering teams. Sculptural vertical sandstone fins filter western sun while recessed landscaped terraces invite fresh air and greenery into every floor plate.',
    specs: [
      ['Built-Up Area', '28,500 sq. ft.'],
      ['Delivery Mode', 'Core, Shell & Facade'],
      ['Structural System', 'Post-Tensioned Slabs'],
      ['Primary Facade', 'Sandstone Fins & Bronze'],
      ['Sustainability', 'Rainwater + Solar Roof'],
      ['Duration', '20 Months (Demo)']
    ],
    scopeType: 'Commercial Studio'
  },
  sadashivanagar: {
    category: 'INTERIORS · BENGALURU · 2024',
    title: 'Lightwell Pavilion',
    image: 'assets/project-interiors.jpg',
    alt: 'Lightwell Pavilion double-height terrazzo and concrete interior',
    description:
      'An exercise in quiet architectural proportion. A double-height volume pairs exposed board-formed concrete ceiling beams with honed pale terrazzo floors and a sculptural floating staircase crafted from seasoned Burma teak.',
    specs: [
      ['Built-Up Area', '4,200 sq. ft.'],
      ['Delivery Mode', 'Structural Interior'],
      ['Flooring Spec', 'In-Situ Honed Terrazzo'],
      ['Joinery', 'Solid Burma Teak'],
      ['Glazing', 'Slimline Bronze Sliders'],
      ['Duration', '8 Months (Demo)']
    ],
    scopeType: 'Turnkey + Interiors'
  },
  pavilion: {
    category: 'VILLA & TERRACE · BENGALURU · 2024',
    title: 'Canopy Sky Terrace',
    image: 'assets/project-pavilion.jpg',
    alt: 'Canopy Sky Terrace rooftop pavilion with infinity pool at twilight',
    description:
      'Perched above Bengaluru’s emerald tree canopy, this twilight terrace pavilion integrates a 16-meter infinity lap pool, dramatic deep-eave steel and timber soffits, and warm indirect architectural lighting.',
    specs: [
      ['Built-Up Area', '7,800 sq. ft.'],
      ['Delivery Mode', 'Turnkey Design-Build'],
      ['Roof System', 'Steel Truss + Timber'],
      ['Pool Spec', '16m Infinity Lap Pool'],
      ['Lighting', '2700K Recessed Cove'],
      ['Duration', '12 Months (Demo)']
    ],
    scopeType: 'Luxury Villa'
  }
};

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/* --------------------------------------------------------------------------
   1. Initialize Three.js 3D Home Stage + Timeline HUD
   -------------------------------------------------------------------------- */
const canvas = document.getElementById('villaCanvas');
const buildStage = document.getElementById('buildStage');
const buildSticky = document.getElementById('buildSticky');
const siteHeader = document.getElementById('siteHeader');
const openingOverlay = document.getElementById('openingOverlay');
const stageBadge = document.getElementById('stageBadge');
const stageElev = document.getElementById('stageElev');
const stageTitle = document.getElementById('stageTitle');
const stageDesc = document.getElementById('stageDesc');
const stageBarFill = document.getElementById('stageBarFill');
const stagePct = document.getElementById('stagePct');
const stageTimeline = document.getElementById('stageTimeline');
const webglFallback = document.getElementById('webglFallback');

// Build right-side 8-stage timeline buttons
const tlButtons = BUILD_STAGES.map((st, idx) => {
  const btn = document.createElement('button');
  btn.className = 'tl-item';
  btn.type = 'button';
  btn.id = `stageBtn${idx}`;
  btn.setAttribute('aria-label', `Jump to stage ${st.num}: ${st.title}`);
  btn.innerHTML = `<span class="tl-label">${st.num} · ${st.short}</span><span class="tl-dot" aria-hidden="true"></span>`;
  btn.addEventListener('click', () => {
    const start = buildStage.offsetTop;
    const span = Math.max(1, buildStage.offsetHeight - window.innerHeight);
    const targetP = idx === BUILD_STAGES.length - 1
      ? 1.0
      : st.range[0] + (st.range[1] - st.range[0]) * 0.65;
    window.scrollTo({ top: start + span * targetP, behavior: 'smooth' });
  });
  stageTimeline.appendChild(btn);
  return btn;
});

const house3D = initBuildHouse3D(canvas, {
  onStageChange(idx, st) {
    stageBadge.textContent = `STAGE ${st.num} / 08`;
    stageElev.textContent = st.elevation;
    stageTitle.textContent = st.title;
    stageDesc.textContent = st.desc;

    tlButtons.forEach((b, i) => {
      b.classList.toggle('is-active', i === idx);
      b.classList.toggle('is-done', i < idx);
    });
  },
  onProgress(p, isDarkSky) {
    const pct = Math.round(p * 100);
    stageBarFill.style.width = `${pct}%`;
    stagePct.textContent = `${String(pct).padStart(2, '0')}%`;

    // Fade out opening title cleanly once scrolling begins
    const fadeOut = clamp(1 - p / 0.085, 0, 1);
    openingOverlay.style.opacity = String(fadeOut);
    openingOverlay.style.transform = `translateY(${(1 - fadeOut) * -28}px)`;

    // Adapt HUD colors smoothly when twilight arrives
    const inStage = window.scrollY < buildStage.offsetTop + buildStage.offsetHeight - 80;
    buildSticky.classList.toggle('is-twilight', isDarkSky);
    siteHeader.classList.toggle('is-dark-sky', isDarkSky && inStage);
  }
});

if (!house3D) {
  canvas.hidden = true;
  webglFallback.hidden = false;
}

// Feed scroll progress continuously into Three.js
const navLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));
const spySections = ['buildStage', 'practice', 'projects', 'materials', 'estimate']
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const headerProgress = document.getElementById('headerProgress');

function syncScroll() {
  const stageTop = buildStage.offsetTop;
  const stageSpan = Math.max(1, buildStage.offsetHeight - window.innerHeight);
  const progress = clamp((window.scrollY - stageTop) / stageSpan, 0, 1);
  if (house3D) house3D.setScrollProgress(progress);

  // Global document scroll progress bar on header bottom
  if (headerProgress) {
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    headerProgress.style.width = `${(clamp(window.scrollY / docMax, 0, 1) * 100).toFixed(2)}%`;
  }

  // Switch header to solid frosted bar once past the 3D construction stage
  const pastStage = window.scrollY >= stageTop + stageSpan + 40;
  siteHeader.classList.toggle('is-solid', pastStage);
  if (pastStage) siteHeader.classList.remove('is-dark-sky');

  // Strict single active nav link underline
  let activeId = spySections[0].id;
  const probeY = window.scrollY + 140;
  for (const sec of spySections) {
    if (sec.offsetTop <= probeY) activeId = sec.id;
  }
  navLinks.forEach((link) => {
    link.classList.toggle('is-active', link.getAttribute('href') === `#${activeId}`);
  });
}

window.addEventListener('scroll', syncScroll, { passive: true });
window.addEventListener('resize', syncScroll, { passive: true });
syncScroll();

if (house3D && 'IntersectionObserver' in window) {
  const stageVisObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => house3D.setVisible(e.isIntersecting));
    },
    { threshold: 0.01 }
  );
  stageVisObs.observe(buildStage);
}

/* --------------------------------------------------------------------------
   2. Toolbar Controls (Lighting / Explode / 360° Free Orbit)
   -------------------------------------------------------------------------- */
const lightBtns = document.querySelectorAll('[data-light]');
lightBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.light;
    lightBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    if (house3D) house3D.setLightMode(mode);
  });
});

const explodeBtn = document.getElementById('explodeToggleBtn');
let exploded = false;
if (explodeBtn) {
  explodeBtn.addEventListener('click', () => {
    exploded = !exploded;
    explodeBtn.setAttribute('aria-pressed', String(exploded));
    if (house3D) house3D.setExplode(exploded);
  });
}

const orbitBtn = document.getElementById('orbitToggleBtn');
const orbitHint = document.getElementById('orbitHint');
let orbiting = false;
if (orbitBtn) {
  orbitBtn.addEventListener('click', () => {
    orbiting = !orbiting;
    orbitBtn.setAttribute('aria-pressed', String(orbiting));
    buildSticky.classList.toggle('is-orbit', orbiting);
    if (orbitHint) orbitHint.hidden = !orbiting;
    if (house3D) house3D.setOrbitMode(orbiting);
  });
}

// Auto-Build Cinema Playback (smoothly scrolls through Stages 01 → 08 like a film!)
const autoPlayBtn = document.getElementById('autoPlayBtn');
const autoPlayIcon = document.getElementById('autoPlayIcon');
const autoPlayLabel = document.getElementById('autoPlayLabel');
let autoPlaying = false;
let autoRaf = null;
let autoStartTs = 0;
let autoStartScroll = 0;

function stopAutoPlay() {
  autoPlaying = false;
  if (autoRaf) cancelAnimationFrame(autoRaf);
  autoRaf = null;
  if (autoPlayBtn) autoPlayBtn.setAttribute('aria-pressed', 'false');
  if (autoPlayIcon) autoPlayIcon.textContent = '▶';
  if (autoPlayLabel) autoPlayLabel.textContent = 'Auto Build';
}

if (autoPlayBtn) {
  autoPlayBtn.addEventListener('click', () => {
    if (autoPlaying) { stopAutoPlay(); return; }
    if (orbiting && orbitBtn) orbitBtn.click();
    const start = buildStage.offsetTop;
    const span = Math.max(1, buildStage.offsetHeight - window.innerHeight);
    if (window.scrollY >= start + span - 24) {
      window.scrollTo({ top: start, behavior: 'auto' });
    }
    autoPlaying = true;
    autoStartTs = performance.now();
    autoStartScroll = window.scrollY;
    autoPlayBtn.setAttribute('aria-pressed', 'true');
    autoPlayIcon.textContent = '❚❚';
    autoPlayLabel.textContent = 'Pause';

    const totalTarget = start + span;
    const remaining = Math.max(200, totalTarget - autoStartScroll);
    const duration = (remaining / span) * 18000;

    function step(now) {
      if (!autoPlaying) return;
      const t = clamp((now - autoStartTs) / duration, 0, 1);
      window.scrollTo({ top: autoStartScroll + remaining * t, behavior: 'auto' });
      if (t < 1) {
        autoRaf = requestAnimationFrame(step);
      } else {
        stopAutoPlay();
      }
    }
    autoRaf = requestAnimationFrame(step);
  });
}

// Cancel auto-build if user manually scrolls with wheel/touch
window.addEventListener('wheel', () => autoPlaying && stopAutoPlay(), { passive: true });
window.addEventListener('touchstart', () => autoPlaying && stopAutoPlay(), { passive: true });

// Scroll-linked marquee track motion
const marqueeTrack = document.getElementById('marqueeTrack');
function updateMarquee() {
  if (!marqueeTrack) return;
  const shift = -((window.scrollY * 0.22) % 960);
  marqueeTrack.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
}
window.addEventListener('scroll', updateMarquee, { passive: true });
updateMarquee();

// Tactile 3D tilt + cursor-tracked specular glass sheen on cards & practice photo
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.project-card, .practice-media').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 8;
      const rotX = (0.5 - y) * 6;
      card.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  // Subtle magnetic pull on primary action buttons
  document.querySelectorAll('[data-magnetic]').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// Scroll-linked parallax depth on showcase images, caption & footer watermark
const parallaxImgs = Array.from(document.querySelectorAll('[data-parallax-img]'));
const parallaxCaption = document.querySelector('[data-parallax-caption]');
const footerWatermark = document.getElementById('footerWatermark');
let parallaxTicking = false;

function updateParallax() {
  parallaxTicking = false;
  const vh = window.innerHeight || 900;
  for (const img of parallaxImgs) {
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    const norm = (r.top + r.height * 0.5 - vh * 0.5) / vh;
    img.style.setProperty('--py', `${clamp(norm * -28, -26, 26).toFixed(1)}px`);
  }
  if (parallaxCaption) {
    const r = parallaxCaption.getBoundingClientRect();
    if (r.bottom > -80 && r.top < vh + 80) {
      const norm = (r.top - vh * 0.5) / vh;
      parallaxCaption.style.transform = `translate3d(0, ${(norm * -18).toFixed(1)}px, 0)`;
    }
  }
  if (footerWatermark) {
    const r = footerWatermark.parentElement.getBoundingClientRect();
    const drift = clamp((vh - r.top) / vh, 0, 1.4);
    footerWatermark.style.transform = `translateX(calc(-50% + ${((drift - 0.5) * 44).toFixed(1)}px))`;
  }
}

window.addEventListener('scroll', () => {
  if (!parallaxTicking) {
    parallaxTicking = true;
    requestAnimationFrame(updateParallax);
  }
}, { passive: true });
updateParallax();

/* --------------------------------------------------------------------------
   3. Reveal Animations & Animated Counters
   -------------------------------------------------------------------------- */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revObs = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealEls.forEach((el) => revObs.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-revealed'));
}

const counters = document.querySelectorAll('[data-count]');
if ('IntersectionObserver' in window) {
  const cntObs = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count || 0);
        const suffix = el.dataset.suffix || '';
        const t0 = performance.now();
        function tick(now) {
          const t = clamp((now - t0) / 1100, 0, 1);
          el.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 3)))}${suffix}`;
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        obs.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );
  counters.forEach((c) => cntObs.observe(c));
}

/* --------------------------------------------------------------------------
   4. Project Filter & Monograph Modal
   -------------------------------------------------------------------------- */
const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    projectCards.forEach((card) => {
      card.classList.toggle('is-hidden', !(f === 'all' || card.dataset.category === f));
    });
  });
});

const modal = document.getElementById('projectModal');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalImage = document.getElementById('modalImage');
const modalCategory = document.getElementById('modalCategory');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalSpecs = document.getElementById('modalSpecs');
const modalInquireBtn = document.getElementById('modalInquireBtn');
const inputScope = document.getElementById('inputScope');
const inputMessage = document.getElementById('inputMessage');
let activeProjectKey = null;

function openModal(key) {
  const data = PROJECTS[key];
  if (!data || !modal) return;
  activeProjectKey = key;
  modalImage.src = data.image;
  modalImage.alt = data.alt;
  modalCategory.textContent = data.category;
  modalTitle.textContent = data.title;
  modalDesc.textContent = data.description;
  modalSpecs.innerHTML = data.specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
}

projectCards.forEach((card) => card.addEventListener('click', () => openModal(card.dataset.project)));
document.querySelectorAll('.open-project-btn').forEach((btn) =>
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal(btn.dataset.project);
  })
);
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
if (modal) modal.addEventListener('click', (e) => e.target === modal && closeModal());
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeModal());
if (modalInquireBtn) {
  modalInquireBtn.addEventListener('click', () => {
    const data = PROJECTS[activeProjectKey];
    if (data && inputScope && inputMessage) {
      inputScope.value = data.scopeType;
      inputMessage.value = `Interested in a build similar to "${data.title}" (${data.specs[0][1]}) in Bengaluru.`;
    }
    closeModal();
  });
}

/* --------------------------------------------------------------------------
   5. Live Bengaluru Demo Cost Estimator
   -------------------------------------------------------------------------- */
const estTypePills = document.querySelectorAll('#estTypePills .est-pill');
const estTierPills = document.querySelectorAll('#estTierPills .est-pill');
const estAreaSlider = document.getElementById('estAreaSlider');
const estAreaValue = document.getElementById('estAreaValue');
const estPrice = document.getElementById('estPrice');
const estRateNote = document.getElementById('estRateNote');
const estTimeline = document.getElementById('estTimeline');
const estSendBriefBtn = document.getElementById('estSendBriefBtn');

const est = { type: 'Luxury Villa', rate: 3100, area: 4500, tier: 'Signature', mult: 1.0 };

function fmtINR(v) {
  return v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} Cr` : `₹${Math.round(v / 1e5)} L`;
}

function updateEstimator() {
  est.area = Number(estAreaSlider.value);
  const minA = Number(estAreaSlider.min || 1800);
  const maxA = Number(estAreaSlider.max || 20000);
  const pct = ((est.area - minA) / (maxA - minA)) * 100;
  estAreaSlider.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);

  const lowR = Math.round(est.rate * est.mult * 0.94);
  const highR = Math.round(est.rate * est.mult * 1.1);
  estAreaValue.textContent = `${est.area.toLocaleString('en-IN')} sq. ft.`;
  estPrice.textContent = `${fmtINR(lowR * est.area)} – ${fmtINR(highR * est.area)}`;
  estRateNote.textContent = `~ ₹${lowR.toLocaleString('en-IN')} – ₹${highR.toLocaleString('en-IN')} / sq. ft. · Bengaluru demo avg.`;
  const m = Math.max(6, Math.round(6 + est.area / 560));
  estTimeline.textContent = `${m} – ${m + 3} months`;

  estPrice.classList.remove('is-updating');
  void estPrice.offsetWidth;
  estPrice.classList.add('is-updating');
  setTimeout(() => estPrice.classList.remove('is-updating'), 220);
}

estTypePills.forEach((p) =>
  p.addEventListener('click', () => {
    estTypePills.forEach((x) => x.classList.toggle('is-active', x === p));
    est.type = p.textContent.trim();
    est.rate = Number(p.dataset.rate || 3100);
    updateEstimator();
  })
);
estTierPills.forEach((p) =>
  p.addEventListener('click', () => {
    estTierPills.forEach((x) => x.classList.toggle('is-active', x === p));
    est.tier = p.dataset.tier;
    est.mult = Number(p.dataset.mult || 1.0);
    updateEstimator();
  })
);
if (estAreaSlider) estAreaSlider.addEventListener('input', updateEstimator);
updateEstimator();

if (estSendBriefBtn) {
  estSendBriefBtn.addEventListener('click', () => {
    inputScope.value = est.type;
    inputMessage.value = `Demo Estimate Attached:\n• Typology: ${est.type}\n• Built-up Area: ${est.area.toLocaleString('en-IN')} sq. ft.\n• Tier: ${est.tier}\n• Indicative Range: ${estPrice.textContent}`;
    document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
  });
}

/* --------------------------------------------------------------------------
   6. Demo Inquiry Form & Mobile Drawer
   -------------------------------------------------------------------------- */
const contactForm = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');
const formSuccessCopy = document.getElementById('formSuccessCopy');
const resetFormBtn = document.getElementById('resetFormBtn');

if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('inputName').value.trim();
    const email = document.getElementById('inputEmail').value.trim();
    if (!name || !email || !email.includes('@')) {
      const target = !name ? document.getElementById('inputName') : document.getElementById('inputEmail');
      target.focus();
      target.style.borderColor = '#b85a32';
      return;
    }
    contactForm.hidden = true;
    formSuccess.hidden = false;
    formSuccessCopy.textContent = `Thank you, ${name}. Your demo inquiry for a ${inputScope.value} in Bengaluru was validated locally.`;
  });
}
if (resetFormBtn) {
  resetFormBtn.addEventListener('click', () => {
    contactForm.reset();
    contactForm.hidden = false;
    formSuccess.hidden = true;
  });
}

const menuToggle = document.getElementById('menuToggle');
const mobileDrawer = document.getElementById('mobileDrawer');
function toggleDrawer(force) {
  const open = typeof force === 'boolean' ? force : !mobileDrawer.classList.contains('is-open');
  mobileDrawer.classList.toggle('is-open', open);
  menuToggle.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  mobileDrawer.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('modal-open', open);
}
if (menuToggle && mobileDrawer) {
  menuToggle.addEventListener('click', () => toggleDrawer());
  mobileDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => toggleDrawer(false)));
}

/* --------------------------------------------------------------------------
   7. Material Atelier (Interactive 3D Photoreal Sample Block)
   -------------------------------------------------------------------------- */
const MATERIAL_CATALOG = {
  concrete: {
    code: 'MAT · 01 / RCC',
    title: 'Board-Formed Concrete',
    img: 'assets/tex-concrete.jpg',
    rot: 'rotateY(-18deg) rotateX(10deg)',
    edgeR: '#746e64',
    edgeT: '#cbc4b8',
    edgeB: '#4f4b44',
    role: 'Primary load-bearing frames, arches & exposed soffits',
    thermal: 'High thermal mass — softens daytime peaks up to 4.5°C',
    climate: 'Breathable silane seal built for Bengaluru monsoons',
    life: '50+ years with calm architectural weathering'
  },
  laterite: {
    code: 'MAT · 02 / STONE',
    title: 'Deccan Laterite Stone',
    img: 'assets/tex-laterite.jpg',
    rot: 'rotateY(16deg) rotateX(8deg)',
    edgeR: '#6c311b',
    edgeT: '#b76a49',
    edgeB: '#4c2010',
    role: 'Breathable feature masonry, courtyard plinths & compound walls',
    thermal: 'Porous cellular matrix naturally buffers radiant heat',
    climate: 'Locally quarried South Indian stone with low embodied carbon',
    life: 'Deepens into rich burnt terracotta patina over decades'
  },
  teak: {
    code: 'MAT · 03 / TIMBER',
    title: 'Burma Teak Louvers',
    img: 'assets/tex-teak.jpg',
    rot: 'rotateY(-16deg) rotateX(-8deg)',
    edgeR: '#5a3218',
    edgeT: '#ab6e3f',
    edgeB: '#3e210e',
    role: 'Operable privacy screens, ceiling soffits & floating stair treads',
    thermal: 'Natural shading screen cutting western solar glare',
    climate: 'Rich natural oils resist humidity, termites & warping',
    life: 'Refresh satin exterior oil every 3–5 years for honey warmth'
  },
  terrazzo: {
    code: 'MAT · 04 / FLOORING',
    title: 'In-Situ Honed Terrazzo',
    img: 'assets/tex-terrazzo.jpg',
    rot: 'rotateY(14deg) rotateX(-6deg)',
    edgeR: '#b5aa99',
    edgeT: '#e9e2d5',
    edgeB: '#8e8474',
    role: 'Seamless poured living pavilions, plinth decks & stair landings',
    thermal: 'Naturally cool underfoot during peak Bengaluru summers',
    climate: 'Dense honed marble & quartz aggregate resists moisture',
    life: 'Re-polish decades later to restore original satin sheen'
  }
};

const MAT_ORDER = ['concrete', 'laterite', 'teak', 'terrazzo'];
const materialCube = document.getElementById('materialCube');
const matHeroImg = document.getElementById('matHeroImg');
const matCode = document.getElementById('matCode');
const matTitle = document.getElementById('matTitle');
const specRole = document.getElementById('specRole');
const specThermal = document.getElementById('specThermal');
const specClimate = document.getElementById('specClimate');
const specLife = document.getElementById('specLife');
const swatchBtns = Array.from(document.querySelectorAll('.swatch-btn'));
let activeMatKey = 'concrete';

function selectMaterial(key) {
  const m = MATERIAL_CATALOG[key];
  if (!m || !materialCube) return;
  activeMatKey = key;

  swatchBtns.forEach((b) => {
    const active = b.dataset.mat === key;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });

  materialCube.classList.add('is-swapping');
  materialCube.style.setProperty('--mat-edge-r', m.edgeR);
  materialCube.style.setProperty('--mat-edge-t', m.edgeT);
  materialCube.style.setProperty('--mat-edge-b', m.edgeB);
  materialCube.style.transform = m.rot;

  setTimeout(() => {
    matHeroImg.src = m.img;
    matHeroImg.alt = `${m.title} macro architectural texture`;
    matCode.textContent = m.code;
    matTitle.textContent = m.title;
    specRole.textContent = m.role;
    specThermal.textContent = m.thermal;
    specClimate.textContent = m.climate;
    specLife.textContent = m.life;
    materialCube.classList.remove('is-swapping');
  }, 150);
}

swatchBtns.forEach((btn) => {
  btn.addEventListener('click', () => selectMaterial(btn.dataset.mat));
});

if (materialCube) {
  materialCube.addEventListener('click', () => {
    const nextIdx = (MAT_ORDER.indexOf(activeMatKey) + 1) % MAT_ORDER.length;
    selectMaterial(MAT_ORDER[nextIdx]);
  });

  const stageWrap = materialCube.parentElement;
  if (stageWrap && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stageWrap.addEventListener('mousemove', (e) => {
      const r = stageWrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 34;
      const rotX = (0.5 - y) * 24;
      materialCube.style.transform = `rotateY(${rotY.toFixed(1)}deg) rotateX(${rotX.toFixed(1)}deg)`;
      materialCube.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      materialCube.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
    stageWrap.addEventListener('mouseleave', () => {
      const m = MATERIAL_CATALOG[activeMatKey];
      if (m) materialCube.style.transform = m.rot;
    });
  }
}

/* --------------------------------------------------------------------------
   8. Engineering Standards Smooth Accordion
   -------------------------------------------------------------------------- */
const accItems = Array.from(document.querySelectorAll('.acc-item'));
accItems.forEach((item) => {
  const trigger = item.querySelector('.acc-trigger');
  if (!trigger) return;
  trigger.addEventListener('click', () => {
    const isOpen = item.classList.contains('is-open');
    accItems.forEach((other) => {
      other.classList.remove('is-open');
      const btn = other.querySelector('.acc-trigger');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) {
      item.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
});

