import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from './lang.jsx'
import Whiteout from './pages/Whiteout.jsx'
import WhiteoutOrb from './components/WhiteoutOrb.jsx'
import whiteoutCss from './whiteout.css?inline'
import sharedCss from './whiteout-shared.css?inline'

/*
  Mounts the Whiteout Sessions page inside any element with class "wo-host" on the cube page.
  The page renders in a shadow root, so its styles and the cube's styles do not touch each other.
*/
function mountWhiteout(host) {
  if (!host || host.dataset.woMounted) return
  host.dataset.woMounted = '1'
  // @font-face does not work inside a shadow root, so the fonts go on the page once
  if (!document.getElementById('wo-fonts')) {
    const f = document.createElement('style')
    f.id = 'wo-fonts'
    f.textContent = sharedCss.split('\n').filter((l) => l.startsWith('@font-face')).join('\n')
    document.head.append(f)
  }
  const root = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = ':host{display:block;container-type:inline-size;--sans:system-ui,-apple-system,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,monospace}\n'
    + '.skip{position:absolute;left:-999px;top:8px;z-index:100;background:#fff;color:#000;padding:8px 12px;font-family:var(--mono);font-size:13px}.skip:focus{left:16px}\n'
    + '.lang button{background:none;border:0;color:#9a9a9a;font-family:var(--mono);font-size:13px;padding:6px 8px;cursor:pointer;min-height:42px;min-width:36px}\n'
    + '.lang button[aria-pressed="true"]{color:#fff;text-decoration:underline;text-underline-offset:6px}\n'
    + sharedCss + '\n'
    + whiteoutCss
    + '\n.wo-hd{top:calc(56px + env(safe-area-inset-top,0px))}.wo-sec{scroll-margin-top:132px}'   // sits under the cube's top bar, after whiteout.css so it wins
  const mount = document.createElement('div')
  root.append(style, mount)
  createRoot(mount).render(
    <LangProvider>
      <MemoryRouter>
        <Whiteout embedded onAbout={() => {
          // the cube's own project view sits next to the event site in .wo-embed
          host.closest('.wo-embed')?.classList.add('show-how')
          host.closest('.sec')?.scrollTo({ top: 0 })
        }} />
      </MemoryRouter>
    </LangProvider>
  )
}

window.mountWhiteout = mountWhiteout

/* Only the spinning sphere, for the Whiteout screen in Work. Styles for .wo-orb are in the cube page */
window.mountWhiteoutOrb = (el) => createRoot(el).render(<WhiteoutOrb />)
