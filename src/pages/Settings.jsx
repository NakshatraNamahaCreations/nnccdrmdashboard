import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, Badge, PageHead, Select, Confirm, Modal, Field, Tabs, Toggle, RowMenu, useToast, copyText } from '../components/ui'
import InvoiceDoc, { Signature } from '../components/InvoiceDoc'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { useAuth } from '../store/AuthContext'
import { api, API_BASE } from '../api/client'
import { STATES, GSTIN_RE, stateFromGstin, INVOICE_THEMES, THEME_COLORS, THEME_STORE, DOC_LABEL } from '../lib/constants'
import { calcTotals } from '../lib/calc'
import { today, addDays } from '../lib/format'
import { CaShare } from './Reports'

export function AccountSettings() {
  const { user } = useAuth()
  const toast = useToast()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const change = async () => {
    if (pw.next.length < 6) { toast('New password must be at least 6 characters', 'bad'); return }
    if (pw.next !== pw.confirm) { toast('Passwords do not match', 'bad'); return }
    setBusy(true)
    try {
      await api.changePassword(pw.current, pw.next)
      toast('Password changed')
      setPw({ current: '', next: '', confirm: '' })
    } catch (e) {
      toast(e.message, 'bad')
    } finally { setBusy(false) }
  }
  return (
    <div className="page narrow">
      <PageHead title="Account Settings" />
      <div className="card grid-2">
        <Field label="Name"><input className="input" value={user?.name || ''} disabled /></Field>
        <Field label="Login Email"><input className="input" value={user?.email || ''} disabled /></Field>
        <Field label="Role"><input className="input cap" value={user?.role || ''} disabled /></Field>
        <Field label="Server"><input className="input" value={API_BASE} disabled /></Field>
      </div>
      <div className="card">
        <h3>Change password</h3>
        <div className="grid-2">
          <Field label="Current password"><input className="input" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /></Field>
          <span />
          <Field label="New password"><input className="input" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="Confirm new password"><input className="input" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" /></Field>
        </div>
        <div><Btn disabled={busy || !pw.current || !pw.next} onClick={change}>{busy ? 'Saving…' : 'Change Password'}</Btn></div>
      </div>
    </div>
  )
}

