import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { isEs } from './meta.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={isEs(window.location.pathname) ? '/es' : '/'}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
