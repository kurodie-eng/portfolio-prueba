/* ==========================================================================
   Controlador Principal: Narrativa Scroll, GSAP ScrollTrigger, Tema y Libro 3D
   ========================================================================== */

import { loadPortfolioContent } from './loader.js';
import { BookViewer } from './book-viewer.js';

let appData = null;
let bookViewer = null;
let activeWritingIndex = 0;
let activeReadingItem = null;

// Evitar que la restauración nativa de scroll del navegador desfase GSAP ScrollTrigger
// antes de que termine la carga asíncrona del contenido.
const initialReloadScrollY = window.scrollY || window.pageYOffset || 0;
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

document.addEventListener('DOMContentLoaded', () => {
  if (initialReloadScrollY > 0) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  initFooterYear();
  initTheme();
  initMobileNav();
  initModals();
  initReadingProtection();
  initPortfolio({ simulateSlow: false });
});

function initFooterYear() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* ==========================================================================
   Selector de Tema (Arranca en Modo Claro por defecto)
   ========================================================================== */

function initTheme() {
  const saved = localStorage.getItem('portfolio-theme');
  const initialTheme = saved === 'dark' ? 'dark' : 'light';
  applyTheme(initialTheme);

  const toggleBtn = document.getElementById('theme-toggle-btn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next);
      localStorage.setItem('portfolio-theme', next);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const sunIcon = document.getElementById('theme-icon-sun');
  const moonIcon = document.getElementById('theme-icon-moon');
  const label = document.getElementById('theme-label');

  if (theme === 'dark') {
    if (sunIcon) sunIcon.style.display = 'none';
    if (moonIcon) moonIcon.style.display = 'block';
    if (label) label.textContent = 'Claro';
  } else {
    if (sunIcon) sunIcon.style.display = 'block';
    if (moonIcon) moonIcon.style.display = 'none';
    if (label) label.textContent = 'Oscuro';
  }

  if (bookViewer) {
    bookViewer.setTheme(theme);
  }
}

/* ==========================================================================
   Navegación Móvil
   ========================================================================== */

function initMobileNav() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (!menuBtn || !drawer) return;

  menuBtn.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      drawer.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ==========================================================================
   Carga e Hidratación de Secciones + Libro 3D + ScrollTrigger
   ========================================================================== */

async function initPortfolio({ simulateSlow }) {
  appData = await loadPortfolioContent({ simulateSlow });

  const heroQuestion = document.getElementById('hero-question');
  if (heroQuestion && appData.authorProfile?.name) {
    heroQuestion.innerHTML = `¿Quién es <span class="hero-name-italic">${appData.authorProfile.name}</span>?`;
  }

  renderAbout(appData.authorProfile);
  renderExperience(appData.experienceList);
  renderSocials(appData.socialLinks);

  if (!bookViewer) {
    const containerEl = document.getElementById('book-3d-container');
    const spreadOverlayEl = document.getElementById('book-spread-overlay');
    const controlsEl = document.getElementById('book-controls');
    const instructionEl = document.getElementById('book-scroll-instruction');

    const syncBookOpenUI = (isOpen) => {
      containerEl?.classList.toggle('is-open', isOpen);
      spreadOverlayEl?.classList.toggle('is-open', isOpen);
      controlsEl?.classList.toggle('is-open', isOpen);
      if (instructionEl) {
        instructionEl.textContent = isOpen
          ? 'Explora la obra o sigue deslizando para llegar a mis redes.'
          : 'Sigue deslizando para abrir el libro y explorar cada escrito.';
      }
    };

    const triggerPageTurnFX = (direction) => {
      if (!spreadOverlayEl) return;
      spreadOverlayEl.classList.remove('is-turning-next', 'is-turning-prev');
      void spreadOverlayEl.offsetWidth;
      spreadOverlayEl.classList.add(direction >= 0 ? 'is-turning-next' : 'is-turning-prev');
    };

    bookViewer = new BookViewer({
      containerEl,
      canvasWrapEl: document.getElementById('book-canvas-wrap'),
      spreadOverlayEl,
      items: appData.writingsCatalog,
      onSelect: (idx) => {
        const dir = idx >= activeWritingIndex ? 1 : -1;
        activeWritingIndex = idx;
        updateActiveBookUI();
        triggerPageTurnFX(dir);
      },
      onOpenProgress: (isOpen) => {
        syncBookOpenUI(isOpen);
      }
    });

    if (containerEl?.classList.contains('is-fallback')) {
      syncBookOpenUI(true);
    }

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    bookViewer.setTheme(currentTheme);

    document.getElementById('book-prev-btn')?.addEventListener('click', () => {
      bookViewer.selectIndex(activeWritingIndex - 1, -1);
    });

    document.getElementById('book-next-btn')?.addEventListener('click', () => {
      bookViewer.selectIndex(activeWritingIndex + 1, 1);
    });

    document.getElementById('book-read-btn')?.addEventListener('click', () => {
      openReadingModal(appData.writingsCatalog[activeWritingIndex]);
    });

    initBookSwipeAndKeys(spreadOverlayEl);
  }

  renderBookDots(appData.writingsCatalog);
  updateActiveBookUI();
  initScrollNarrative();
}

function initBookSwipeAndKeys(spreadOverlayEl) {
  if (spreadOverlayEl) {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    spreadOverlayEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      tracking = true;
      startX = e.clientX;
      startY = e.clientY;
    });

    spreadOverlayEl.addEventListener('pointerup', (e) => {
      if (!tracking || !bookViewer?.isBookOpen) return;
      tracking = false;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          bookViewer.selectIndex(activeWritingIndex + 1, 1);
        } else {
          bookViewer.selectIndex(activeWritingIndex - 1, -1);
        }
      }
    });

    spreadOverlayEl.addEventListener('pointercancel', () => {
      tracking = false;
    });
  }

  document.addEventListener('keydown', (e) => {
    const anyModalOpen = document.querySelector('.modal-backdrop.open');
    if (anyModalOpen || !bookViewer?.isBookOpen) return;

    if (e.key === 'ArrowRight') {
      bookViewer.selectIndex(activeWritingIndex + 1, 1);
    } else if (e.key === 'ArrowLeft') {
      bookViewer.selectIndex(activeWritingIndex - 1, -1);
    }
  });
}

