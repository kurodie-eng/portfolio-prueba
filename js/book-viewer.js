/* ==========================================================================
   Visor 3D de Libro Interactivo (Three.js)
   - Modelo 3D de libro de tapa dura que entra cerrado y se abre con el scroll.
   - Al abrirse, revela la portada en la página izquierda y la descripción en la derecha.
   - Incluye animación de paso de página al cambiar de escrito.
   ========================================================================== */

import * as THREE from 'three';

export class BookViewer {
  constructor({ containerEl, canvasWrapEl, spreadOverlayEl, items, onSelect, onOpenProgress }) {
    this.containerEl = containerEl;
    this.canvasWrapEl = canvasWrapEl;
    this.spreadOverlayEl = spreadOverlayEl;
    this.items = items || [];
    this.onSelect = onSelect;
    this.onOpenProgress = onOpenProgress;

    this.currentIndex = 0;
    this.textures = new Map();
    this.scrollProgress = 0; // 0 = entrada/cerrado, 1 = abierto completamente
    this.targetScrollProgress = 0;
    this.pageFlipProgress = 0;
    this.isFlipping = false;
    this.flipDirection = 1;

    this.pointerX = 0;
    this.pointerY = 0;
    this.isBookOpen = false;
    this.lastNotifiedOpen = null;
    this.time = 0;
    this.rafId = null;

    this.pageWidth = 2.05;
    this.pageHeight = 2.75;
    this.coverThickness = 0.06;
    this.blockThickness = 0.24;

    this.init();
  }

  init() {
    try {
      const width = this.canvasWrapEl.clientWidth || 960;
      const height = this.canvasWrapEl.clientHeight || 580;

      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
      this.camera.position.set(0, 0.12, 5.65);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.canvasWrapEl.appendChild(this.renderer.domElement);

      this.setupLights();
      this.buildBook();
      this.preloadTextures();
      this.bindEvents();

      this.containerEl.classList.add('is-3d-ready');
      this.animate();
    } catch (err) {
      console.warn('WebGL no disponible, usando vista estática del libro:', err);
      this.containerEl.classList.add('is-fallback');
    }
  }

  setupLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.45);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    this.keyLight.position.set(3.2, 4.8, 5.5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x6e95ff, 1.0);
    this.rimLight.position.set(-4.5, -2.0, 3.5);
    this.scene.add(this.rimLight);
  }

  createCoverTexture(title = 'LEÓN G.') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');

    // Fondo de tela editorial profunda
    const grad = ctx.createLinearGradient(0, 0, 512, 680);
    grad.addColorStop(0, '#1B253B');
    grad.addColorStop(1, '#101624');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 680);

    // Marco dorado/sutil interior
    ctx.strokeStyle = 'rgba(218, 190, 130, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 440, 608);

    ctx.strokeStyle = 'rgba(218, 190, 130, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 416, 584);

    // Tipografía grabada en portada
    ctx.fillStyle = '#E8D5A7';
    ctx.textAlign = 'center';
    ctx.font = '600 20px Georgia, serif';
    ctx.fillText('ARCHIVO LITERARIO', 256, 210);

    ctx.font = '700 44px Georgia, serif';
    ctx.fillText(title.toUpperCase(), 256, 320);

    ctx.fillStyle = 'rgba(232, 213, 167, 0.65)';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Relatos · Ensayos · Poesía', 256, 378);

    // Detalle ornamental
    ctx.beginPath();
    ctx.moveTo(186, 430);
    ctx.lineTo(326, 430);
    ctx.strokeStyle = 'rgba(232, 213, 167, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildBook() {
    this.bookGroup = new THREE.Group();

    const pw = this.pageWidth;
    const ph = this.pageHeight;
    const ct = this.coverThickness;
    const bt = this.blockThickness;

    // Materiales
    this.coverTex = this.createCoverTexture('José Uriel');
    this.coverMat = new THREE.MeshStandardMaterial({
      color: 0x1b253b,
      roughness: 0.65,
      metalness: 0.08
    });
    this.frontCoverMat = new THREE.MeshStandardMaterial({
      map: this.coverTex,
      roughness: 0.58,
      metalness: 0.12
    });
    this.paperMat = new THREE.MeshStandardMaterial({
      color: 0xf7f3ea,
      roughness: 0.88,
      metalness: 0.02
    });
    this.paperEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe9e1d2,
      roughness: 0.9,
      metalness: 0.01
    });

    // 1. Contraportada + Bloque derecho de páginas (fijo respecto al lomo en x = 0)
    const backCoverGeo = new THREE.BoxGeometry(pw + 0.08, ph + 0.12, ct);
    const backCover = new THREE.Mesh(backCoverGeo, this.coverMat);
    backCover.position.set((pw + 0.08) / 2, 0, -bt / 2 - ct / 2);
    this.bookGroup.add(backCover);

    const rightBlockGeo = new THREE.BoxGeometry(pw, ph, bt / 2);
    const rightBlock = new THREE.Mesh(rightBlockGeo, this.paperEdgeMat);
    rightBlock.position.set(pw / 2, 0, -bt / 4);
    this.bookGroup.add(rightBlock);

    // Superficie visible de la página derecha
    const rightPageGeo = new THREE.PlaneGeometry(pw - 0.06, ph - 0.08);
    this.rightPageMat = new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.9,
      metalness: 0.01
    });
    this.rightPageMesh = new THREE.Mesh(rightPageGeo, this.rightPageMat);
    this.rightPageMesh.position.set(pw / 2, 0, 0.004);
    this.bookGroup.add(this.rightPageMesh);

    // 2. Lomo (Spine) en x = 0
    const spineGeo = new THREE.BoxGeometry(ct * 1.4, ph + 0.12, bt + ct * 2);
    const spineMesh = new THREE.Mesh(spineGeo, this.coverMat);
    spineMesh.position.set(-ct * 0.25, 0, 0);
    this.bookGroup.add(spineMesh);

    // 3. Pivote de tapa frontal + página izquierda (gira alrededor de x = 0)
    this.frontPivot = new THREE.Group();
    this.frontPivot.position.set(0, 0, 0);

    // Bloque izquierdo de páginas
    const leftBlockGeo = new THREE.BoxGeometry(pw, ph, bt / 2);
    const leftBlock = new THREE.Mesh(leftBlockGeo, this.paperEdgeMat);
    leftBlock.position.set(pw / 2, 0, bt / 4);
    this.frontPivot.add(leftBlock);

    // Tapa frontal (cara exterior con textura grabada)
    const frontCoverGeo = new THREE.BoxGeometry(pw + 0.08, ph + 0.12, ct);
    const frontCoverMaterials = [
      this.coverMat,
      this.coverMat,
      this.coverMat,
      this.coverMat,
      this.frontCoverMat, // cara frontal (+Z)
      this.coverMat
    ];
    const frontCover = new THREE.Mesh(frontCoverGeo, frontCoverMaterials);
    frontCover.position.set((pw + 0.08) / 2, 0, bt / 2 + ct / 2);
    this.frontPivot.add(frontCover);

    // Página izquierda interior (cara -Z del pivote, visible al abrirse)
    const leftPageGeo = new THREE.PlaneGeometry(pw - 0.06, ph - 0.08);
    this.leftPageMat = new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.85,
      metalness: 0.02
    });
    this.leftPageMesh = new THREE.Mesh(leftPageGeo, this.leftPageMat);
    this.leftPageMesh.position.set(pw / 2, 0, -0.004);
    this.leftPageMesh.rotation.y = Math.PI;
    this.frontPivot.add(this.leftPageMesh);

    // Portada del escrito impresa en la página izquierda
    const artGeo = new THREE.PlaneGeometry(pw * 0.72, pw * 0.72 * 1.28);
    this.leftArtMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96
    });
    this.leftArtMesh = new THREE.Mesh(artGeo, this.leftArtMat);
    this.leftArtMesh.position.set(pw / 2, 0, -0.008);
    this.leftArtMesh.rotation.y = Math.PI;
    this.frontPivot.add(this.leftArtMesh);

    this.bookGroup.add(this.frontPivot);

    // 4. Hoja animada para cambio de escrito
    this.flipPivot = new THREE.Group();
    this.flipPivot.position.set(0, 0, 0.035);
    this.flipPivot.visible = false;

    const flipGeo = new THREE.PlaneGeometry(pw - 0.08, ph - 0.1);
    const flipMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e7,
      side: THREE.DoubleSide,
      roughness: 0.85
    });
    const flipSheet = new THREE.Mesh(flipGeo, flipMat);
    flipSheet.position.set(pw / 2, 0, 0);
    this.flipPivot.add(flipSheet);
    this.bookGroup.add(this.flipPivot);

    this.scene.add(this.bookGroup);

    // 5. Sombra de contacto suave bajo el libro
    this.buildContactShadow();
  }

  buildContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 64, 12, 128, 64, 124);
    grad.addColorStop(0, 'rgba(20, 16, 12, 0.48)');
    grad.addColorStop(0.55, 'rgba(20, 16, 12, 0.16)');
    grad.addColorStop(1, 'rgba(20, 16, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    const shadowTex = new THREE.CanvasTexture(canvas);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const shadowGeo = new THREE.PlaneGeometry(5.2, 2.2);
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.position.set(0, -1.62, -0.2);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadowMesh);
  }

  preloadTextures() {
    const loader = new THREE.TextureLoader();
    this.items.forEach((item, index) => {
      loader.load(item.cover, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        this.textures.set(index, tex);
        if (index === this.currentIndex && this.leftArtMat) {
          this.leftArtMat.map = tex;
          this.leftArtMat.needsUpdate = true;
        }
      });
    });
  }

  setScrollProgress(progress) {
    this.targetScrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  selectIndex(newIndex, direction = 1) {
    if (!this.items.length || !this.isBookOpen) return;
    const total = this.items.length;
    const normalized = ((newIndex % total) + total) % total;
    if (normalized === this.currentIndex) return;

    this.currentIndex = normalized;
    this.flipDirection = direction;
    this.pageFlipProgress = 0;
    this.isFlipping = true;
    if (this.flipPivot) this.flipPivot.visible = true;

    const cached = this.textures.get(normalized);
    if (cached && this.leftArtMat) {
      this.leftArtMat.map = cached;
      this.leftArtMat.needsUpdate = true;
    }

    if (typeof this.onSelect === 'function') {
      this.onSelect(this.currentIndex);
    }
  }

  setTheme(theme) {
    if (!this.rimLight || !this.coverMat) return;
    if (theme === 'dark') {
      this.rimLight.color.setHex(0x89aaff);
      this.rimLight.intensity = 1.25;
      if (this.shadowMat) this.shadowMat.opacity = 0.36;
    } else {
      this.rimLight.color.setHex(0xd4a85f);
      this.rimLight.intensity = 1.05;
      if (this.shadowMat) this.shadowMat.opacity = 0.24;
    }
  }

  bindEvents() {
    const el = this.containerEl;
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      this.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      this.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    });

    el.addEventListener('pointerleave', () => {
      this.pointerX = 0;
      this.pointerY = 0;
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    if (!this.renderer || !this.camera || !this.canvasWrapEl) return;
    const width = this.canvasWrapEl.clientWidth;
    const height = this.canvasWrapEl.clientHeight;
    if (!width || !height) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    this.rafId = requestAnimationFrame(() => this.animate());
    this.time += 0.016;

    // Interpolación suave hacia el progreso del scroll
    this.scrollProgress += (this.targetScrollProgress - this.scrollProgress) * 0.14;

    if (this.bookGroup && this.frontPivot) {
      // Fase 1 (0 -> 0.25): El libro entra cerrado y se acomoda
      // Fase 2 (0.25 -> 0.85): El libro se abre suavemente
      // Fase 3 (0.85 -> 1.0): Libro completamente abierto mostrando ambas páginas
      const openFactor = THREE.MathUtils.clamp((this.scrollProgress - 0.22) / 0.62, 0, 1);
      const easedOpen = 1 - Math.pow(1 - openFactor, 3);

      // Centrar el libro: cerrado (centro en pageWidth/2 -> desplazado -pageWidth/2), abierto (lomo en 0)
      const closedOffsetX = -this.pageWidth / 2;
      this.bookGroup.position.x = THREE.MathUtils.lerp(closedOffsetX, 0, easedOpen);
      this.bookGroup.position.y = Math.sin(this.time * 1.2) * 0.035;

      // Escala de entrada
      const entranceScale = THREE.MathUtils.lerp(0.82, 1.0, Math.min(this.scrollProgress / 0.25, 1));
      this.bookGroup.scale.setScalar(entranceScale);

      if (this.shadowMesh) {
        this.shadowMesh.scale.set(
          THREE.MathUtils.lerp(0.68, 1.18, easedOpen) * entranceScale,
          entranceScale,
          1
        );
      }

      // Rotación sutil de ángulo cerrado a plano de lectura + micro-inclinación del puntero
      const baseRotY = THREE.MathUtils.lerp(-0.42, 0, easedOpen);
      const baseRotX = THREE.MathUtils.lerp(0.24, 0.06, easedOpen);
      this.bookGroup.rotation.y = baseRotY + this.pointerX * 0.06;
      this.bookGroup.rotation.x = baseRotX - this.pointerY * 0.04;

      // Apertura de la tapa frontal + página izquierda
      this.frontPivot.rotation.y = -easedOpen * Math.PI * 0.96;

      const nowOpen = easedOpen >= 0.86;
      this.isBookOpen = nowOpen;

      // Animación de paso de página al cambiar de escrito (solo si el libro está abierto)
      if (this.isFlipping && this.flipPivot) {
        if (!nowOpen) {
          this.isFlipping = false;
          this.flipPivot.visible = false;
          this.pageFlipProgress = 0;
        } else {
          this.pageFlipProgress += 0.075;
          if (this.pageFlipProgress >= 1) {
            this.isFlipping = false;
            this.flipPivot.visible = false;
            this.pageFlipProgress = 0;
          } else {
            const p = this.flipDirection > 0 ? this.pageFlipProgress : 1 - this.pageFlipProgress;
            this.flipPivot.rotation.y = -p * Math.PI * 0.95;
            this.flipPivot.position.z = 0.035 + Math.sin(p * Math.PI) * 0.14;
          }
        }
      }

      // Notificar apertura solo cuando cambia el estado para evitar escrituras DOM a 60fps
      if (this.lastNotifiedOpen !== nowOpen) {
        this.lastNotifiedOpen = nowOpen;
        if (typeof this.onOpenProgress === 'function') {
          this.onOpenProgress(nowOpen);
        }
      }
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