export function BusinessSettings() {
  const { state, dispatch, resetTo } = useData()
  const toast = useToast()
  const [f, setF] = useState(state.business)
  const [extra, setExtra] = useState({ k: '', v: '' })
  const [confirm, setConfirm] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const dirty = JSON.stringify(f) !== JSON.stringify(state.business)
  const save = () => {
    if (!f.name.trim()) { toast('Business name is required', 'bad'); return }
    if (f.gstRegistered && !GSTIN_RE.test(f.gstin)) { toast('Enter a valid 15-character GSTIN', 'bad'); return }
    dispatch({ type: 'business/update', patch: f })
    toast('Business settings saved')
  }
  const setBank = (k) => (e) => setF({ ...f, bank: { ...f.bank, [k]: e.target.value } })
  return (
    <div className="page">
      <PageHead title="Business Settings" sub="Edit your company settings and information">
        <Btn variant="ghost" disabled={!dirty} onClick={() => setF(state.business)}>Cancel</Btn>
        <Btn disabled={!dirty} onClick={save}>Save Changes</Btn>
      </PageHead>
      <div className="grid-2 gap-lg">
        <section className="card">
          <div className="logo-row">
            <div className="logo-drop"><Icon name="file" /><span className="small">{f.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span></div>
            <Field label="Business Name" required className="grow"><input className="input" value={f.name} onChange={set('name')} /></Field>
          </div>
          <div className="grid-2">
            <Field label="Company Phone Number"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Company E-Mail"><input className="input" value={f.email} onChange={set('email')} /></Field>
            <Field label="Billing Address" className="span-2"><textarea className="input" rows={2} value={f.address} onChange={set('address')} /></Field>
            <Field label="State"><Select value={f.state} onChange={set('state')} options={STATES} /></Field>
            <Field label="Pincode"><input className="input" value={f.pincode} onChange={set('pincode')} /></Field>
            <Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field>
            <Field label="Are you GST registered?">
              <div className="segmented">
                <button type="button" className={f.gstRegistered ? 'on' : ''} onClick={() => setF({ ...f, gstRegistered: true })}>Yes</button>
                <button type="button" className={f.gstRegistered ? '' : 'on'} onClick={() => setF({ ...f, gstRegistered: false })}>No</button>
              </div>
            </Field>
            {f.gstRegistered && <Field label="GSTIN" required><input className="input" value={f.gstin} maxLength={15} onChange={(e) => { const g = e.target.value.toUpperCase(); setF({ ...f, gstin: g, state: stateFromGstin(g) || f.state }) }} /></Field>}
            <Field label="PAN Number"><input className="input" value={f.pan} onChange={set('pan')} /></Field>
            <Field label="UPI ID (prints a QR on invoices)"><input className="input" value={f.upi} onChange={set('upi')} /></Field>
          </div>
          <div className="toggles">
            <Toggle checked={f.eInvoicing} onChange={set('eInvoicing')} label="Enable e-Invoicing" />
            <Toggle checked={f.tds} onChange={set('tds')} label="Enable TDS" />
            <Toggle checked={f.tcs} onChange={set('tcs')} label="Enable TCS" />
          </div>
          <h3 className="mt">Bank details on invoices</h3>
          <div className="grid-2">
            <Field label="Account Holder"><input className="input" value={f.bank.holder} onChange={setBank('holder')} /></Field>
            <Field label="Account Number"><input className="input" value={f.bank.accountNo} onChange={setBank('accountNo')} /></Field>
            <Field label="IFSC"><input className="input" value={f.bank.ifsc} onChange={(e) => setF({ ...f, bank: { ...f.bank, ifsc: e.target.value.toUpperCase() } })} /></Field>
            <Field label="Bank & Branch"><input className="input" value={f.bank.bankName} onChange={setBank('bankName')} /></Field>
          </div>
        </section>
        <section className="card">
          <div className="grid-2">
            <Field label="Business Type (select multiple)" className="span-2">
              <div className="chips">{['Retailer', 'Wholesaler', 'Distributor', 'Manufacturer', 'Services'].map((t) => (
                <button key={t} type="button" className={`chip ${f.businessTypes.includes(t) ? 'on' : ''}`} onClick={() => setF({ ...f, businessTypes: f.businessTypes.includes(t) ? f.businessTypes.filter((x) => x !== t) : [...f.businessTypes, t] })}>{t}</button>
              ))}</div>
            </Field>
            <Field label="Industry Type"><Select value={f.industry} onChange={set('industry')} options={['Electronics', 'Hardware', 'FMCG', 'Pharmacy', 'Textile', 'Restaurant', 'Information Technology', 'Construction', 'Automobile', 'Other']} /></Field>
            <Field label="Business Registration Type"><Select value={f.regType} onChange={set('regType')} options={['Proprietorship', 'Partnership', 'LLP', 'Private Limited Company', 'Public Limited Company', 'One Person Company', 'Not Registered']} /></Field>
          </div>
          <p className="note">Details below print on your invoices.</p>
          <Field label="Signature">
            <div className="sign-preview">
              {f.signature
                ? <><Signature width={140} height={48} /><button type="button" className="link danger" onClick={() => setF({ ...f, signature: false })}>Remove</button></>
                : <button type="button" className="link" onClick={() => setF({ ...f, signature: true })}>+ Add signature</button>}
            </div>
          </Field>
          <div className="boxed">
            <strong>Add Business Details</strong>
            <p className="muted small">MSME number, website, FSSAI, drug licence…</p>
            <div className="input-group mt">
              <input className="input" value={extra.k} onChange={(e) => setExtra({ ...extra, k: e.target.value })} placeholder="Website" />
              <span className="addon">=</span>
              <input className="input" value={extra.v} onChange={(e) => setExtra({ ...extra, v: e.target.value })} placeholder="www.website.com" />
              <button type="button" className="addon-btn" disabled={!extra.k || !extra.v} onClick={() => { setF({ ...f, extra: [...f.extra, extra] }); setExtra({ k: '', v: '' }) }}>Add</button>
            </div>
            <ul className="plain-list">{f.extra.map((x, i) => (
              <li key={i}><span>{x.k}</span><span>{x.v} <button type="button" className="link danger" onClick={() => setF({ ...f, extra: f.extra.filter((_, j) => j !== i) })}>✕</button></span></li>
            ))}</ul>
          </div>
          <div className="boxed row-between">
            <div><strong>Reload sample data</strong><p className="muted small">Replace everything with demo customers, items and invoices</p></div>
            <Btn variant="outline" onClick={() => setConfirm('sample')}>Load sample</Btn>
          </div>
          <div className="boxed row-between danger-zone">
            <div><strong>Start fresh</strong><p className="muted small">Delete all parties, items and transactions from the database</p></div>
            <Btn variant="danger" onClick={() => setConfirm('blank')}>Clear all data</Btn>
          </div>
        </section>
      </div>
      {confirm && (
        <Confirm danger title={confirm === 'blank' ? 'Clear all data?' : 'Replace with sample data?'} okLabel={confirm === 'blank' ? 'Yes, clear everything' : 'Load sample data'}
          text="All current parties, items, invoices, payments and expenses will be permanently replaced in the database. This cannot be undone."
          onClose={() => setConfirm(null)}
          onOk={async () => {
            await resetTo(confirm)
            toast(confirm === 'blank' ? 'All data cleared' : 'Sample data loaded')
            setTimeout(() => location.reload(), 600)
          }} />
      )}
    </div>
  )
}

const previewVoucher = (state) => ({
  type: 'sales_invoice', number: `${state.settings.prefix.sales_invoice || ''}${state.settings.numbering.sales_invoice}`, date: today(), dueDate: addDays(today(), 30),
  partyId: state.parties.find((p) => p.type === 'customer')?.id,
  lines: [
    { itemId: 'x1', name: 'Ceiling Fan 1200mm', hsn: '8414', unit: 'PCS', gstRate: 18, qty: 2, price: 2450, discount: 5, discountType: 'pct', description: 'BEE 5-star, 3 blades' },
    { itemId: 'x2', name: 'Electrical Installation (per point)', hsn: '995461', unit: 'NOS', gstRate: 18, qty: 4, price: 250, discount: 0, discountType: 'pct' },
  ],
  charges: [{ label: 'Delivery Charges', amount: 150, gstRate: 18 }], discount: { type: 'pct', value: 0 }, autoRound: true, _paid: 2000,
})

export function InvoiceSettings() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [f, setF] = useState(state.settings)
  const [tab, setTab] = useState('invoice')
  const v = useMemo(() => previewVoucher(state), [state])
  const t = useMemo(() => calcTotals(v, false), [v])
  const dirty = JSON.stringify(f) !== JSON.stringify(state.settings)
  const set = (k) => (x) => setF({ ...f, [k]: x })
  return (
    <div className="page">
      <PageHead title="Invoice Settings"><Btn disabled={!dirty} onClick={() => { dispatch({ type: 'settings/update', patch: f }); toast('Invoice settings saved') }}>Save Changes</Btn></PageHead>
      <div className="inv-settings">
        <div className="preview-wrap"><InvoiceDoc state={{ ...state, settings: f }} voucher={v} totals={t} theme={f.theme} color={f.themeColor} /></div>
        <aside className="card settings-panel">
          <h3>Themes</h3>
          <div className="theme-grid">{INVOICE_THEMES.map((th) => (
            <button key={th.key} type="button" className={`theme-card ${f.theme === th.key ? 'on' : ''}`} onClick={() => setF({ ...f, theme: th.key })}>
              <span className={`theme-thumb tt-${th.key}`} style={{ '--inv': f.themeColor }}><i /><i /><i /></span>
              <strong>{th.label}</strong><span className="muted tiny">{th.note}</span>
            </button>
          ))}</div>
          <h3>Theme colour</h3>
          <div className="swatches">
            {THEME_COLORS.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} className={`swatch ${f.themeColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setF({ ...f, themeColor: c })} />)}
            <input type="color" value={f.themeColor} onChange={(e) => setF({ ...f, themeColor: e.target.value })} aria-label="Custom colour" />
          </div>
          <h3>Seasonal themes</h3>
          <div className="theme-strip">{THEME_STORE.map((x) => <button key={x} type="button" className="theme-chip" onClick={() => toast(`${x} theme coming soon`, 'info')}>{x}</button>)}</div>
          <h3>Theme settings</h3>
          <div className="toggles col">
            <Toggle checked={f.showPartyBalance} onChange={set('showPartyBalance')} label="Show party balance in invoice" />
            <Toggle checked={f.showDescription} onChange={set('showDescription')} label="Show item description in invoice" />
            <Toggle checked={f.showPhone} onChange={set('showPhone')} label="Show phone number on invoice" />
            <Toggle checked={f.priceHistory} onChange={set('priceHistory')} label="Price history (last price for repeat customers)" />
          </div>
          <Tabs value={tab} onChange={setTab} tabs={[{ key: 'invoice', label: 'Numbering' }, { key: 'misc', label: 'Terms' }]} />
          {tab === 'invoice' && (
            <div className="grid-2">
              {['sales_invoice', 'quotation', 'proforma', 'delivery_challan', 'purchase_order'].map((k) => (
                <Field key={k} label={`${DOC_LABEL[k]} prefix`}><input className="input" value={f.prefix[k] || ''} onChange={(e) => setF({ ...f, prefix: { ...f.prefix, [k]: e.target.value } })} /></Field>
              ))}
              <Field label="Next invoice number"><input className="input" type="number" value={f.numbering.sales_invoice} onChange={(e) => setF({ ...f, numbering: { ...f.numbering, sales_invoice: Number(e.target.value) } })} /></Field>
            </div>
          )}
          {tab === 'misc' && <Field label="Default Terms & Conditions"><textarea className="input" rows={4} value={f.terms} onChange={(e) => setF({ ...f, terms: e.target.value })} /></Field>}
        </aside>
      </div>
    </div>
  )
}

export function PrintSettings() {
  const { state, dispatch } = useData()
  const { route } = useRouter()
  const toast = useToast()
  const [tab, setTab] = useState(route.params.tab || 'thermal')
  const [th, setTh] = useState(state.settings.thermal)
  const v = useMemo(() => previewVoucher(state), [state])
  const t = useMemo(() => calcTotals(v, false), [v])
  const b = state.business
  return (
    <div className="page">
      <PageHead title="Print Settings"><Btn onClick={() => { dispatch({ type: 'settings/update', patch: { thermal: th } }); toast('Print settings saved') }}>Save Settings</Btn></PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'thermal', label: 'Thermal Settings' }, { key: 'barcode', label: 'Barcode Print' }]} />
      {tab === 'thermal' ? (
        <div className="inv-settings">
          <div className={`thermal paper-${th.paper}`}>
            <strong>{b.name}</strong><span>{b.address}</span><span>GSTIN {b.gstin}</span><span>Ph {b.phone}</span>
            <hr /><span>Bill No: {v.number} · {today()}</span><hr />
            {t.lines.map((l) => <div key={l.name} className="th-row"><span>{l.name} × {l.qty}</span><span>{l.amount.toFixed(2)}</span></div>)}
            <hr /><div className="th-row"><strong>TOTAL</strong><strong>₹{t.total.toFixed(2)}</strong></div>
            {th.theme !== 'compact' && <span className="tiny">Taxable {t.taxable.toFixed(2)} · GST {t.tax.toFixed(2)}</span>}
            <hr /><span>Thank you! Visit again</span>
          </div>
          <aside className="card settings-panel">
            <h3>Themes</h3>
            <div className="chips">{['compact', 'advanced', 'simple', 'classic'].map((x) => <button key={x} type="button" className={`chip cap ${th.theme === x ? 'on' : ''}`} onClick={() => setTh({ ...th, theme: x })}>{x}</button>)}</div>
            <h3>Paper size</h3>
            <div className="chips">{['2', '3'].map((x) => <button key={x} type="button" className={`chip ${th.paper === x ? 'on' : ''}`} onClick={() => setTh({ ...th, paper: x })}>{x} inch</button>)}</div>
            <Toggle checked={th.logo} onChange={(x) => setTh({ ...th, logo: x })} label="Print logo" />
          </aside>
        </div>
      ) : (
        <div className="card print-area">
          <div className="row-between"><p className="muted">Labels for items that have an item code. Print on A4 label sheets or a 50×25 mm label printer.</p><Btn variant="outline" icon="printer" onClick={() => window.print()}>Print labels</Btn></div>
          <div className="barcode-grid">{state.items.filter((i) => i.code).map((i) => (
            <div key={i.id} className="label">
              <span className="tiny">{b.name}</span><strong className="small">{i.name}</strong>
              <svg viewBox="0 0 120 30" width="120" height="30">{i.code.split('').flatMap((c, x) => [0, 1, 2].map((d) => <rect key={`${x}${d}`} x={x * 12 + d * 4} y="0" width={((c.charCodeAt(0) + d) % 3) + 1} height="30" />))}</svg>
              <span className="tiny">{i.code} · MRP ₹{i.mrp}</span>
            </div>
          ))}</div>
        </div>
      )}
    </div>
  )
}

const ROLES = {
  Admin: 'Everything, including settings and users', Accountant: 'All transactions and reports, no settings',
  Salesman: 'Create sales invoices and payment-in only', 'Stock Manager': 'Items, stock and purchases', 'Delivery Boy': 'View assigned delivery challans',
}
export function UsersSettings() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [ca, setCa] = useState(false)
  return (
    <div className="page">
      <PageHead title="Manage Users">
        <Btn variant="outline" icon="share" onClick={() => setCa(true)}>Add Your CA</Btn>
        <Btn icon="plus" onClick={() => setAdding(true)}>Add New User</Btn>
      </PageHead>
      <div className="stats-2">
        <div className="stat"><span className="stat-label">Number of users</span><span className="stat-value">{state.users.length}</span></div>
        <div className="stat"><span className="stat-label">Activities recorded</span><span className="stat-value">{state.activity.length}</span></div>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>User Name</th><th>Mobile Number</th><th>Role Type</th><th>Status</th><th /></tr></thead>
          <tbody>{state.users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.phone}</td><td>{u.role}</td><td><Badge status={u.status === 'Active' ? 'paid' : 'open'}>{u.status}</Badge></td>
              <td>{u.role !== 'Admin' && <RowMenu items={[
                { label: 'Mark active', onClick: () => dispatch({ type: 'user/save', user: { ...u, status: 'Active' } }) },
                { label: 'Copy invite message', onClick: () => copyText(`Hi ${u.name}, you've been added to ${state.business.name} on NNC SalesCRM as ${u.role}. Sign in at ${location.origin}`, toast, 'Invite copied') },
                { label: 'Remove user', danger: true, onClick: () => dispatch({ type: 'user/delete', id: u.id }) },
              ]} />}</td>
            </tr>
          ))}</tbody>
        </table>
      </div></div>
      <p className="muted small">These are team members and roles for your records. Login accounts are managed on the server (<code>npm run create-admin</code>).</p>
      {adding && <UserForm onClose={() => setAdding(false)} onSave={(u) => { dispatch({ type: 'user/save', user: u }); toast('User added') }} />}
      {ca && <CaShare onClose={() => setCa(false)} />}
    </div>
  )
}
function UserForm({ onClose, onSave }) {
  const [f, setF] = useState({ name: '', phone: '', role: 'Salesman' })
  return (
    <Modal title="Add New User" onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.name || !/^[6-9]\d{9}$/.test(f.phone)} onClick={() => { onSave(f); onClose() }}>Add User</Btn>
    </>}>
      <div className="grid-2">
        <Field label="Name" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Mobile Number" required><input className="input" value={f.phone} maxLength={10} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      </div>
      <Field label="Role">
        <div className="role-list">{Object.entries(ROLES).map(([r, d]) => (
          <label key={r} className={`role ${f.role === r ? 'on' : ''}`}>
            <input type="radio" name="role" checked={f.role === r} onChange={() => setF({ ...f, role: r })} />
            <strong>{r}</strong><span className="muted small">{d}</span>
          </label>
        ))}</div>
      </Field>
    </Modal>
  )
}

