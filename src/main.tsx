import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// The workspace stylesheet ships with the lazy-loaded /admin bundle, not here.
import './client.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
