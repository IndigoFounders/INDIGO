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
  },
  home: {
    eyebrow: 'Estudio de software · La Paz',
    lead: 'Diseñamos y construimos software que resuelve problemas reales, con una base sólida para crecer.',
    soon: 'Nuevo sitio en construcción.',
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
  },
  home: {
    eyebrow: 'Software studio · La Paz',
    lead: 'We design and build software that solves real problems, on a solid foundation to grow.',
    soon: 'New site under construction.',
  },
};

export const dictionaries = { es, en } as const;
