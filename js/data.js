/* ==========================================================================
   Datos de Muestra del Portafolio (Orientado a Escritor)
   Reemplaza estos placeholders con tu información real cuando lo desees.
   ========================================================================== */

export const authorProfile = {
  name: "León G.",
  tagline: "Narrativa breve, ensayo y ficción especulativa",
  bio: [
    "Escribo historias que habitan en la frontera entre lo cotidiano y lo insólito. Me interesa cómo la memoria, la arquitectura de los espacios y los pequeños silencios transforman la manera en que entendemos el tiempo.",
    "Este portafolio reúne una selección curada de relatos, ensayos y cuadernos poéticos concebidos como piezas vivas: cada obra se encapsula en su propio prisma visual para invitar a una lectura pausada."
  ],
  specialties: [
    "Relato corto",
    "Ensayo literario",
    "Ficción especulativa",
    "Poesía contemporánea",
    "Edición de estilo"
  ]
};

export const experienceList = [
  {
    period: "2024 — Actualidad",
    role: "Autor y Editor de Boletín",
    place: "Substack · Tinta & Margen",
    summary: "Publicación quincenal de crónicas, ensayos sobre el oficio de escribir y relatos breves para una comunidad de lectores."
  },
  {
    period: "2023 — 2025",
    role: "Colaborador Narrativo",
    place: "Revista Literaria Bruma",
    summary: "Autor de cuatro relatos seleccionados en ediciones temáticas sobre memoria urbana y literatura fantástica."
  },
  {
    period: "2022",
    role: "Antología Colectiva",
    place: "Ediciones del Umbral · Voces de Cristal",
    summary: "Participación con el cuento «El Archivo de las Mareas», finalista en el certamen regional de narrativa breve."
  },
  {
    period: "2020 — 2022",
    role: "Tallerista y Corrector de Estilo",
    place: "Colectivo Palabra Viva",
    summary: "Acompañamiento a nuevos autores en estructura narrativa, ritmo de prosa y revisión editorial."
  }
];

export const writingsCatalog = [
  {
    id: "archivo-mareas",
    title: "El Archivo de las Mareas",
    genre: "Relato",
    year: "2025",
    readTime: "12 min",
    cover: "assets/images/cover-1.jpg",
    synopsis: "Un cartógrafo descubre en un faro abandonado una colección de cartas escritas con sal que solo pueden leerse cuando sube la marea.",
    excerpt: [
      "El faro llevaba tres inviernos apagado, pero sus escaleras aún conservaban el crujido exacto de quien sube con prisa antes de la tormenta. Mateo dejó la linterna sobre el alféizar y observó la mesa de roble: allí no había mapas ni bitácoras de navegación, sino frascos de vidrio numerados con tinta azul.",
      "Cada frasco guardaba un pliego doblado en cuatro. Al principio pensó que las hojas estaban en blanco, hasta que la humedad de la ventana abierta empezó a despertar los trazos. Las letras aparecían lentas, cristalinas, como si el papel recordara el mar del que había salido.",
      "«Quien lee en tierra firme olvida la corriente», decía la primera línea. Mateo comprendió entonces que no estaba catalogando un archivo olvidado, sino escuchando la única conversación que el océano había logrado sostener con el tiempo."
    ]
  },
  {
    id: "geometria-silencio",
    title: "Geometría del Silencio",
    genre: "Ensayo",
    year: "2024",
    readTime: "8 min",
    cover: "assets/images/cover-2.jpg",
    synopsis: "Reflexión sobre los espacios en blanco en la página, la pausa respiratoria y el peso arquitectónico de lo que un texto decide callar.",
    excerpt: [
      "Solemos pensar que escribir consiste en llenar un espacio vacío con palabras precisas. Sin embargo, los textos que perduran en la memoria funcionan de manera inversa: construyen habitaciones donde el lector puede caminar sin tropezar con el exceso.",
      "En la arquitectura minimalista, la luz no existe sin el muro que la recorta. En la prosa ocurre algo idéntico: el silencio entre dos párrafos —esa breve suspensión antes de un giro— es el verdadero material estructural del relato.",
      "Aprender a detener la frase medio segundo antes de explicarlo todo es confiar en la inteligencia emocional de quien lee al otro lado del cristal."
    ]
  },
  {
    id: "ciudad-vidrio",
    title: "Crónica de la Ciudad de Vidrio",
    genre: "Ficción",
    year: "2024",
    readTime: "15 min",
    cover: "assets/images/cover-3.jpg",
    synopsis: "En una metrópoli suspendida entre la niebla, los habitantes conservan sus recuerdos más frágiles dentro de prismas translúcidos.",
    excerpt: [
      "Al caer la tarde, las torres de Caelum no reflejaban el cielo: proyectaban fragmentos de tardes pasadas. Cada ciudadano llevaba colgado al pecho un pequeño prisma donde depositaba una escena que no quería perder —el sonido de una risa, el olor del pan recién horneado, la primera lluvia de octubre.",
      "Clara trabajaba como pulidora de recuerdos opacos. Cuando alguien olvidaba el motivo de una tristeza antigua, el cristal perdía su transparencia y debía ser devuelto a la luz mediante lectura paciente.",
      "Aquel martes recibió un prisma sin nombre que vibraba con un tono cobalto profundo; en su interior no había una imagen fija, sino una pregunta que nadie en la ciudad se había atrevido a formular en voz alta."
    ]
  },
  {
    id: "cuaderno-lluvia",
    title: "Cuaderno de Lluvia",
    genre: "Poesía",
    year: "2023",
    readTime: "6 min",
    cover: "assets/images/cover-4.jpg",
    synopsis: "Serie de poemas breves escritos frente a ventanas empañadas sobre la fugacidad urbana, el otoño y la tinta sobre papel húmedo.",
    excerpt: [
      "I. Detrás del vidrio la avenida se disuelve en trazos ámbar; / ningún reloj mide el instante en que una gota decide caer.",
      "II. Escribo tu nombre con la yema del dedo sobre el vaho / sabiendo que la tarde lo borrará con cortesía, / como borra el viento las huellas en la orilla.",
      "III. Queda, sin embargo, la tibieza del cuarto, / una taza en silencio y la certeza / de que todo lo frágil merece ser contado."
    ]
  }
];

export const socialLinks = [
  {
    name: "Substack · Boletín",
    handle: "@leong.escribe",
    url: "#redes",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v4H4z"></path><path d="M4 10h16v10l-8-4-8 4V10z"></path></svg>`
  },
  {
    name: "Instagram",
    handle: "@leong.letras",
    url: "#redes",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>`
  },
  {
    name: "X / Twitter",
    handle: "@leong_autor",
    url: "#redes",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l16 16"></path><path d="M20 4L4 20"></path></svg>`
  },
  {
    name: "Goodreads",
    handle: "Perfil de Autor",
    url: "#redes",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`
  }
];
