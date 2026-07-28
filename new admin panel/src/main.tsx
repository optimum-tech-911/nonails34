import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import './styles.css'
import './enhancements.css'

declare global {
  interface Window {
    __LATELIER_QA_ROUTE__?: string
  }
}

const application = <App />
const router = window.__LATELIER_QA_ROUTE__
  ? <MemoryRouter initialEntries={[window.__LATELIER_QA_ROUTE__]}>{application}</MemoryRouter>
  : <BrowserRouter>{application}</BrowserRouter>

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{router}</React.StrictMode>,
)