export function ReminderSettings() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [f, setF] = useState(state.settings.reminders)
  return (
    <div className="page narrow">
      <PageHead title="Reminder Settings" sub="Pick which reminders go to you and to your parties"><Btn onClick={() => { dispatch({ type: 'settings/update', patch: { reminders: f } }); toast('Saved') }}>Save Changes</Btn></PageHead>
      <div className="card">
        <h3>To party <span className="muted small">(SMS / WhatsApp)</span></h3>
        <div className="toggles col">
          <Toggle checked={f.partyOnTxn} onChange={(x) => setF({ ...f, partyOnTxn: x })} label="Send billing SMS / WhatsApp to party on every transaction" />
          <Toggle checked={f.partyDue} onChange={(x) => setF({ ...f, partyDue: x })} label="Payment reminder 1 day before and on the due date" />
        </div>
      </div>
      <div className="card">
        <h3>To you</h3>
        <div className="toggles col">
          <Toggle checked={f.selfWhatsApp} onChange={(x) => setF({ ...f, selfWhatsApp: x })} label="WhatsApp alert when a payment is due from a customer" />
          <Toggle checked={f.selfDaily} onChange={(x) => setF({ ...f, selfDaily: x })} label="Daily summary at 9 pm (sales, collections, low stock)" />
        </div>
      </div>
    </div>
  )
}

