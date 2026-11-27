const es = {
  site: {
    name: 'INDIGO',
    tagline: 'Ingeniería con criterio. Software con propósito.',
    description:
      'Estudio de desarrollo de software en La Paz, Bolivia. Sistemas a medida, sitios web y productos digitales.',
  },
  nav: {
    quote: 'Cotizar proyecto',
    track: 'Seguir mi proyecto',
    language: 'Idioma',
    home: 'INDIGO, inicio',
    main: 'Principal',
    purpose: 'Propósito',
    services: 'Servicios',
    process: 'Proceso',
    team: 'Equipo',
  },
  footer: {
    location: 'La Paz, Bolivia',
    rights: 'Todos los derechos reservados.',
  },
  hero: {
    title: 'Software con propósito.',
    titleAccent: 'Ingeniería con criterio.',
    lead: 'Diseñamos y construimos sistemas, sitios y productos digitales que resuelven problemas reales, con una base sólida para crecer.',
    trackLabel: '¿Ya trabajas con nosotros?',
    codeExample: 'Tu código',
    phaseNow: 'Ahora',
    phaseDesign: 'Diseño',
    phaseDev: 'Desarrollo',
    phaseQa: 'QA',
    progress: 'avance',
    lastUpdate: 'Última novedad: primera versión lista para revisión.',
    scroll: 'Desliza',
  },
  lab: {
    title: 'Laboratorio de diseño',
    variantA: 'A · Monolito',
    variantB: 'B · Transparencia',
    variantC: 'C · Horizonte',
  },
} as const;

type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Dictionary = Shape<typeof es>;

const en: Dictionary = {
  site: {
    name: 'INDIGO',
    tagline: 'Engineering with judgment. Software with purpose.',
    description:
      'Software development studio in La Paz, Bolivia. Custom systems, websites and digital products.',
  },
  nav: {
    quote: 'Get a quote',
    track: 'Track my project',
    language: 'Language',
    home: 'INDIGO, home',
    main: 'Main',
    purpose: 'Purpose',
    services: 'Services',
    process: 'Process',
    team: 'Team',
  },
  footer: {
    location: 'La Paz, Bolivia',
    rights: 'All rights reserved.',
  },
  hero: {
    title: 'Software with purpose.',
    titleAccent: 'Engineering with judgment.',
    lead: 'We design and build systems, websites and digital products that solve real problems, on a solid foundation to grow.',
    trackLabel: 'Already working with us?',
    codeExample: 'Your code',
    phaseNow: 'Now',
    phaseDesign: 'Design',
    phaseDev: 'Development',
    phaseQa: 'QA',
    progress: 'progress',
    lastUpdate: 'Latest update: first version ready for review.',
    scroll: 'Scroll',
  },
  lab: {
    title: 'Design lab',
    variantA: 'A · Monolith',
    variantB: 'B · Transparency',
    variantC: 'C · Horizon',
  },
};

export const dictionaries = { es, en } as const;
