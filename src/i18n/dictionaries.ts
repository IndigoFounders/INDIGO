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
    subtitle: 'Ingeniería con criterio · La Paz, Bolivia',
    scroll: 'Descubre más',
    posterAlt: 'Interfaz de INDIGO armándose en capas',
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
    subtitle: 'Engineering with judgment · La Paz, Bolivia',
    scroll: 'Discover more',
    posterAlt: 'INDIGO interface assembling in layers',
  },
};

export const dictionaries = { es, en } as const;
