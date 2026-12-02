import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './store/AuthContext.jsx'
import { RouterProvider } from './router.jsx'
import { ToastProvider } from './components/ui.jsx'
import './styles/theme.css'

// Apply the saved light/dark choice before first paint.
try { const t = localStorage.getItem('nnc_theme'); if (t) document.documentElement.dataset.theme = t } catch {}

// On phones, `.stack` tables become cards; each cell shows its column name from
// the table header via a data-l attribute (used by the CSS ::before label).
new MutationObserver(() => {
  for (const td of document.querySelectorAll('.stack td:not([data-l])')) {
    let col = 0
    let el = td
    while ((el = el.previousElementSibling)) col += el.colSpan
    td.dataset.l = td.closest('table')?.tHead?.rows[0]?.cells[col]?.textContent || ''
  }
}).observe(document.body, { childList: true, subtree: true })

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </RouterProvider>
    </AuthProvider>
  </React.StrictMode>,
)
