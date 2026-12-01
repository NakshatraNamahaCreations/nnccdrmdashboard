import { useMemo, useState } from 'react'
import { Menu, Search, Bell, Plus, ChevronDown, Sun, Moon, Settings, RotateCcw, LogOut, AlertTriangle, Clock, FileText, Users, Package } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { useAuth } from '../store/AuthContext'
import { prefersDark } from '../theme/palettes'
import { formatINR } from '../data/mockData'

export default function Topbar({ onMenu }) {
  const navigate = useNavigate()
  const { state, setSettings, reset } = useStore()
  const { theme, company } = state.settings
  const { user, logout } = useAuth()

  const [menu, setMenu] = useState(null) // 'notif' | 'profile' | null
  const [query, setQuery] = useState('')

  const isDark = theme === 'dark' || (theme === 'system' && prefersDark())
  const toggleTheme = () => setSettings({ theme: isDark ? 'light' : 'dark' })

  const notifs = useMemo(() => {
    const today = new Date()
    const overdue = state.invoices
      .filter((i) => i.amount - i.paid > 0 && (i.status === 'Overdue' || new Date(i.dueDate) < today))
      .map((i) => ({ icon: Clock, tone: 'text-rose-500', title: `Invoice ${i.id} is overdue`, desc: `${i.party} · ${formatINR(i.amount - i.paid)} due`, to: '/invoices' }))
    const low = state.items
      .filter((i) => i.stock <= 10)
      .map((i) => ({ icon: AlertTriangle, tone: 'text-amber-500', title: `Low stock: ${i.name}`, desc: `${i.stock} ${i.unit} left — reorder soon`, to: '/items' }))
    return [...overdue, ...low]
  }, [state.invoices, state.items])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out = []
    state.invoices.forEach((i) => { if (`${i.id} ${i.party}`.toLowerCase().includes(q)) out.push({ type: 'Invoice', icon: FileText, label: `${i.id} · ${i.party}`, to: '/invoices' }) })
    state.parties.forEach((p) => { if (`${p.name} ${p.phone}`.toLowerCase().includes(q)) out.push({ type: 'Party', icon: Users, label: p.name, to: '/parties' }) })
    state.items.forEach((it) => { if (`${it.name} ${it.hsn}`.toLowerCase().includes(q)) out.push({ type: 'Item', icon: Package, label: it.name, to: '/items' }) })
    return out.slice(0, 8)
  }, [query, state.invoices, state.parties, state.items])

  const go = (to) => { setQuery(''); setMenu(null); navigate(to) }
  const iconBtn = 'grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700'

  return (
    <header className="surface-80 sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 px-4 backdrop-blur-md lg:px-6">
      <button onClick={onMenu} className={`${iconBtn} lg:hidden`}>
        <Menu size={20} />
      </button>

      {/* Search (pill) */}
      <div className="relative hidden flex-1 md:block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="h-10 w-full max-w-md rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:max-w-lg focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
          placeholder="Search invoices, parties, items…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(results[0].to) }}
        />
        {query && (
          <div className="absolute left-0 top-12 z-40 max-h-96 w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-pop">
            {results.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-400">No matches for “{query}”.</p>
            ) : (
              results.map((r, i) => (
                <button key={i} onClick={() => go(r.to)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
                  <r.icon size={16} className="text-slate-400" />
                  <span className="flex-1 text-sm text-slate-700">{r.label}</span>
                  <span className="text-[11px] font-semibold uppercase text-slate-400">{r.type}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 items-center justify-end gap-2">
        <button onClick={() => navigate('/invoices')} className="btn-primary h-10 rounded-full px-5">
          <Plus size={16} /> Create Invoice
        </button>

        <div className="mx-1 hidden h-7 w-px bg-slate-200 sm:block" />

        <button onClick={toggleTheme} title={isDark ? 'Switch to light' : 'Switch to dark'} className={iconBtn}>
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button onClick={() => setMenu(menu === 'notif' ? null : 'notif')} className={`relative ${iconBtn}`}>
            <Bell size={18} />
            {notifs.length > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-800">
                {notifs.length}
              </span>
            )}
          </button>
          {menu === 'notif' && (
            <div className="absolute right-0 top-12 z-40 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-bold text-slate-800">Notifications</p>
                <span className="text-xs text-slate-400">{notifs.length} new</span>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifs.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-400">You're all caught up 🎉</p>
                ) : (
                  notifs.map((n, i) => (
                    <button key={i} onClick={() => go(n.to)} className="flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50">
                      <n.icon size={18} className={`mt-0.5 ${n.tone}`} />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                        <p className="text-xs text-slate-500">{n.desc}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mx-1 hidden h-7 w-px bg-slate-200 sm:block" />

        {/* Profile */}
        <div className="relative">
          <button onClick={() => setMenu(menu === 'profile' ? null : 'profile')} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-slate-100">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-sm font-bold text-white">{company.name?.[0] || 'N'}</span>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-sm font-semibold text-slate-800">{company.name}</p>
              <p className="text-[11px] text-slate-400">Administrator</p>
            </div>
            <ChevronDown size={15} className="text-slate-400" />
          </button>
          {menu === 'profile' && (
            <div className="absolute right-0 top-12 z-40 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-bold text-slate-800">{company.name}</p>
                <p className="text-xs text-slate-400">Signed in as {user?.email}</p>
              </div>
              <button onClick={() => go('/settings')} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50">
                <Settings size={16} className="text-slate-400" /> Business Settings
              </button>
              <button onClick={() => { if (confirm('Reset all data to the sample set?')) { reset(); setMenu(null) } }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50">
                <RotateCcw size={16} className="text-slate-400" /> Reset sample data
              </button>
              <button onClick={() => { setMenu(null); logout() }} className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {menu && <div className="fixed inset-0 z-20" onClick={() => setMenu(null)} />}
    </header>
  )
}
