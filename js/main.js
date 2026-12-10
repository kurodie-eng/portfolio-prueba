/* ==========================================================================
   Controlador Principal: DOM, Tema Dark/Light, Filtros, Modales y Visor 3D
   ========================================================================== */

import { loadPortfolioContent } from './loader.js';
import { CrystalViewer } from './crystal-viewer.js';

let appData = null;
let crystalViewer = null;
let activeWritingIndex = 0;
let activeGenre = 'Todos';

document.addEventListener('DOMContentLoaded', () => {
  initFooterYear();
  initTheme();
  initMobileNav();
  initModals();
  initPortfolio({ simulateSlow: false });

  const slowBtn = document.getElementById('simulate-slow-net-btn');
  if (slowBtn) {
    slowBtn.addEventListener('click', () => {
      initPortfolio({ simulateSlow: true });
    });
  }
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

  if (crystalViewer) {
    crystalViewer.setTheme(theme);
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
   Carga e Hidratación de Secciones
   ========================================================================== */

async function initPortfolio({ simulateSlow }) {
  appData = await loadPortfolioContent({ simulateSlow });

  renderAbout(appData.authorProfile);
  renderExperience(appData.experienceList);
  renderSocials(appData.socialLinks);
  renderFilters(appData.writingsCatalog);
  renderWritingsGrid(appData.writingsCatalog);

  if (!crystalViewer) {
    crystalViewer = new CrystalViewer({
      stageEl: document.getElementById('crystal-stage'),
      canvasWrapEl: document.getElementById('crystal-canvas-wrap'),
      staticImgEl: document.getElementById('crystal-static-img'),
      items: appData.writingsCatalog,
      onSelect: (idx) => {
        activeWritingIndex = idx;
        updateActiveWritingUI();
      }
    });

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    crystalViewer.setTheme(currentTheme);

    document.getElementById('crystal-prev')?.addEventListener('click', () => {
      crystalViewer.selectIndex(activeWritingIndex - 1, -1);
    });

    document.getElementById('crystal-next')?.addEventListener('click', () => {
      crystalViewer.selectIndex(activeWritingIndex + 1, 1);
    });
  }

  renderCrystalDots(appData.writingsCatalog);
  updateActiveWritingUI();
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
    .map(
      (s) => `
      <a href="${s.url}" class="social-link-card fade-in-content" aria-label="${s.name} (${s.handle})">
        ${s.icon}
        <div>
          <div style="font-weight: 600; line-height: 1.2;">${s.name}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted);">${s.handle}</div>
        </div>
      </a>
    `
    )
    .join('');
}

/* ==========================================================================
   Filtros, Contador Dinámico y Galería de Escritos
   ========================================================================== */

function renderFilters(writings) {
  const container = document.getElementById('writings-filters');
  if (!container) return;

  const genres = ['Todos', ...new Set(writings.map((w) => w.genre))];
  container.innerHTML = genres
    .map(
      (genre) => `
      <button type="button" class="filter-pill ${genre === activeGenre ? 'active' : ''}" data-genre="${genre}">
        ${genre}
      </button>
    `
    )
    .join('');

  container.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGenre = btn.getAttribute('data-genre') || 'Todos';
      container.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderWritingsGrid(appData.writingsCatalog);
    });
  });
}

