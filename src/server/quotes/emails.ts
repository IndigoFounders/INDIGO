// Correos del cotizador: al cliente (en su idioma, con su código) y al equipo (en español, sin el
// código). Todo texto sale del diccionario.
import { fill, localizedPath, t, type Locale, type MessageKey } from '../../i18n';
import { brand, palettes } from '../../lib/brand';
import type { Quote } from '../../lib/quote/schema';

const ink = brand.ink;
const dim = palettes.mono[4];
import type { Email } from './ports';

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const paragraphs = (lines: string[]) =>
  lines.map((line) => `<p style="margin:0 0 16px">${escape(line)}</p>`).join('');

export function clientEmail(quote: Quote, code: string, siteUrl: string): Email {
  return codeEmail(
    { name: quote.name, email: quote.email, locale: quote.locale },
    code,
    siteUrl,
    'quoteEmail.subject',
    'quoteEmail.intro',
  );
}

/** Correo con un código nuevo, cuando el equipo lo regenera desde el panel. */
export function newCodeEmail(
  client: { name: string; email: string; locale: Locale },
  code: string,
  siteUrl: string,
): Email {
  return codeEmail(client, code, siteUrl, 'quoteEmail.newSubject', 'quoteEmail.newIntro');
}

function codeEmail(
  client: { name: string; email: string; locale: Locale },
  code: string,
  siteUrl: string,
  subjectKey: MessageKey,
  introKey: MessageKey,
): Email {
  const { locale } = client;
  const trackUrl = `${siteUrl}${localizedPath(locale, '/seguimiento')}`;
  const greeting = fill(t(locale, 'quoteEmail.greeting'), { name: client.name });
  const intro = t(locale, introKey);
  const codeLine = t(locale, 'quoteEmail.code');
  const track = t(locale, 'quoteEmail.track');
  const keep = t(locale, 'quoteEmail.keep');
  const sign = t(locale, 'quoteEmail.sign');
  return {
    to: client.email,
    subject: t(locale, subjectKey),
    text: [greeting, '', intro, '', codeLine, code, '', track, trackUrl, '', keep, '', sign].join(
      '\n',
    ),
    html:
      `<div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:${ink}">` +
      paragraphs([greeting, intro, codeLine]) +
      `<p style="margin:0 0 24px;font:700 28px/1.2 Menlo,Consolas,monospace;letter-spacing:0.08em">${escape(code)}</p>` +
      paragraphs([track]) +
      `<p style="margin:0 0 16px"><a href="${escape(trackUrl)}" style="color:${ink}">${escape(trackUrl)}</a></p>` +
      paragraphs([keep, sign]) +
      `</div>`,
  };
}

export function teamEmail(quote: Quote, to: string): Email {
  const es = (key: Parameters<typeof t>[1]) => t('es', key);
  const rows: [string, string][] = [
    [es('quote.review.needs'), quote.projectTypes.map((p) => es(`quote.types.${p}`)).join(', ')],
    [es('quote.review.stage'), es(`quote.stages.${quote.stage}`)],
    [es('quote.plan.timeline'), es(`quote.timelines.${quote.timeline}`)],
    [es('quote.plan.budget'), es(`quote.budgets.${quote.budget}`)],
    [es('quote.contact.name'), quote.name],
    [es('quote.contact.email'), quote.email],
    [es('quote.contact.company'), quote.company || '—'],
    [es('quote.contact.phone'), quote.phone || '—'],
    [es('nav.language'), quote.locale.toUpperCase()],
  ];
  return {
    to,
    replyTo: quote.email,
    subject: fill(es('quoteEmail.teamSubject'), { name: quote.name }),
    text: [
      ...rows.map(([label, value]) => `${label}: ${value}`),
      '',
      `${es('quote.review.problem')}:`,
      quote.problem,
    ].join('\n'),
    html:
      `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:${ink}">` +
      `<table style="border-collapse:collapse">${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:4px 16px 4px 0;color:${dim}">${escape(label)}</td><td style="padding:4px 0">${escape(value)}</td></tr>`,
        )
        .join('')}</table>` +
      `<h3 style="margin:24px 0 8px">${escape(es('quote.review.problem'))}</h3>` +
      `<p style="margin:0;white-space:pre-wrap">${escape(quote.problem)}</p></div>`,
  };
}
