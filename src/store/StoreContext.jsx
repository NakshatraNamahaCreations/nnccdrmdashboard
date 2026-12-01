import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import * as seed from '../data/mockData'
import { api, COLLECTION_NAMES } from '../api/client'
import { applyAccent, applyTheme } from '../theme/palettes'

const emptyCollections = Object.fromEntries(COLLECTION_NAMES.map((n) => [n, []]))
const seedCollections = Object.fromEntries(COLLECTION_NAMES.map((n) => [n, seed[n] || []]))

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState({ ...emptyCollections, settings: seed.defaultSettings })
  const [loaded, setLoaded] = useState(false)
  const [online, setOnline] = useState(true)

  // Load everything from the backend once on startup.
  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { collections, settings } = await api.bootstrap()
        if (!active) return
        setState({
          ...emptyCollections,
          ...collections,
          settings: { ...seed.defaultSettings, ...settings },
        })
        setOnline(true)
      } catch (e) {
        // Backend not reachable — fall back to local sample data so the UI still works.
        console.warn('[NNC] API offline, using local sample data:', e.message)
        if (!active) return
        setState({ ...seedCollections, settings: seed.defaultSettings })
        setOnline(false)
      } finally {
        if (active) setLoaded(true)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  // Apply accent + theme whenever settings change (and on first load).
  useEffect(() => {
    applyAccent(state.settings.accent)
  }, [state.settings.accent])

  useEffect(() => {
    applyTheme(state.settings.theme)
  }, [state.settings.theme])

  useEffect(() => {
    if (state.settings.theme !== 'system' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme('system')
    mq.addEventListener?.('change', handler)
    return () => mq.removeEventListener?.('change', handler)
  }, [state.settings.theme])

  const api_ = useMemo(
    () => ({
      state,
      loaded,
      online,

      add: async (collection, item) => {
        const doc = await api.create(collection, item)
        setState((s) => ({ ...s, [collection]: [doc, ...s[collection]] }))
        return doc
      },

      update: async (collection, id, patch) => {
        const doc = await api.update(collection, id, patch)
        setState((s) => ({
          ...s,
          [collection]: s[collection].map((r) => (r.id === id ? doc : r)),
        }))
        return doc
      },

      remove: async (collection, id) => {
        await api.remove(collection, id)
        setState((s) => ({ ...s, [collection]: s[collection].filter((r) => r.id !== id) }))
      },

      setSettings: (patch) => {
        setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
        api.saveSettings(patch).catch((e) => console.warn('[NNC] saveSettings failed:', e.message))
      },

      reset: async () => {
        await api.reset()
        const { collections, settings } = await api.bootstrap()
        setState({
          ...emptyCollections,
          ...collections,
          settings: { ...seed.defaultSettings, ...settings },
        })
      },
    }),
    [state, loaded, online],
  )

  return <StoreContext.Provider value={api_}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

export function useCollection(name) {
  const { state } = useStore()
  return state[name]
}

export function useSettings() {
  const { state } = useStore()
  return state.settings
}
