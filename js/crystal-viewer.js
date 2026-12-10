/* ==========================================================================
   Visor 3D Ligero: Cristal Transparente de Escritos (Three.js)
   - Un único modelo 3D optimizado para 60 FPS en escritorio y móvil.
   - Interacción por arrastre (mouse/táctil) para cambiar de escrito.
   - Transición suave entre imagen estática y entorno 3D.
   ========================================================================== */

import * as THREE from 'three';

export class CrystalViewer {
  constructor({ stageEl, canvasWrapEl, staticImgEl, items, onSelect }) {
    this.stageEl = stageEl;
    this.canvasWrapEl = canvasWrapEl;
    this.staticImgEl = staticImgEl;
    this.items = items;
    this.onSelect = onSelect;

    this.currentIndex = 0;
    this.textures = new Map();
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.dragDeltaX = 0;

    this.targetRotY = 0;
    this.targetRotX = 0;
    this.spinImpulse = 0;
    this.time = 0;
    this.rafId = null;

    this.init();
  }

  init() {
    try {
      const width = this.canvasWrapEl.clientWidth || 420;
      const height = this.canvasWrapEl.clientHeight || 420;

      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
      this.camera.position.set(0, 0.05, 6.2);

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
      this.buildCrystal();
      this.buildAmbientParticles();
      this.preloadTextures();
      this.bindEvents();

      // Mostrar el primer escrito y activar transición suave Estático -> 3D
      this.applyItemTexture(0, true);
      this.animate();

      requestAnimationFrame(() => {
        setTimeout(() => {
          this.stageEl.classList.add('is-3d-ready');
        }, 280);
      });
    } catch (err) {
      // Fallback limpio: si WebGL no está disponible, se mantiene la vista estática
      console.warn('WebGL no disponible, manteniendo vista estática:', err);
    }
  }

  setupLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    this.keyLight.position.set(3.5, 4.5, 5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x6e95ff, 1.4);
    this.rimLight.position.set(-4, -2.5, 3);
    this.scene.add(this.rimLight);
  }

  buildCrystal() {
    this.crystalGroup = new THREE.Group();

    // 1. Imagen central dentro del cristal
    const artGeo = new THREE.PlaneGeometry(1.94, 2.58);
    this.artMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1
    });
    this.artMesh = new THREE.Mesh(artGeo, this.artMaterial);
    this.crystalGroup.add(this.artMesh);

    // 2. Marco / Prisma de cristal transparente envolvente
    const glassGeo = new THREE.BoxGeometry(2.34, 2.98, 0.34);
    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe6efff,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.06,
      reflectivity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false
    });
    this.glassMesh = new THREE.Mesh(glassGeo, this.glassMaterial);
    this.crystalGroup.add(this.glassMesh);

    // 3. Aristas luminosas sutiles para definir el volumen del cristal
    const edgesGeo = new THREE.EdgesGeometry(glassGeo);
    this.edgesMaterial = new THREE.LineBasicMaterial({
      color: 0x254edb,
      transparent: true,
      opacity: 0.42
    });
    this.edgesMesh = new THREE.LineSegments(edgesGeo, this.edgesMaterial);
    this.crystalGroup.add(this.edgesMesh);

    this.scene.add(this.crystalGroup);
  }

  buildAmbientParticles() {
    const count = 26;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 5.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.2 - 0.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.particlesMaterial = new THREE.PointsMaterial({
      color: 0x254edb,
      size: 0.045,
      transparent: true,
      opacity: 0.38
    });
    this.particles = new THREE.Points(geo, this.particlesMaterial);
    this.scene.add(this.particles);
  }

  preloadTextures() {
    const loader = new THREE.TextureLoader();
    this.items.forEach((item, index) => {
      loader.load(item.cover, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        this.textures.set(index, tex);
        if (index === this.currentIndex && this.artMaterial) {
          this.artMaterial.map = tex;
          this.artMaterial.needsUpdate = true;
        }
      });
    });
  }

  applyItemTexture(index, immediate = false) {
    const item = this.items[index];
    if (!item) return;

    if (this.staticImgEl) {
      this.staticImgEl.src = item.cover;
      this.staticImgEl.alt = `Portada de ${item.title}`;
    }

    const cached = this.textures.get(index);
    if (cached && this.artMaterial) {
      if (immediate) {
        this.artMaterial.map = cached;
        this.artMaterial.needsUpdate = true;
      } else {
        // Transición suave de opacidad al cambiar de obra
        this.artMaterial.opacity = 0.25;
        setTimeout(() => {
          this.artMaterial.map = cached;
          this.artMaterial.needsUpdate = true;
          this.artMaterial.opacity = 1;
        }, 120);
      }
    }
  }

  selectIndex(newIndex, direction = 1) {
    const total = this.items.length;
    const normalized = ((newIndex % total) + total) % total;
    if (normalized === this.currentIndex) return;

    this.currentIndex = normalized;
    this.spinImpulse += direction * Math.PI * 0.85;
    this.applyItemTexture(this.currentIndex, false);

    if (typeof this.onSelect === 'function') {
      this.onSelect(this.currentIndex);
    }
  }

  setTheme(theme) {
    if (!this.edgesMaterial || !this.particlesMaterial || !this.glassMaterial) return;
    if (theme === 'dark') {
      this.edgesMaterial.color.setHex(0x89aaff);
      this.edgesMaterial.opacity = 0.55;
      this.particlesMaterial.color.setHex(0x89aaff);
      this.glassMaterial.color.setHex(0x9fbfff);
      this.glassMaterial.opacity = 0.20;
    } else {
      this.edgesMaterial.color.setHex(0x254edb);
      this.edgesMaterial.opacity = 0.42;
      this.particlesMaterial.color.setHex(0x254edb);
      this.glassMaterial.color.setHex(0xe6efff);
      this.glassMaterial.opacity = 0.24;
    }
  }

  bindEvents() {
    const el = this.canvasWrapEl;

    el.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragDeltaX = 0;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.isDragging) {
        // Inclinación sutil al pasar el cursor
        const rect = el.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        this.targetRotY = nx * 0.22;
        this.targetRotX = -ny * 0.14;
        return;
      }

      this.dragDeltaX = e.clientX - this.dragStartX;
      const deltaY = e.clientY - this.dragStartY;
      this.targetRotY = THREE.MathUtils.clamp(this.dragDeltaX * 0.0085, -1.1, 1.1);
      this.targetRotX = THREE.MathUtils.clamp(deltaY * 0.004, -0.35, 0.35);
    });

    const endDrag = () => {
      if (!this.isDragging) return;
      this.isDragging = false;

      // Si arrastró suficiente hacia izquierda o derecha, cambia de escrito
      if (this.dragDeltaX <= -55) {
        this.selectIndex(this.currentIndex + 1, 1);
      } else if (this.dragDeltaX >= 55) {
        this.selectIndex(this.currentIndex - 1, -1);
      }

      this.targetRotY = 0;
      this.targetRotX = 0;
      this.dragDeltaX = 0;
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('pointerleave', () => {
      if (!this.isDragging) {
        this.targetRotY = 0;
        this.targetRotX = 0;
      }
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

    if (this.crystalGroup) {
      // Flotación suave indirecta
      this.crystalGroup.position.y = Math.sin(this.time * 1.35) * 0.075;

      // Amortiguación suave de rotación + impulso al cambiar de obra
      this.spinImpulse *= 0.88;
      const desiredY = this.targetRotY + Math.sin(this.time * 0.7) * 0.08 + this.spinImpulse;
      const desiredX = this.targetRotX + Math.cos(this.time * 0.55) * 0.04;

      this.crystalGroup.rotation.y += (desiredY - this.crystalGroup.rotation.y) * 0.1;
      this.crystalGroup.rotation.x += (desiredX - this.crystalGroup.rotation.x) * 0.1;
    }

    if (this.particles) {
      this.particles.rotation.y = this.time * 0.04;
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