export function CaSettings() {
  const { state } = useData()
  const [open, setOpen] = useState(false)
  return (
    <div className="page narrow">
      <PageHead title="CA Reports Sharing"><Btn icon="share" onClick={() => setOpen(true)}>{state.ca ? 'Edit sharing' : 'Add your CA'}</Btn></PageHead>
      <div className="card">
        {state.ca ? (
          <dl className="dl-grid"><dt>CA</dt><dd>{state.ca.name || '-'}</dd><dt>Email</dt><dd>{state.ca.email}</dd><dt>Frequency</dt><dd>{state.ca.frequency}</dd><dt>Reports</dt><dd>{state.ca.reports.length} selected</dd></dl>
        ) : <p className="muted">No CA added yet.</p>}
      </div>
      {open && <CaShare onClose={() => setOpen(false)} />}
    </div>
  )
}

const PLANS = [
  { name: 'Starter', price: '₹0', per: 'forever', items: ['1 business, 1 user', '15 invoices / month', 'GST invoices & quotations', 'Basic reports'] },
  { name: 'Growth', price: '₹299', per: '/ month, billed yearly', items: ['Unlimited invoices', 'Inventory & low-stock alerts', 'Custom invoice themes', 'Online store', 'Barcode generation'] },
  { name: 'Business', price: '₹499', per: '/ month, billed yearly', items: ['Everything in Growth', '3 users + CA', 'Godowns', 'POS billing', 'WhatsApp & SMS reminders', 'Bulk print & download'], hot: true },
  { name: 'Enterprise', price: 'Custom', per: '', items: ['Multiple businesses', 'e-Invoice & e-Way bill', 'Automated bills', 'Tally export', 'User activity tracker', 'Priority support'] },
]
export function Pricing() {
  return (
    <div className="page">
      <PageHead title="Pricing" sub="Sample plans — final pricing to be set by NNC" />
      <div className="plans">{PLANS.map((p) => (
        <div key={p.name} className={`card plan ${p.hot ? 'hot' : ''}`}>
          {p.hot && <span className="plan-tag">Most popular</span>}
          <h3>{p.name}</h3>
          <div className="plan-price">{p.price}<span className="muted small"> {p.per}</span></div>
          <ul>{p.items.map((x) => <li key={x}><Icon name="check" size={14} /> {x}</li>)}</ul>
          <Btn variant={p.hot ? 'primary' : 'outline'}>{p.name === 'Enterprise' ? 'Talk to sales' : 'Choose plan'}</Btn>
        </div>
      ))}</div>
    </div>
  )
}