function initScrollNarrative() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const navbar = document.getElementById('main-navbar');

  if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    navbar?.classList.remove('navbar-hidden');
    bookViewer?.setScrollProgress(1);
    document.getElementById('book-3d-container')?.classList.add('is-open');
    document.getElementById('book-spread-overlay')?.classList.add('is-open');
    document.getElementById('book-controls')?.classList.add('is-open');
    return;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  const targetRestoreY = Math.max(initialReloadScrollY, window.scrollY || window.pageYOffset || 0);
  if (targetRestoreY > 0) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // 1. Mostrar navbar al salir del punto neutro inicial
  ScrollTrigger.create({
    trigger: '#inicio',
    start: 'bottom 70%',
    onEnter: () => navbar?.classList.remove('navbar-hidden'),
    onLeaveBack: () => navbar?.classList.add('navbar-hidden')
  });

  // 2. Desvanecer suavemente la frase inicial al bajar
  gsap.to('.neutral-hero-content', {
    opacity: 0,
    y: -36,
    ease: 'none',
    scrollTrigger: {
      trigger: '#inicio',
      start: 'top top',
      end: 'bottom 35%',
      scrub: true
    }
  });

  // 3. Aparición progresiva alternada tipo "bookmarker" (izquierda -> derecha -> izquierda)
  gsap.utils.toArray('.reveal-section').forEach((section, index) => {
    const dir = section.getAttribute('data-reveal') || (index % 2 === 0 ? 'left' : 'right');
    const offsetX = dir === 'left' ? -72 : 72;

    gsap.from(section, {
      opacity: 0,
      x: offsetX,
      y: 18,
      duration: 0.85,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: section,
        start: 'top 84%',
        once: true
      }
    });
  });

  // 4. Libro 3D: aparece cerrado y se abre progresivamente al scrollear (sticky nativo)
  const bookTrigger = ScrollTrigger.create({
    trigger: '#libro',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.5,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      if (bookViewer) {
        bookViewer.setScrollProgress(self.progress);
      }
    }
  });

  // 5. Sincronizar enlace activo de la barra de navegación según la sección visible
  const setActiveNav = (id) => {
    document.querySelectorAll('.nav-links .nav-link, #mobile-drawer .nav-link').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
  };

  ['inicio', 'sobre-mi', 'experiencia', 'libro', 'redes'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 45%',
      end: 'bottom 45%',
      onEnter: () => setActiveNav(id),
      onEnterBack: () => setActiveNav(id)
    });
  });

  ScrollTrigger.refresh(true);

  // Si la página se recargó a mitad del recorrido, restaurar el scroll
  // después de medir todos los triggers y pines desde y = 0.
  if (targetRestoreY > 0) {
    window.scrollTo({ top: targetRestoreY, behavior: 'instant' });
    ScrollTrigger.update();

    const heroEl = document.getElementById('inicio');
    if (heroEl && targetRestoreY > heroEl.offsetHeight * 0.3) {
      navbar?.classList.remove('navbar-hidden');
    }
    if (bookViewer) {
      bookViewer.setScrollProgress(bookTrigger.progress);
    }
  }
}

