/**
 * tonight.design Worker
 * - Serves the built site from dist/. The React pages are the ones in src/meta.js; any other address is a real 404
 * - / serves the cube home page (public/cube/index.html), and /es/ the same page in Spanish
 * - Every public page also has a Spanish address, /es/...
 * - Old addresses redirect to their new place (MOVED)
 * - www.tonight.design redirects to tonight.design
 * - POST /api/brief emails a brief through Resend
 * - /<brand>/ads/: client ads previews (static, public/<brand>/ads/index.html)
 *
 * Variables (Workers & Pages > tonight-design-site > Settings > Variables and secrets):
 *   RESEND_API_KEY  secret, from resend.com (needed only for the brief)
 *   BRIEF_TO        where briefs go, default julian@tonight.design
 *   BRIEF_FROM      sender on a domain verified in Resend, default "tonight.design <briefs@tonight.design>"
 */

import { META, basePath, isEs, metaFor, twin } from '../src/meta.js'
import { WORK } from '../src/work.js'

// Addresses that moved: the old site's pages, still listed in search, and short or old forms of the briefs
const MOVED = {
  '/studio': '/',
  '/design': '/#work',
  '/logofolio': '/#work',
  '/video': '/#work',
  '/photo': '/#photography',
  '/contact': '/#contact',
  '/ahau-collection': '/work/ahau-collection',
  '/brief/studio': '/brief',
  '/brief/casachina': '/casachina',
  '/brief/walkthrough': '/brief/review',
  '/brief/fixes': '/brief/review',
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname
    // Before the www rule, so an old www address gets where it is going in one hop
    if (Object.hasOwn(MOVED, path)) {
      const to = new URL(MOVED[path], url)
      if (to.hostname === 'www.tonight.design') to.hostname = 'tonight.design'
      to.search = url.search
      return Response.redirect(to.toString(), 301)
    }
    if (url.hostname === 'www.tonight.design') {
      url.hostname = 'tonight.design'
      return Response.redirect(url.toString(), 301)
    }
    if (url.pathname === '/api/brief') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405)
      return handleBrief(request, env)
    }
    // /<brand>/ads (no slash) and /<brand>/adspreview(er) all land on /<brand>/ads/
    const ads = url.pathname.match(/^\/([a-z0-9-]+)\/(?:ads|adspreview|adspreviewer)\/?$/i)
    if (ads && !url.pathname.endsWith('/ads/')) {
      url.pathname = `/${ads[1].toLowerCase()}/ads/`
      return Response.redirect(url.toString(), 301)
    }
    // Ads previews change often: make browsers check for a fresh copy of the page every time
    if (/^\/[a-z0-9-]+\/ads\/(index\.html)?$/i.test(url.pathname) || /^\/ads\/previewer\.(css|js)$/.test(url.pathname)) {
      const res = await env.ASSETS.fetch(request)
      const out = new Response(res.body, res)
      out.headers.set('Cache-Control', 'no-cache')
      return out
    }
    // The front door is the chrome cube (public/cube/index.html); every other page is the React app
    if (url.pathname === '/es') return Response.redirect(new URL('/es/' + url.search, url).toString(), 301)
    if ((url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/es/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const es = url.pathname === '/es/'
      const res = await env.ASSETS.fetch(new Request(new URL('/cube/', url), es ? { method: request.method } : request))
      const out = new Response(res.body, res)
      out.headers.set('Cache-Control', 'no-cache')
      if (!es) return out
      out.headers.delete('ETag')
      out.headers.delete('Last-Modified')
      return spanishHome(out)
    }
    const reads = request.method === 'GET' || request.method === 'HEAD'
    const lang = isEs(path) ? 'es' : 'en'
    const page = basePath(path)
    if (reads && Object.hasOwn(META, page) && (lang === 'en' || twin(path, 'es'))) return withMeta(request, env, page, lang)
    const res = await env.ASSETS.fetch(request)
    // No such page: the app shows its own 404, sent as a real one. Missing files keep the plain 404
    if (res.status === 404 && reads && !/\.[a-z0-9]+$/i.test(path)) return notFound(request, env)
    return res
  },
}

/** The cube page at /es/: same file, with Spanish tags and the Spanish half of its hidden text. */
function spanishHome(res) {
  const title = 'tonight.design · Marcas, sitios web, contenido y anuncios en Meta'
  const description = 'Marcas, sitios web, contenido para redes y anuncios en Meta, en español y en inglés. Trabajo para hoteles, restaurantes y desarrollos inmobiliarios en Tulum.'
  const set = (k, v) => ({ element(e) { e.setAttribute(k, v) } })
  return new HTMLRewriter()
    .on('html', set('lang', 'es'))
    .on('title', { element(e) { e.setInnerContent(title) } })
    .on('meta[name="description"]', set('content', description))
    .on('meta[property="og:description"]', set('content', description))
    .on('link[rel="canonical"]', set('href', 'https://tonight.design/es/'))
    .on('meta[property="og:url"]', set('content', 'https://tonight.design/es/'))
    .on('#about [data-l="en"]', { element(e) { e.tagName = 'template' } })
    .on('#about [data-l="es"]', { element(e) { e.tagName = 'div' } })
    .transform(res)
}

/** The React app's HTML file, index.html, whatever address was asked for. */
function appShell(request, env) {
  // All pages share one file and one ETag, so an edit to META alone would answer 304: always ask for the whole page
  const headers = new Headers(request.headers)
  headers.delete('If-None-Match')
  headers.delete('If-Modified-Since')
  return env.ASSETS.fetch(new Request(new URL('/', request.url), { method: request.method, headers }))
}

