// Shared UI building blocks.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { today, addDays } from '../lib/format'

export function Btn({ variant = 'primary', icon, children, className = '', ...rest }) {
  return (
    <button type="button" className={`btn btn-${variant} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}

export const IconBtn = ({ icon, label, className = '', ...rest }) => (
  <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>
    <Icon name={icon} />
  </button>
)

export function Modal({ title, onClose, children, footer, width = 640 }) {
  useEffect(() => {
    const on = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: width }} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <IconBtn icon="x" label="Close" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ title, text, danger, okLabel = 'Confirm', onOk, onClose }) {
  return (
    <Modal title={title} onClose={onClose} width={420} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn variant={danger ? 'danger' : 'primary'} onClick={() => { onOk(); onClose() }}>{okLabel}</Btn>
    </>}>
      <p className="muted">{text}</p>
    </Modal>
  )
}

export function Field({ label, required, children, hint, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}{required && <b className="req">*</b>}</span>}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export const Toggle = ({ checked, onChange, label }) => (
  <label className="toggle">
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="toggle-track"><span className="toggle-thumb" /></span>
    {label && <span>{label}</span>}
  </label>
)

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={`tabs ${className}`} role="tablist">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} className={`tab ${value === t.key ? 'active' : ''}`} onClick={() => onChange(t.key)}>
          {t.icon && <Icon name={t.icon} size={16} />}
          {t.label}
          {t.badge != null && <span className="tab-badge">{t.badge}</span>}
        </button>
      ))}
    </div>
  )
}

export function Stat({ label, value, tone = 'neutral', icon, active, onClick, sub }) {
  return (
    <button type="button" className={`stat stat-${tone} ${active ? 'active' : ''}`} onClick={onClick} disabled={!onClick}>
      <span className="stat-label">{icon && <Icon name={icon} size={15} />}{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </button>
  )
}

const TONES = { paid: 'ok', partial: 'warn', unpaid: 'bad', cancelled: 'mute', open: 'warn', closed: 'ok', none: 'mute', active: 'ok' }
export const Badge = ({ status, children }) => <span className={`badge badge-${TONES[status] || status || 'mute'}`}>{children}</span>

export function Empty({ icon = 'file', title = 'No transactions matching the current filter', text, action }) {
  return (
    <div className="empty">
      <span className="empty-ic"><Icon name={icon} size={30} stroke={1.4} /></span>
      <p className="empty-title">{title}</p>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  )
}

// Dropdown menu. Rendered with position:fixed so it is never clipped by a scrolling
// table or hidden behind another stacking layer (e.g. the sticky sidebar).
export function Menu({ trigger, items, align = 'right' }) {
  const [pos, setPos] = useState(null)
  const ref = useRef(null)
  const menuRef = useRef(null)
  const open = !!pos

  const place = () => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const below = vh - r.bottom - 12
    const above = r.top - 12
    const up = below < 240 && above > below
    const maxHeight = Math.max(160, Math.min(420, up ? above : below))
    const style = { position: 'fixed', maxHeight, minWidth: Math.max(220, r.width) }
    if (up) style.bottom = vh - r.top + 6
    else style.top = r.bottom + 6
    if (align === 'left') style.left = Math.min(r.left, vw - 240)
    else style.right = Math.max(8, vw - r.right)
    setPos(style)
  }

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (ref.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setPos(null)
    }
    const shut = (e) => { if (!menuRef.current?.contains(e.target)) setPos(null) }
    const esc = (e) => e.key === 'Escape' && setPos(null)
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', shut, true)
    window.addEventListener('resize', shut)
    window.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      window.removeEventListener('scroll', shut, true)
      window.removeEventListener('resize', shut)
      window.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div className="menu-wrap" ref={ref}>
      <span className="menu-trigger" onClick={(e) => { e.stopPropagation(); open ? setPos(null) : place() }}>{trigger}</span>
      {open && (
        <div className="menu menu-floating" role="menu" ref={menuRef} style={pos} onMouseDown={(e) => e.stopPropagation()}>
          {items.filter(Boolean).map((it, i) => it === '-' ? <hr key={i} /> : (
            <button key={it.label} type="button" role="menuitem" disabled={it.disabled} className={`menu-item ${it.danger ? 'danger' : ''}`}
              onClick={(e) => { e.stopPropagation(); setPos(null); it.onClick?.() }}>
              {it.icon && <Icon name={it.icon} size={15} />}
              {it.label}
              {it.tag && <span className="tag-new">{it.tag}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export const RowMenu = ({ items }) => (
  <Menu trigger={<button type="button" className="icon-btn sm" aria-label="Row actions"><Icon name="more" /></button>} items={items} />
)

export const RANGES = [
  { key: 'today', label: 'Today', from: () => today(), to: () => today() },
  { key: 'yesterday', label: 'Yesterday', from: () => addDays(today(), -1), to: () => addDays(today(), -1) },
  { key: 'week', label: 'Last 7 Days', from: () => addDays(today(), -6), to: () => today() },
  { key: 'month', label: 'Last 30 Days', from: () => addDays(today(), -29), to: () => today() },
  { key: 'quarter', label: 'Last 90 Days', from: () => addDays(today(), -89), to: () => today() },
  { key: 'year', label: 'Last 365 Days', from: () => addDays(today(), -364), to: () => today() },
  { key: 'all', label: 'All Time', from: () => null, to: () => null },
]
export const makeRange = (key) => {
  const r = RANGES.find((x) => x.key === key) || RANGES[5]
  return { key: r.key, from: r.from(), to: r.to() }
}

export function DateRange({ value, onChange }) {
  return (
    <div className="select-wrap with-icon">
      <Icon name="calendar" size={15} />
      <select className="input" value={value.key} onChange={(e) => onChange(makeRange(e.target.value))} aria-label="Date range">
        {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
      </select>
    </div>
  )
}

export function Search({ value, onChange, placeholder = 'Search', autoFocus }) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input className="input" value={value} placeholder={placeholder} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export function SortTh({ label, k, sort, setSort, className = '' }) {
  const on = sort.k === k
  return (
    <th className={`sortable ${className}`} onClick={() => setSort({ k, dir: on && sort.dir === 'asc' ? 'desc' : 'asc' })}>
      {label} <span className="sort-ic">{on ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}</span>
    </th>
  )
}

const ToastContext = createContext(() => {})
export function ToastProvider({ children }) {
  const [list, setList] = useState([])
  const push = (msg, tone = 'ok') => {
    const id = Math.random()
    setList((l) => [...l, { id, msg, tone }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 2800)
  }
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`toast toast-${t.tone}`}>{t.msg}</div>)}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)

export function PageHead({ title, children, back, sub }) {
  return (
    <header className="page-head">
      <div className="page-title">
        {back && <IconBtn icon="arrowLeft" label="Back" onClick={back} />}
        <div>
          <h1>{title}</h1>
          {sub && <p className="muted small">{sub}</p>}
        </div>
      </div>
      <div className="page-actions">{children}</div>
    </header>
  )
}

export function Select({ value, onChange, options, placeholder, ...rest }) {
  return (
    <div className="select-wrap">
      <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => typeof o === 'string'
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented">
      {options.map((o) => <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  )
}

export const Logo = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="nnc-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4f46e5" />
        <stop offset="1" stopColor="#7c3aed" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#nnc-g)" />
    <path d="M9 23V9l14 14V9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="9" r="2.2" fill="#fbbf24" />
  </svg>
)

export async function copyText(text, toast, okMsg = 'Copied') {
  try {
    await navigator.clipboard.writeText(text)
    toast(okMsg)
  } catch {
    toast(text, 'info')
  }
}
