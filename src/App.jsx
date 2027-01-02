import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LangProvider } from './lang.jsx'

// / and /es/ are the cube page, served by the Worker outside the React app: a link there reloads into it, section included (/#work)
function ToCube() {
  useEffect(() => { window.location.reload() }, [])
  return null
}

// The brief and 404 are split out so the homepage loads only what it needs
const Brief = lazy(() => import('./pages/Brief.jsx'))
const Work = lazy(() => import('./pages/Work.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const Whiteout = lazy(() => import('./pages/Whiteout.jsx'))

export default function App() {
  return (
    <LangProvider>
      <Suspense fallback={<div className="bf" />}>
        <Routes>
          <Route path="/" element={<ToCube />} />
          <Route path="/studio" element={<ToCube />} />
          <Route path="/work/:id" element={<Work />} />
          <Route path="/whiteout" element={<Whiteout />} />
          <Route path="/casachina" element={<Brief project="casachina" />} />
          <Route path="/brief" element={<Brief />} />
          <Route path="/brief/:project" element={<Brief />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </LangProvider>
  )
}
