// App data store. Loads everything from the backend once, keeps it in a reducer,
// and after every change sends only the records that changed (batched) to /crm/sync.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { api } from '../api/client'
import { reducer, setActor } from './reducer'
import { sampleState, blankState, enrichLines } from './seed'
import { useAuth } from './AuthContext'

// Array collections stored as one MongoDB collection each (crm_<name>).
export const COLLECTIONS = ['parties', 'items', 'vouchers', 'payments', 'expenses', 'accounts', 'bankTxns', 'staff', 'users', 'autoBills', 'campaigns', 'activity', 'deleted']
// Single objects stored together in the settings document.
const SINGLETONS = ['business', 'settings', 'ca', 'onlineStore', 'sms']

function diff(prev, next) {
  const upserts = {}
  const deletes = {}
  for (const c of COLLECTIONS) {
    const a = prev[c] || []
    const b = next[c] || []
    if (a === b) continue
    const before = new Map(a.map((r) => [r.id, r]))
    const after = new Set()
    const up = []
    for (const r of b) {
      after.add(r.id)
      if (before.get(r.id) !== r) up.push(r)
    }
    const del = a.filter((r) => !after.has(r.id)).map((r) => r.id)
    // Oldest first, so brand-new records are inserted in creation order.
    if (up.length) upserts[c] = up.reverse()
    if (del.length) deletes[c] = del
  }
  const crmChanged = SINGLETONS.some((k) => prev[k] !== next[k])
  if (!Object.keys(upserts).length && !Object.keys(deletes).length && !crmChanged) return null
  return { upserts, deletes, ...(crmChanged ? { crm: Object.fromEntries(SINGLETONS.map((k) => [k, next[k] ?? null])) } : {}) }
}

const fullPayload = (s) => ({
  upserts: Object.fromEntries(COLLECTIONS.map((c) => [c, (s[c] || []).slice().reverse()])),
  deletes: {},
  crm: Object.fromEntries(SINGLETONS.map((k) => [k, s[k] ?? null])),
})

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [sync, setSync] = useState({ state: 'saved', error: '' }) // saving | saved | error
  const [state, dispatchRaw] = useReducer(reducer, null)
  const prevRef = useRef(null)
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)

  useEffect(() => setActor(user?.name), [user])

  const push = useCallback((payload) => {
    pending.current += 1
    setSync({ state: 'saving', error: '' })
    queue.current = queue.current
      .then(() => api.sync(payload))
      .then(() => {
        pending.current -= 1
        if (!pending.current) setSync((s) => (s.state === 'error' ? s : { state: 'saved', error: '' }))
      })
      .catch((e) => {
        pending.current -= 1
        console.error('[NNC] sync failed', e)
        setSync({ state: 'error', error: e.message })
      })
    return queue.current
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      const { collections, crm } = await api.bootstrap()
      let s
      if (!crm || !crm.business) {
        // First run against this database: create the sample business.
        s = sampleState()
        await api.sync(fullPayload(s))
      } else {
        s = { ...sampleState(), ...crm }
        for (const c of COLLECTIONS) s[c] = collections[c] || []
        s.sms = s.sms || { quota: 500 }
        s.onlineStore = s.onlineStore || { enabled: false, slug: 'my-business' }
        // Newest first, matching how the reducer prepends.
        for (const c of COLLECTIONS) s[c] = s[c].slice().reverse()
      }
      prevRef.current = s
      dispatchRaw({ type: 'replace', state: s })
      setOffline(false)
      setStatus('ready')
    } catch (e) {
      setError(e.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => { load() }, [load])

  // After each change: diff and push.
  useEffect(() => {
    if (!state || status !== 'ready') return
    const prev = prevRef.current
    prevRef.current = state
    if (!prev || prev === state || offline) return
    const payload = diff(prev, state)
    if (payload) push(payload)
  }, [state, status, offline, push])

  const goOffline = useCallback(() => {
    const s = sampleState()
    prevRef.current = s
    dispatchRaw({ type: 'replace', state: s })
    setOffline(true)
    setStatus('ready')
  }, [])

  // Replace all data (sample or blank) and wait until the database has it.
  const resetTo = useCallback(async (kind) => {
    const next = kind === 'blank' ? blankState() : enrichLines(sampleState())
    const payload = diff(prevRef.current, next)
    prevRef.current = next
    dispatchRaw({ type: 'replace', state: next })
    if (payload && !offline) await push(payload)
  }, [offline, push])

  const retrySync = useCallback(() => {
    if (state) push(fullPayload(state))
  }, [state, push])

  const value = useMemo(
    () => ({ state, dispatch: dispatchRaw, status, error, offline, sync, reload: load, goOffline, resetTo, retrySync }),
    [state, status, error, offline, sync, load, goOffline, resetTo, retrySync],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => useContext(DataContext)