export function Refer() {
  const toast = useToast()
  return (
    <div className="page narrow">
      <PageHead title="Refer & Earn" />
      <div className="card center-card">
        <Icon name="gift" size={54} stroke={1.2} />
        <h2>Earn ₹500 for every business you refer</h2>
        <p className="muted">They get 15% off their first paid plan.</p>
        <div className="input-group w-320"><input className="input" value="NNCCRM500" readOnly /><button type="button" className="addon-btn" onClick={() => copyText('NNCCRM500', toast, 'Referral code copied')}>Copy</button></div>
      </div>
    </div>
  )
}

export function Help() {
  return (
    <div className="page narrow">
      <PageHead title="Help And Support" />
      <div className="card">
        <ul className="plain-list">
          <li><span>Keyboard: save a bill</span><span><kbd>Ctrl+S</kbd></span></li>
          <li><span>Keyboard: add items while billing</span><span><kbd>Alt+I</kbd></span></li>
          <li><span>Keyboard: preview invoice</span><span><kbd>Alt+P</kbd></span></li>
          <li><span>POS shortcuts</span><span><kbd>F1</kbd>–<kbd>F7</kbd>, <kbd>Ctrl+B</kbd></span></li>
          <li><span>Find a report</span><span><kbd>Ctrl+F</kbd></span></li>
        </ul>
        <p className="muted small">NNC SalesCRM · Billing & CRM</p>
      </div>
    </div>
  )
}