function renderAbout(profile) {
  const container = document.getElementById('about-content');
  if (!container) return;

  const paragraphs = profile.bio.map((p) => `<p>${p}</p>`).join('');
  const tags = profile.specialties.map((tag) => `<span class="tag-chip">${tag}</span>`).join('');

  container.innerHTML = `
    <div class="about-body fade-in-content">
      ${paragraphs}
      <div class="tags-flex" style="margin-top: 0.45rem;">
        ${tags}
      </div>
    </div>
  `;
}

function renderExperience(items) {
  const container = document.getElementById('experience-content');
  if (!container) return;

  container.innerHTML = items
    .map(
      (item) => `
      <article class="exp-card fade-in-content">
        <span class="exp-period">${item.period}</span>
        <h3 class="exp-role">${item.role}</h3>
        <span class="exp-place">${item.place}</span>
        <p class="exp-summary">${item.summary}</p>
      </article>
    `
    )
    .join('');
}

function renderSocials(links) {
  const container = document.getElementById('socials-content');
  if (!container) return;

  container.innerHTML = links
    .map((s, idx) => {
      const isExternal = s.url.startsWith('http');
      const attrs = isExternal ? 'target="_blank" rel="noopener noreferrer"' : '';
      const copyAttr = s.copyValue ? `data-copy="${s.copyValue}"` : '';
      return `
      <a href="${s.url}" ${attrs} ${copyAttr} data-social-idx="${idx}" class="social-link-card fade-in-content" aria-label="${s.name} (${s.handle})">
        ${s.icon}
        <div>
          <div style="font-weight: 600; line-height: 1.2;">${s.name}</div>
          <div class="social-handle-label" style="font-size: 0.78rem; color: var(--text-muted);">${s.handle}</div>
        </div>
      </a>
    `;
    })
    .join('');

  container.querySelectorAll('[data-copy]').forEach((card) => {
    card.addEventListener('click', async (e) => {
      e.preventDefault();
      const value = card.getAttribute('data-copy');
      const labelEl = card.querySelector('.social-handle-label');
      if (!value || !labelEl) return;

      const original = value;
      try {
        await navigator.clipboard.writeText(value);
        labelEl.textContent = '¡Copiado al portapapeles!';
      } catch {
        labelEl.textContent = `Usuario: ${value}`;
      }
      setTimeout(() => {
        labelEl.textContent = original;
      }, 2000);
    });
  });
}

/* ==========================================================================
   Controles del Libro 3D
   ========================================================================== */

function renderBookDots(writings) {
  const dotsWrap = document.getElementById('book-dots');
  if (!dotsWrap) return;

  dotsWrap.innerHTML = writings
    .map(
      (item, idx) => `
      <button type="button" class="book-dot ${idx === activeWritingIndex ? 'active' : ''}" data-index="${idx}" aria-label="Seleccionar ${item.title}"></button>
    `
    )
    .join('');

  dotsWrap.querySelectorAll('.book-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.getAttribute('data-index'));
      if (bookViewer) {
        const dir = idx >= activeWritingIndex ? 1 : -1;
        bookViewer.selectIndex(idx, dir);
      }
    });
  });
}

