import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { T, useLang } from '../lang.jsx'
import { twin } from '../meta.js'

export const CONTACT = {
  email: 'julian@tonight.design',
  whatsapp: '+352 621 585 610',
  waLink: 'https://wa.me/352621585610',
}

export const REVIEW = '/brief/review'

export function LangSwitch() {
  const { lang, setLang } = useLang()
  // Each language has its own address: go to this page's twin. Pages with one address switch in place
  const pick = (l) => {
    const to = twin(window.location.pathname, l)
    if (!to || to === window.location.pathname.replace(/(.)\/$/, '$1')) return setLang(l)
    try { localStorage.setItem('td-lang', l) } catch { /* ignore */ }
    const q = new URLSearchParams(window.location.search)
    q.delete('lang')
    window.location.assign(to + (q.size ? `?${q}` : '') + window.location.hash)
  }
  return (
    <div className="lang" role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => pick('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'es'} onClick={() => pick('es')}>ES</button>
    </div>
  )
}

export function Header({ simple = false }) {
  return (
    <header>
      <div className="wrap hd">
        <Link className="brand" to="/" aria-label="tonight.design, home">
          <img src="/img/cube-chrome.webp" alt="" width="36" height="36" /><span translate="no">tonight.design</span>
        </Link>
        <div className="right">
          <LangSwitch />
          {!simple && (
            <Link className="btn primary sm" to="/brief"><T en="Start a project" es="Iniciar un proyecto" /></Link>
          )}
        </div>
      </div>
    </header>
  )
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" /><path d="M3 6l9 7 9-7" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
    </svg>
  )
}

function useTulumTime() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Cancun' })
    const tick = () => setTime(fmt.format(new Date()))
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [])
  return time
}

/** Site footer. With cta, it carries the "Where are you losing customers?" block. */
export function Footer({ cta = false }) {
  const { lang } = useLang()
  const time = useTulumTime()
  return (
    <footer className={cta ? 'ft ft-cta' : 'ft'}>
      <div className="wrap ft-in">
        {cta && (
          <div className="ft-ask">
            <h2><T en="Where are you losing customers?" es="¿Dónde está perdiendo clientes?" /></h2>
            <div className="ft-ctas">
              <Link className="btn primary lg" to={REVIEW}><T en="Get my free review" es="Quiero mi revisión" /><span className="ar" aria-hidden="true">→</span></Link>
              <a className="btn ghost lg" href={lang === 'es' ? '/es/#work' : '/#work'}><T en="See the work" es="Ver el trabajo" /></a>
            </div>
            <p className="ft-note"><T en="I go through your ads, website and social as a new customer would, and show you where they hesitate or leave. In 24 hours, free." es="Reviso sus anuncios, su sitio web y sus redes como lo haría un cliente nuevo, y le señalo dónde duda o se va. En 24 horas, sin costo." /></p>
          </div>
        )}
        <div className="ft-side">
          <div className="ft-btns">
            <a className="btn ghost" href={`mailto:${CONTACT.email}`}><MailIcon />Email</a>
            <a className="btn ghost" href={CONTACT.waLink} target="_blank" rel="noopener">
              <ChatIcon />WhatsApp
            </a>
          </div>
          <div className="ft-meta">
            <span>{CONTACT.email}</span>
            <span><T en="Tulum, Mexico" es="Tulum, México" /> · <time>{time}</time> GMT-5</span>
            <span translate="no">tonight.design</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
