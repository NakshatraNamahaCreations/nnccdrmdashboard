import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { Btn, IconBtn, Menu, Logo } from './ui'
import { NAV, SETTINGS_NAV, DOC_LABEL, SALES_TYPES, PURCHASE_TYPES, pageFromType } from '../lib/constants'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { useAuth } from '../store/AuthContext'
import { totalsOf } from '../lib/calc'
import { money, fmtDate } from '../lib/format'

// Opens the right "create" screen for a document type.
export function useCreateDoc() {
  const { go } = useRouter()
  return (type) => (type === 'payment_in' || type === 'payment_out' ? go(`${pageFromType(type)}-new`) : go('voucher-edit', { type }))
}

const ALIASES = { 'party-detail': 'parties', 'item-detail': 'items', 'expense-new': 'expenses', 'reports-view': 'reports' }
const initials = (s = '') => s.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'NS'

export const Brand = () => (
  <div className="brand">
    <Logo />
    <span className="brand-name">NNC <b>SalesCRM</b></span>
  </div>
)

function Sidebar({ open, onNavigate, collapsed, onToggle, onExpand }) {
  const { route, go } = useRouter()
  const { state } = useData()
  const { logout } = useAuth()

  const isActive = (page) =>
    route.page === page ||
    route.params?.from === page ||
    (route.page.startsWith(`${page}-`) && page !== 'settings') ||
    (route.page === 'voucher-edit' && pageFromType(route.params?.type || '') === page) ||
    ALIASES[route.page] === page

  const activeGroup = NAV.find((n) => n.children?.some((c) => isActive(c.page)))?.label
  const [openGroups, setOpenGroups] = useState(activeGroup ? [activeGroup] : [])
  useEffect(() => {
    if (activeGroup) setOpenGroups((g) => (g.includes(activeGroup) ? g : [...g, activeGroup]))
  }, [activeGroup])
  const toggle = (label) => setOpenGroups((g) => (g.includes(label) ? g.filter((x) => x !== label) : [...g, label]))
  const nav = (page) => { go(page); onNavigate?.() }
  const b = state.business

  const bizCard = (
    <div className="biz">
      <span className="biz-avatar">{initials(b.name)}</span>
      <div className="biz-text">
        <strong title={b.name}>{b.name}</strong>
        <span>{b.gstin ? `GSTIN ${b.gstin}` : b.city || 'Business profile'}</span>
      </div>
      <button type="button" className="icon-btn sm" aria-label="Business settings" onClick={() => nav('settings-business')}><Icon name="settings" size={16} /></button>
    </div>
  )

  if (route.page.startsWith('settings')) {
    return (
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button type="button" className="side-toggle" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={15} />
        </button>
        <Brand />
        {bizCard}
        <Btn variant="outline" icon="arrowLeft" className="side-back" onClick={() => nav('dashboard')}>Back to Dashboard</Btn>
        <nav className="side-nav">
          <div className="side-section">Settings</div>
          {SETTINGS_NAV.map((s) => (
            <button key={s.page} type="button" title={s.label} className={`side-link ${isActive(s.page) ? 'active' : ''}`} onClick={() => nav(s.page)}>
              <Icon name={s.icon} /><span className="lbl">{s.label}</span>
            </button>
          ))}
          <button type="button" className="side-link" title="Logout" onClick={logout}><Icon name="logout" /><span className="lbl">Logout</span></button>
        </nav>
      </aside>
    )
  }

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button type="button" className="side-toggle" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={15} />
        </button>
      <Brand />
      {bizCard}
      <nav className="side-nav">
        {NAV.map((n, i) => {
          if (n.section) return <div key={i} className="side-section">{n.section}</div>
          if (!n.children) {
            return (
              <button key={n.label} type="button" title={n.label} className={`side-link ${isActive(n.page) ? 'active' : ''}`} onClick={() => nav(n.page)}>
                <Icon name={n.icon} /><span className="lbl">{n.label}</span>
              </button>
            )
          }
          const isOpen = openGroups.includes(n.label)
          return (
            <div key={n.label} className={`side-group ${isOpen ? 'open' : ''}`}>
              <button type="button" className={`side-link ${activeGroup === n.label ? 'parent' : ''}`} title={n.label} onClick={() => (collapsed ? (onExpand(), setOpenGroups((g) => (g.includes(n.label) ? g : [...g, n.label]))) : toggle(n.label))} aria-expanded={isOpen}>
                <Icon name={n.icon} /><span className="lbl">{n.label}</span>
                <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={15} className="side-caret" />
              </button>
              {isOpen && (
                <div className="side-children">
                  {n.children.map((c) => (
                    <button key={c.page} type="button" className={`side-sublink ${isActive(c.page) ? 'active' : ''}`} onClick={() => nav(c.page)}>
                      {c.label}{c.tag && <span className="tag-new">{c.tag}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>
      <button type="button" className={`side-link side-settings ${route.page.startsWith('settings') ? 'active' : ''}`} title="Settings" onClick={() => nav('settings-business')}>
        <Icon name="settings" /><span className="lbl">Settings</span>
      </button>
    </aside>
  )
}

// Search parties, items and documents from anywhere (Ctrl+K).
function GlobalSearch() {
  const { state } = useData()
  const { go } = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const ref = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inputRef.current?.focus() } }
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const parties = state.parties.filter((p) => p.name.toLowerCase().includes(s) || (p.phone || '').includes(s) || (p.gstin || '').toLowerCase().includes(s)).slice(0, 5)
      .map((p) => ({ group: 'Parties', key: p.id, label: p.name, meta: p.type, go: () => go('party-detail', { id: p.id }) }))
    const items = state.items.filter((i) => i.name.toLowerCase().includes(s) || (i.code || '').toLowerCase().includes(s)).slice(0, 5)
      .map((i) => ({ group: 'Items', key: i.id, label: i.name, meta: money(i.salesPrice), go: () => go('item-detail', { id: i.id }) }))
    const docs = state.vouchers.filter((v) => String(v.number).toLowerCase().includes(s) || (state.parties.find((p) => p.id === v.partyId)?.name || '').toLowerCase().includes(s)).slice(0, 6)
      .map((v) => ({ group: 'Documents', key: v.id, label: `${DOC_LABEL[v.type]} ${v.number}`, meta: `${fmtDate(v.date)} · ${money(totalsOf(state, v).total)}`, go: () => go('voucher-view', { id: v.id }) }))
    return [...parties, ...items, ...docs]
  }, [q, state, go])

  const pick = (r) => { r.go(); setQ(''); setOpen(false); inputRef.current?.blur() }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
    if (e.key === 'Enter' && results[hi]) pick(results[hi])
    if (e.key === 'Escape') { setOpen(false); e.currentTarget.blur() }
  }

  let lastGroup = ''
  return (
    <div className="gsearch" ref={ref}>
      <Icon name="search" size={16} />
      <input ref={inputRef} className="input" value={q} placeholder="Search parties, items, invoices…" onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setHi(0); setOpen(true) }} onKeyDown={onKey} aria-label="Search" />
      <kbd className="hide-sm">Ctrl K</kbd>
      {open && q.trim() && (
        <div className="gs-results">
          {results.length === 0 && <p className="muted small pad">Nothing matches “{q}”.</p>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup
            lastGroup = r.group
            return (
              <div key={r.group + r.key}>
                {head && <div className="gs-group">{r.group}</div>}
                <button type="button" className={`gs-row ${i === hi ? 'hi' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => pick(r)}>
                  <span>{r.label}</span><span className="cap">{r.meta}</span>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Topbar({ onMenu }) {
  const [theme, setTheme] = useTheme()
  const { go } = useRouter()
  const { sync, offline, retrySync } = useData()
  const { user, logout } = useAuth()
  const create = useCreateDoc()
  return (
    <header className="topbar">
      <IconBtn icon="menu" label="Open menu" onClick={onMenu} className="burger" />
      <GlobalSearch />
      <span className="spacer" />
      {offline && <span className="sync-pill"><Icon name="alert" size={13} /> Offline demo — changes not saved</span>}
      {!offline && sync.state === 'error' && (
        <button type="button" className="sync-pill" title={sync.error} onClick={retrySync}><Icon name="alert" size={13} /> Not saved — retry</button>
      )}
      <Menu trigger={<Btn icon="plus">Create</Btn>} items={[
        ...SALES_TYPES.map((t) => ({ label: DOC_LABEL[t], icon: t.startsWith('payment') ? 'wallet' : 'file', onClick: () => create(t) })),
        '-',
        ...PURCHASE_TYPES.map((t) => ({ label: DOC_LABEL[t], icon: t.startsWith('payment') ? 'wallet' : 'bag', onClick: () => create(t) })),
        '-',
        { label: 'Expense', icon: 'receipt', onClick: () => go('expense-new') },
        { label: 'POS Bill', icon: 'monitor', onClick: () => go('pos') },
      ]} />
      <IconBtn icon={theme === 'dark' ? 'sun' : 'moon'} className="theme-btn" label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      <span className="hide-sm"><IconBtn icon="help" label="Help & shortcuts" onClick={() => go('settings-help')} /></span>
      <Menu trigger={<button type="button" className="avatar" aria-label="Account menu">{initials(user?.name || user?.email)}</button>} items={[
        { label: user?.email || 'Account', icon: 'users', onClick: () => go('settings-account') },
        { label: 'Business settings', icon: 'bank', onClick: () => go('settings-business') },
        { label: 'Invoice settings', icon: 'file', onClick: () => go('settings-invoice') },
        '-',
        { label: 'Logout', icon: 'logout', danger: true, onClick: logout },
      ]} />
    </header>
  )
}

const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch {} },
}

// Light / dark theme, remembered per browser. Defaults to the computer's setting.
export function useTheme() {
  const sys = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  const [theme, setThemeState] = useState(() => store.get('nnc_theme', '') || sys())
  const setTheme = (t) => {
    setThemeState(t)
    store.set('nnc_theme', t)
    document.documentElement.dataset.theme = t
  }
  return [theme, setTheme]
}

const isDesktop = () => window.matchMedia?.('(min-width: 961px)').matches ?? true

export default function Shell({ children, bare }) {
  const [open, setOpen] = useState(false)
  const [collapsedPref, setCollapsedPref] = useState(() => store.get('nnc_sidebar', '') === 'collapsed')
  const [desktop, setDesktop] = useState(isDesktop)
  useEffect(() => {
    const on = () => setDesktop(isDesktop())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const setCollapsed = (c) => { setCollapsedPref(c); store.set('nnc_sidebar', c ? 'collapsed' : 'open') }
  const collapsed = collapsedPref && desktop
  if (bare) return children
  return (
    <div className={`shell ${collapsed ? 'collapsed' : ''}`}>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <Sidebar open={open} onNavigate={() => setOpen(false)} collapsed={collapsed} onToggle={() => setCollapsed(!collapsedPref)} onExpand={() => setCollapsed(false)} />
      <main className="main">
        <Topbar onMenu={() => setOpen((o) => !o)} />
        {children}
      </main>
    </div>
  )
}
