/*
  What Google and link previews (WhatsApp, Instagram, LinkedIn) read for each page.
  The Worker writes these into the HTML before it is sent; the pages use the same titles.
  The cube home page has its own tags in public/cube/index.html.
  A new project page needs an entry here and a line in public/sitemap.xml.
  `private` pages are for one client: they stay out of search results.
*/
export const META = {
  '/work/ahau-collection': {
    title: 'Ahau Collection, hotel branding in Tulum · tonight.design',
    description: 'Four boutique hotels in Tulum, one design system. Six years on the brands, from menus and social media content to campaigns.',
    image: '/img/og-ahau-collection.jpg',
  },
  '/work/la-reserva': {
    title: 'La Reserva, website and Meta ads · tonight.design',
    description: 'Branded residences in Tulum. I designed the website and the brochure, run their Meta ads and make the creative for buyers and brokers.',
    image: '/img/og-la-reserva.jpg',
  },
  '/work/mare': {
    title: 'Máre, a beach club brand in Tulum · tonight.design',
    description: 'A restaurant and beach club brand made from scratch: a brush wordmark, a cast of hand-drawn characters and the menus.',
    image: '/img/og-mare.jpg',
  },
  '/work/mr-shmokey': {
    title: 'Mr. Shmokey, menus and food photography · tonight.design',
    description: 'A smokehouse and coffee bar in Tulum. Food photography and branded menus, from the light boxes over the counter to the printed ones along the bar.',
    image: '/img/og-mr-shmokey.jpg',
  },
  '/work/whiteout-sessions': {
    title: 'Whiteout Sessions, event identity · tonight.design',
    description: 'A self-initiated identity for winter nights of electronic music in Niseko, built from my own snowboard photography and 3D light forms.',
    image: '/img/og-whiteout-sessions.jpg',
  },
  '/whiteout': {
    title: 'Whiteout Sessions · a concept by tonight.design',
    description: 'A concept event site for winter nights of electronic music in Niseko, built from my own snowboard photography. Not a real event.',
    image: '/img/og-whiteout-sessions.jpg',
  },
  '/brief': {
    title: 'Start a project · tonight.design',
    description: 'Nine short questions, about five minutes. Your answers come straight to me and I reply within one business day.',
  },
  '/brief/review': {
    title: 'Free review · tonight.design',
    description: 'Send me your links. Within 24 hours I go through your ads, website and social as a new customer would, and show you where they hesitate or leave.',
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
