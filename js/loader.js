/* ==========================================================================
   Gestor de Skeleton Loaders y Detección de Red Limitada
   ========================================================================== */

import { authorProfile, experienceList, writingsCatalog, socialLinks } from './data.js';

/**
 * Detecta si el usuario navega desde una red con transferencia limitada
 * usando la Network Information API cuando está disponible.
 */
export function isLimitedNetwork() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return ['slow-2g', '2g', '3g'].includes(conn.effectiveType);
}

/**
 * Pinta los skeleton-loaders en todas las secciones de contenido.
 */
export function renderSkeletons() {
  const activeMeta = document.getElementById('active-writing-meta');
  const aboutEl = document.getElementById('about-content');
  const expEl = document.getElementById('experience-content');
  const gridEl = document.getElementById('writings-grid');
  const socialsEl = document.getElementById('socials-content');

  if (activeMeta) {
    activeMeta.innerHTML = `
      <div class="skeleton-block skeleton-line title"></div>
      <div class="skeleton-block skeleton-line medium"></div>
      <div class="skeleton-block skeleton-line short"></div>
    `;
  }

  if (aboutEl) {
    aboutEl.innerHTML = `
      <div class="skeleton-block skeleton-line title" style="margin-top: 1rem;"></div>
      <div class="skeleton-block skeleton-line"></div>
      <div class="skeleton-block skeleton-line medium"></div>
      <div class="skeleton-block skeleton-line short"></div>
    `;
  }

  if (expEl) {
    expEl.innerHTML = `
      <div class="skeleton-block skeleton-card-box"></div>
      <div class="skeleton-block skeleton-card-box"></div>
    `;
  }

  if (gridEl) {
    gridEl.innerHTML = `
      <div class="skeleton-block skeleton-card-box"></div>
      <div class="skeleton-block skeleton-card-box"></div>
      <div class="skeleton-block skeleton-card-box"></div>
      <div class="skeleton-block skeleton-card-box"></div>
    `;
  }

  if (socialsEl) {
    socialsEl.innerHTML = `
      <div class="skeleton-block skeleton-line" style="width: 150px; height: 46px;"></div>
      <div class="skeleton-block skeleton-line" style="width: 150px; height: 46px;"></div>
      <div class="skeleton-block skeleton-line" style="width: 150px; height: 46px;"></div>
    `;
  }
}

/**
 * Carga progresiva de datos mostrando skeleton loaders.
 * En redes limitadas (o simulación), extiende el estado de carga para
 * priorizar estabilidad visual y mostrar el aviso correspondiente.
 */
export async function loadPortfolioContent({ simulateSlow = false } = {}) {
  const limited = simulateSlow || isLimitedNetwork();
  const banner = document.getElementById('network-banner');
  const bannerText = document.getElementById('network-banner-text');

  renderSkeletons();

  if (banner && bannerText) {
    if (limited) {
      bannerText.textContent = simulateSlow
        ? 'Modo red limitada activado: mostrando skeleton-loaders durante la carga progresiva.'
        : 'Conexión de datos limitada detectada: cargando secciones progresivamente.';
      banner.classList.add('visible');
    } else {
      banner.classList.remove('visible');
    }
  }

  const delayMs = limited ? 1550 : 420;
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  return {
    authorProfile,
    experienceList,
    writingsCatalog,
    socialLinks
  };
}
