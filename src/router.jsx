// Tiny hash router: #page?param=value. Keeps a back stack for in-app "Back" buttons.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const RouterContext = createContext(null)

function parse() {
  const raw = (location.hash || '').replace(/^#/, '')
  const [page, query] = raw.split('?')
  const params = {}
  for (const [k, v] of new URLSearchParams(query || '')) params[k] = v === 'true' ? true : v
  return { page: page || 'dashboard', params }
}
function toHash(page, params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString()
  return `#${page}${q ? `?${q}` : ''}`
}

export function RouterProvider({ children }) {
  const [route, setRoute] = useState(parse)
  const [stack, setStack] = useState([])

  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = useCallback((page, params = {}) => {
    setStack((s) => [...s.slice(-30), route])
    setRoute({ page, params })
    try { history.replaceState(null, '', toHash(page, params)) } catch {}
    document.querySelector('.main')?.scrollTo?.(0, 0)
  }, [route])

  const back = useCallback((fallback = 'dashboard') => {
    setStack((s) => {
      const prev = s[s.length - 1] || { page: fallback, params: {} }
      setRoute(prev)
      try { history.replaceState(null, '', toHash(prev.page, prev.params)) } catch {}
      return s.slice(0, -1)
    })
  }, [])

  return <RouterContext.Provider value={{ route, go, back }}>{children}</RouterContext.Provider>
}

export const useRouter = () => useContext(RouterContext)
