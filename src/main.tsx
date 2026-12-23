import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Leva panel for the shader dials — development only (tree-shaken from the build).
if (import.meta.env.DEV) {
  void import('./dev/DevPanel').then((m) => m.mountDevPanel())
}
