import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/martian-mono/index.css'
import '@fontsource/caveat-brush'
import './styles/base.css'
import './styles/landing.css'
import './styles/app.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <HashRouter>
    <App />
  </HashRouter>,
)