function renderWritingsGrid(writings) {
  const grid = document.getElementById('writings-grid');
  const counter = document.getElementById('writings-counter');
  if (!grid) return;

  const filtered = activeGenre === 'Todos'
    ? writings
    : writings.filter((w) => w.genre === activeGenre);

  if (counter) {
    const totalMinutes = filtered.reduce((sum, w) => sum + parseInt(w.readTime, 10), 0);
    const label = filtered.length === 1 ? 'escrito' : 'escritos';
    counter.textContent = `${filtered.length} ${label} · ${totalMinutes} min de lectura`;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const globalIdx = writings.findIndex((w) => w.id === item.id);
      const isSelected = globalIdx === activeWritingIndex;
      return `
        <article class="writing-card fade-in-content ${isSelected ? 'is-selected' : ''}" data-index="${globalIdx}">
          <div class="writing-cover-wrap">
            <img src="${item.cover}" alt="Portada de ${item.title}" loading="lazy">
          </div>
          <div class="writing-card-body">
            <span class="writing-genre">${item.genre} · ${item.year}</span>
            <h3 class="writing-title">${item.title}</h3>
            <p class="writing-synopsis">${item.synopsis}</p>
            <div class="writing-footer">
              <span>${item.readTime}</span>
              <div class="flex-row" style="gap: 0.45rem;">
                <button type="button" class="icon-btn btn-project-3d" data-index="${globalIdx}" style="height: 30px; padding: 0 0.65rem; font-size: 0.78rem;">Ver en 3D</button>
                <button type="button" class="btn-primary btn-read-work" data-index="${globalIdx}" style="padding: 0.32rem 0.75rem; font-size: 0.78rem;">Leer</button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.btn-project-3d').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-index'));
      if (crystalViewer) {
        const dir = idx >= activeWritingIndex ? 1 : -1;
        crystalViewer.selectIndex(idx, dir);
      }
      document.getElementById('inicio')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  grid.querySelectorAll('.btn-read-work').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-index'));
      openReadingModal(appData.writingsCatalog[idx]);
    });
  });
}

function renderCrystalDots(writings) {
  const dotsWrap = document.getElementById('crystal-dots');
  if (!dotsWrap) return;

  dotsWrap.innerHTML = writings
    .map(
      (item, idx) => `
      <button type="button" class="crystal-dot ${idx === activeWritingIndex ? 'active' : ''}" data-index="${idx}" aria-label="Seleccionar ${item.title}"></button>
    `
    )
    .join('');

  dotsWrap.querySelectorAll('.crystal-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.getAttribute('data-index'));
      if (crystalViewer) {
        const dir = idx >= activeWritingIndex ? 1 : -1;
        crystalViewer.selectIndex(idx, dir);
      }
    });
  });
}

function updateActiveWritingUI() {
  if (!appData) return;
  const item = appData.writingsCatalog[activeWritingIndex];
  if (!item) return;

  const badge = document.getElementById('crystal-genre-badge');
  if (badge) {
    badge.textContent = `${item.genre} · ${item.readTime}`;
  }

  const metaEl = document.getElementById('active-writing-meta');
  if (metaEl) {
    metaEl.innerHTML = `
      <div class="fade-in-content">
        <h2 class="active-writing-title">${item.title}</h2>
        <p class="active-writing-excerpt">${item.synopsis}</p>
        <div class="flex-row">
          <button type="button" id="hero-read-btn" class="btn-primary">Leer fragmento</button>
          <a href="#portafolio" class="btn-secondary">Explorar archivo</a>
        </div>
      </div>
    `;
    document.getElementById('hero-read-btn')?.addEventListener('click', () => {
      openReadingModal(item);
    });
  }

  document.querySelectorAll('.crystal-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === activeWritingIndex);
  });

  document.querySelectorAll('.writing-card').forEach((card) => {
    const cardIdx = Number(card.getAttribute('data-index'));
    card.classList.toggle('is-selected', cardIdx === activeWritingIndex);
  });
}

/* ==========================================================================
   Modales: Lectura y Soporte / Contacto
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
      document.getElementById(id)?.classList.remove('open');
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('open');
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    }
  });

  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name')?.value.trim();
    if (contactStatus) {
      contactStatus.textContent = `Gracias, ${name || 'lector'}. Tu mensaje ha sido registrado (demo).`;
    }
    contactForm.reset();
    setTimeout(() => {
      if (contactStatus) contactStatus.textContent = '';
      contactModal?.classList.remove('open');
    }, 1800);
  });
}

function openReadingModal(item) {
  if (!item) return;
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

  modal?.classList.add('open');
}