function updateActiveBookUI() {
  if (!appData) return;
  const total = appData.writingsCatalog.length;
  const item = appData.writingsCatalog[activeWritingIndex];
  if (!item) return;

  const pageCover = document.getElementById('book-page-cover');
  const staticCover = document.getElementById('book-static-cover');
  const pageMeta = document.getElementById('book-page-meta');
  const pageCounter = document.getElementById('book-page-counter');
  const pageTitle = document.getElementById('book-page-title');
  const pageDesc = document.getElementById('book-page-desc');

  if (pageCover) {
    pageCover.src = item.cover;
    pageCover.alt = `Portada de ${item.title}`;
  }
  if (staticCover) {
    staticCover.src = item.cover;
    staticCover.alt = `Portada de ${item.title}`;
  }
  if (pageMeta) pageMeta.textContent = `${item.genre} · ${item.year} · ${item.readTime}`;
  if (pageCounter) {
    pageCounter.textContent = `${String(activeWritingIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
  if (pageTitle) pageTitle.textContent = item.title;
  if (pageDesc) pageDesc.textContent = item.synopsis;

  document.querySelectorAll('.book-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === activeWritingIndex);
  });
}

/* ==========================================================================
   Modales: Lectura (Fragmento + PDF Integrado Protegido) y Contacto
   ========================================================================== */

function initModals() {
  const fab = document.getElementById('fab-contact');
  const contactModal = document.getElementById('contact-modal');
  const contactForm = document.getElementById('contact-form');
  const contactStatus = document.getElementById('contact-status');

  fab?.addEventListener('click', () => {
    contactModal?.classList.add('open');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-modal');
      closeModalById(id);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        closeModalById(backdrop.id);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => closeModalById(m.id));
    }
  });

  document.getElementById('tab-excerpt')?.addEventListener('click', () => setReadingMode('excerpt'));
  document.getElementById('tab-pdf')?.addEventListener('click', () => setReadingMode('pdf'));

  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name')?.value.trim();
    if (contactStatus) {
      contactStatus.textContent = `Gracias, ${name || 'lector'}. Tu mensaje ha sido registrado.`;
    }
    contactForm.reset();
    setTimeout(() => {
      if (contactStatus) contactStatus.textContent = '';
      closeModalById('contact-modal');
    }, 1800);
  });
}

function closeModalById(id) {
  if (!id) return;
  const modal = document.getElementById(id);
  modal?.classList.remove('open');

  if (id === 'reading-modal') {
    document.body.classList.remove('reading-protected');
    const pagesEl = document.getElementById('reading-modal-pdf-pages');
    if (pagesEl) pagesEl.innerHTML = '';
  }
}

let pdfjsModulePromise = null;
async function getPdfJs() {
  if (!pdfjsModulePromise) {
    pdfjsModulePromise = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs').then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
      return mod;
    });
  }
  return pdfjsModulePromise;
}

async function renderProtectedPdf(pdfPath) {
  const pagesEl = document.getElementById('reading-modal-pdf-pages');
  if (!pagesEl || !pdfPath) return;

  pagesEl.innerHTML = '<div class="pdf-loading-msg">Cargando obra completa...</div>';
  const expectedTitle = activeReadingItem?.title;

  try {
    const pdfjsLib = await getPdfJs();
    const pdfDoc = await pdfjsLib.getDocument(encodeURI(pdfPath)).promise;
    if (activeReadingItem?.title !== expectedTitle) return;

    pagesEl.innerHTML = '';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      if (activeReadingItem?.title !== expectedTitle) return;

      const viewport = page.getViewport({ scale: 1.35 * dpr });
      const canvas = document.createElement('canvas');
      canvas.className = 'pdf-page-canvas';
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
      pagesEl.appendChild(canvas);
    }
  } catch (err) {
    console.warn('Error al renderizar PDF:', err);
    pagesEl.innerHTML = '<div class="pdf-loading-msg">No se pudo cargar el documento PDF.</div>';
  }
}

function setReadingMode(mode) {
  const tabExcerpt = document.getElementById('tab-excerpt');
  const tabPdf = document.getElementById('tab-pdf');
  const bodyEl = document.getElementById('reading-modal-body');
  const pdfWrap = document.getElementById('reading-modal-pdf-wrap');
  const pagesEl = document.getElementById('reading-modal-pdf-pages');

  const isPdf = mode === 'pdf';

  tabExcerpt?.classList.toggle('active', !isPdf);
  tabExcerpt?.setAttribute('aria-selected', String(!isPdf));
  tabPdf?.classList.toggle('active', isPdf);
  tabPdf?.setAttribute('aria-selected', String(isPdf));

  if (bodyEl) bodyEl.hidden = isPdf;
  if (pdfWrap) pdfWrap.hidden = !isPdf;

  if (isPdf && activeReadingItem?.pdf && pagesEl && !pagesEl.children.length) {
    renderProtectedPdf(activeReadingItem.pdf);
  }
}

function initReadingProtection() {
  const isProtected = () => document.body.classList.contains('reading-protected');

  ['copy', 'cut', 'paste', 'contextmenu', 'selectstart'].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      if (isProtected()) {
        e.preventDefault();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (!isProtected()) return;
    if (e.ctrlKey || e.metaKey) {
      const blocked = ['c', 'x', 'a', 's', 'u', 'p'];
      if (blocked.includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    }
  });
}

function openReadingModal(item) {
  if (!item) return;
  activeReadingItem = item;

  const modal = document.getElementById('reading-modal');
  const genreEl = document.getElementById('reading-modal-genre');
  const titleEl = document.getElementById('reading-modal-title');
  const metaEl = document.getElementById('reading-modal-meta');
  const bodyEl = document.getElementById('reading-modal-body');

  if (genreEl) genreEl.textContent = item.genre;
  if (titleEl) titleEl.textContent = item.title;
  if (metaEl) metaEl.textContent = `Publicado en ${item.year} · Tiempo de lectura: ${item.readTime}`;
  if (bodyEl) {
    bodyEl.innerHTML = item.excerpt.map((p) => `<p>${p}</p>`).join('');
  }

  setReadingMode('excerpt');
  document.body.classList.add('reading-protected');
  modal?.classList.add('open');
}