async function notFound(request, env) {
  const res = await appShell(request, env)
  const out = new Response(res.body, { status: 404, headers: res.headers })
  out.headers.delete('ETag')
  out.headers.delete('Last-Modified')
  out.headers.set('X-Robots-Tag', 'noindex')
  return new HTMLRewriter().on('title', { element(e) { e.setInnerContent('Page not found · tonight.design') } }).transform(out)
}

/** The page's own words, in the HTML before any script runs. React replaces them with the real page. */
function pageText(page, m, lang) {
  const root = lang === 'es' ? '/es' : ''
  const w = WORK.find((x) => `/work/${x.id}` === page)
  if (!w) return `<h1>${escapeHtml(m.title.split(' · ')[0])}</h1><p>${escapeHtml(m.description)}</p>`
  const part = (h, p) => `${h ? `<h2>${escapeHtml(h[lang])}</h2>` : ''}${p ? `<p>${escapeHtml(p[lang])}</p>` : ''}`
  return `<h1>${escapeHtml(w.name)}</h1>${part(null, w.line)}${part(null, w.intro)}`
    + (w.story || []).map((b) => part(b.k, b.v)).join('')
    + w.sections.map((s) => part(s.title, s.text)).join('')
    + `<ul>${WORK.filter((x) => x !== w).map((x) => `<li><a href="${root}/work/${x.id}">${escapeHtml(x.name)}</a></li>`).join('')}<li><a href="${root}/">tonight.design</a></li></ul>`
}

/** Every React page is the same index.html: write this page's own title, description and preview into it. */
async function withMeta(request, env, page, lang) {
  const m = metaFor(page, lang)
  const res = await appShell(request, env)
  const out = new Response(res.body, res)
  out.headers.delete('ETag')
  out.headers.delete('Last-Modified')
  if (m.private) out.headers.set('X-Robots-Tag', 'noindex')
  const set = (value) => ({ element(e) { e.setAttribute('content', value) } })
  const site = 'https://tonight.design'
  const href = site + (lang === 'es' ? `/es${page}` : page)
  const alternates = m.private ? '' : `<link rel="alternate" hreflang="en" href="${site}${page}"><link rel="alternate" hreflang="es" href="${site}/es${page}"><link rel="alternate" hreflang="x-default" href="${site}${page}">`
  const rewriter = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(m.title) } })
    .on('meta[name="description"]', set(m.description))
    .on('meta[property="og:title"]', set(m.title))
    .on('meta[property="og:description"]', set(m.description))
    .on('head', { element(e) { e.append(`<link rel="canonical" href="${href}">${alternates}<meta property="og:url" content="${href}"><meta property="og:type" content="website">`, { html: true }) } })
  // Visually hidden, so nothing unstyled flashes before React draws the page
  if (!m.private) rewriter.on('#root', { element(e) { e.setInnerContent(`<div style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">${pageText(page, m, lang)}</div>`, { html: true }) } })
  if (m.image) rewriter.on('meta[property="og:image"]', set(`https://tonight.design${m.image}`))
  if (m.lang || lang === 'es') rewriter.on('html', { element(e) { e.setAttribute('lang', m.lang || lang) } })
  return rewriter.transform(out)
}

const MAX_FIELD = 200
const MAX_ANSWERS = 20000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

const clean = (v, max = MAX_FIELD) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max)

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

async function handleBrief(request, env) {
  let data
  try {
    data = await request.json()
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }

  // Honeypot: bots fill the hidden field, people never see it. Pretend it worked.
  if (clean(data.botField)) return json({ ok: true })

  const b = {
    project: clean(data.project),
    language: clean(data.language, 5),
    name: clean(data.name),
    company: clean(data.company),
    email: clean(data.email),
    whatsapp: clean(data.whatsapp, 40),
    answers: clean(data.answers, MAX_ANSWERS),
  }
  if (!b.name || !(b.email || b.whatsapp) || !b.answers) return json({ ok: false, error: 'missing_fields' }, 422)
  if (b.email && !EMAIL_RE.test(b.email)) return json({ ok: false, error: 'bad_email' }, 422)
  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'not_configured' }, 500)

  const who = [b.name, b.company].filter(Boolean).join(' · ')
  const text = [
    `Project: ${b.project || 'studio'}`,
    `Language: ${b.language || '?'}`,
    `Name: ${b.name}`,
    b.company && `Company: ${b.company}`,
    b.email && `Email: ${b.email}`,
    b.whatsapp && `WhatsApp: ${b.whatsapp}`,
  ].filter(Boolean).join('\n') + '\n\n' + b.answers

  const html = `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;font-size:15px;line-height:1.55;color:#111;max-width:640px">
<p style="font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#069cad;margin:0 0 4px">tonight.design · brief</p>
<h2 style="font-weight:600;margin:0 0 16px">${escapeHtml(b.project || 'studio')}: ${escapeHtml(who)}</h2>
<p style="margin:0 0 20px;color:#444">${[b.email && escapeHtml(b.email), b.whatsapp && 'WhatsApp ' + escapeHtml(b.whatsapp), 'idioma ' + escapeHtml(b.language || '?')].filter(Boolean).join(' · ')}</p>
<pre style="white-space:pre-wrap;font-family:inherit;margin:0;border-top:1px solid #ddd;padding-top:16px">${escapeHtml(b.answers)}</pre>
</div>`

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.BRIEF_FROM || 'tonight.design <briefs@tonight.design>',
      to: [env.BRIEF_TO || 'julian@tonight.design'],
      reply_to: b.email || undefined,
      subject: `Brief: ${b.project || 'studio'} · ${who}`,
      text,
      html,
    }),
  })
  if (!res.ok) return json({ ok: false, error: 'send_failed' }, 502)
  return json({ ok: true })
}

