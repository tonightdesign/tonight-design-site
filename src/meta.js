/*
  What Google and link previews (WhatsApp, Instagram, LinkedIn) read for each page.
  The Worker writes these into the HTML before it is sent; the pages use the same titles.
  The cube home page has its own tags in public/cube/index.html.
  A new project page needs an entry here and a line in public/sitemap.xml.
  `private` pages are for one client: they stay out of search results.
  Every other page also lives at /es/..., with the title and description in `es`.
*/
export const META = {
  '/work/ahau-collection': {
    title: 'Ahau Collection, hotel branding in Tulum · tonight.design',
    description: 'Four boutique hotels in Tulum, one design system. Six years on the brands, from menus and social media content to campaigns.',
    image: '/img/og-ahau-collection.jpg',
    es: {
      title: 'Ahau Collection, marca de hoteles en Tulum · tonight.design',
      description: 'Cuatro hoteles boutique en Tulum, un solo sistema de diseño. Seis años en las marcas, de los menús y el contenido para redes a las campañas.',
    },
  },
  '/work/la-reserva': {
    title: 'La Reserva, website and Meta ads · tonight.design',
    description: 'Branded residences in Tulum. I designed the website and the brochure, run their Meta ads and make the creative for buyers and brokers.',
    image: '/img/og-la-reserva.jpg',
    es: {
      title: 'La Reserva, sitio web y anuncios en Meta · tonight.design',
      description: 'Residencias de marca en Tulum. Diseñé el sitio web y el brochure, manejo sus anuncios en Meta y hago el creativo para compradores y brokers.',
    },
  },
  '/work/mare': {
    title: 'Máre, a beach club brand in Tulum · tonight.design',
    description: 'A restaurant and beach club brand made from scratch: a brush wordmark, a cast of hand-drawn characters and the menus.',
    image: '/img/og-mare.jpg',
    es: {
      title: 'Máre, marca de un beach club en Tulum · tonight.design',
      description: 'Una marca de restaurante y beach club hecha desde cero: un logo a pincel, un elenco de personajes dibujados a mano y los menús.',
    },
  },
  '/work/yuu': {
    title: 'YUU, restaurant ads and menus in Tulum · tonight.design',
    description: 'A temaki restaurant and listening bar on the Tulum beach road. Meta ads in English and Spanish, photography and the menus.',
    image: '/img/og-yuu.jpg',
    es: {
      title: 'YUU, anuncios y menús de restaurante en Tulum · tonight.design',
      description: 'Un restaurante de temakis y listening bar en la Zona Hotelera de Tulum. Anuncios en Meta en español y en inglés, fotografía y los menús.',
    },
  },
  '/work/kin-kakaw': {
    title: 'K’in Kakaw, restaurant branding in Tulum · tonight.design',
    description: 'A plant-based restaurant in Tulum, part of Ahau Collection. The brand, the menu in Spanish and English, and the rules on one page.',
    image: '/img/og-kin-kakaw.jpg',
    es: {
      title: 'K’in Kakaw, marca de un restaurante en Tulum · tonight.design',
      description: 'Un restaurante plant-based en Tulum, parte de Ahau Collection. La marca, el menú en español y en inglés, y las reglas en una página.',
    },
  },
  '/work/mr-shmokey': {
    title: 'Mr. Shmokey, menus and food photography · tonight.design',
    description: 'A smokehouse and coffee bar in Tulum. Food photography and branded menus, from the light boxes over the counter to the printed ones along the bar.',
    image: '/img/og-mr-shmokey.jpg',
    es: {
      title: 'Mr. Shmokey, menús y fotografía de comida · tonight.design',
      description: 'Smokehouse y coffee bar en Tulum. Fotografía de comida y menús de marca, de las cajas de luz sobre la barra a los impresos del mostrador.',
    },
  },
  '/work/whiteout-sessions': {
    title: 'Whiteout Sessions, event identity · tonight.design',
    description: 'A self-initiated identity for winter nights of electronic music in Niseko, built from my own snowboard photography and 3D light forms.',
    image: '/img/og-whiteout-sessions.jpg',
    es: {
      title: 'Whiteout Sessions, identidad para eventos · tonight.design',
      description: 'Una identidad propia para noches de invierno de música electrónica en Niseko, hecha con mi fotografía de snowboard y formas de luz en 3D.',
    },
  },
  '/whiteout': {
    title: 'Whiteout Sessions · a concept by tonight.design',
    description: 'A concept event site for winter nights of electronic music in Niseko, built from my own snowboard photography. Not a real event.',
    image: '/img/og-whiteout-sessions.jpg',
    es: {
      title: 'Whiteout Sessions · un concepto de tonight.design',
      description: 'Un sitio de evento conceptual para noches de invierno de música electrónica en Niseko, hecho con mi fotografía de snowboard. No es un evento real.',
    },
  },
  '/brief': {
    title: 'Start a project · tonight.design',
    description: 'Nine short questions, about five minutes. Your answers come straight to me and I reply within one business day.',
    es: {
      title: 'Empecemos un proyecto · tonight.design',
      description: 'Nueve preguntas cortas, unos cinco minutos. Sus respuestas me llegan directo y le contesto en un día hábil.',
    },
  },
  '/brief/review': {
    title: 'Free review · tonight.design',
    description: 'Send me your links. Within 24 hours I go through your ads, website and social as a new customer would, and show you where they hesitate or leave.',
    es: {
      title: 'Revisión gratuita · tonight.design',
      description: 'Mándeme sus enlaces. En 24 horas reviso sus anuncios, su sitio web y sus redes como un cliente nuevo, y le muestro dónde dudan o se van.',
    },
  },
  '/brief/brand': {
    private: true, lang: 'es',
    title: 'Descubrimiento de marca · tonight.design',
    description: 'Diecisiete preguntas, unos diez minutos, para entender su negocio antes de diseñar.',
  },
  '/brief/kin-kakaw': {
    private: true, lang: 'es',
    title: 'K’in Kakaw · descubrimiento de marca · tonight.design',
    description: 'Diecisiete preguntas, unos diez minutos, para entender su negocio antes de diseñar.',
  },
  '/casachina': {
    private: true, lang: 'es',
    title: 'Casa China Bacalar · renders · tonight.design',
    description: 'Veintidós preguntas, unos quince minutos, para que los renders se parezcan a lo que tiene en mente.',
  },
}

/** '/es/work/mare' -> '/work/mare'. English paths come back as they are. */
export const basePath = (path) => path.replace(/^\/es(?=\/|$)/, '') || '/'

export const isEs = (path) => /^\/es(\/|$)/.test(path)

/** The same page's address in `lang`, or null when the page has only one (client briefs, 404). */
export function twin(path, lang) {
  const base = basePath(path).replace(/(.)\/$/, '$1')
  if (base !== '/' && (!Object.hasOwn(META, base) || META[base].private)) return null
  return lang === 'es' ? `/es${base}` : base
}

export const metaFor = (base, lang) => (lang === 'es' && META[base]?.es ? { ...META[base], ...META[base].es } : META[base])
