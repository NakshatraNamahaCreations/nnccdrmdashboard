import { useState } from 'react'
import Icon from '../components/Icon'
import { Btn, Stat, Badge, PageHead, Select, Empty, Modal, Field, Tabs, DateRange, makeRange, Toggle, useToast, copyText } from '../components/ui'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { activeDocs, totalsOf, partyName, inRange } from '../lib/calc'
import { money, fmtDate, today, addDays } from '../lib/format'
import { randHex } from './Vouchers'

const FeatureCards = ({ cards }) => (
  <div className="feature-cards">
    {cards.map(([icon, title, text]) => (
      <div key={title} className="card feature"><Icon name={icon} size={40} stroke={1.2} /><h3>{title}</h3><p className="muted small">{text}</p></div>
    ))}
  </div>
)

/* ---------------- E-Invoicing ---------------- */
export function EInvoicing() {
  const { state, dispatch } = useData()
  const { go } = useRouter()
  const toast = useToast()
  const [tab, setTab] = useState('pending')
  const b2b = activeDocs(state.vouchers).filter((v) => v.type === 'sales_invoice' && state.parties.find((p) => p.id === v.partyId)?.gstin)
  const rows = b2b.filter((v) => (tab === 'pending' ? !v.irn : !!v.irn))

  if (!state.business.eInvoicing) {
    return (
      <div className="page">
        <PageHead title="e-Invoicing" />
        <FeatureCards cards={[
          ['receipt', 'Automatic e-invoice generation', 'IRN and signed QR for every B2B invoice, straight from the invoice screen.'],
          ['truck', 'E-way bill using IRN', 'Create the e-way bill from the same IRN — no re-entering details.'],
          ['chart', 'Easy GSTR-1 reconciliation', 'e-Invoices auto-populate GSTR-1; match them in one view.'],
        ]} />
        <div className="center-card">
          <h2>Start e-invoicing</h2>
          <p className="muted">Mandatory when your aggregate turnover crossed ₹5 crore in any year since 2017-18.</p>
          <Btn onClick={() => { dispatch({ type: 'business/update', patch: { eInvoicing: true } }); toast('e-Invoicing turned on') }}>Start Generating e-Invoices</Btn>
          <p className="muted small">Needs your e-invoice portal (IRP) API username and password, linked through a GSP.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="page">
      <PageHead title="e-Invoicing" sub="B2B sales invoices to customers with a GSTIN" />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'pending', label: 'Pending', badge: b2b.filter((v) => !v.irn).length }, { key: 'done', label: 'Generated', badge: b2b.filter((v) => v.irn).length }]} />
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Date</th><th>Invoice No</th><th>Party</th><th className="num">Amount</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.map((v) => (
            <tr key={v.id}>
              <td>{fmtDate(v.date)}</td>
              <td><button type="button" className="link" onClick={() => go('voucher-view', { id: v.id })}>{v.number}</button></td>
              <td>{partyName(state, v.partyId)}</td>
              <td className="num">{money(totalsOf(state, v).total)}</td>
              <td>{v.irn ? <Badge status="paid">IRN generated</Badge> : <Badge status="open">Pending</Badge>}</td>
              <td>{!v.irn && <Btn variant="soft" onClick={() => { dispatch({ type: 'einvoice/generate', id: v.id, kind: 'irn', value: randHex(64), label: v.number }); toast(`IRN recorded for ${v.number} (sandbox)`) }}>Generate</Btn>}</td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <Empty icon="receipt" title={tab === 'pending' ? 'All B2B invoices have an IRN' : 'No e-invoices generated yet'} />}
      </div></div>
    </div>
  )
}

/* ---------------- Automated bills ---------------- */
const FREQ = { Daily: 1, Weekly: 7, Monthly: 30, Quarterly: 91, Yearly: 365 }
export function AutoBills() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [creating, setCreating] = useState(false)
  const bills = state.autoBills
  return (
    <div className="page">
      <PageHead title="Automated Bills">{bills.length > 0 && <Btn icon="plus" onClick={() => setCreating(true)}>Create Automated Bill</Btn>}</PageHead>
      {bills.length === 0 ? <>
        <FeatureCards cards={[
          ['repeat', 'Creating repeated bills?', 'Automate repeat bills on a schedule you choose.'],
          ['zap', 'Automated billing', 'Bills go out daily, weekly or monthly with an SMS to the customer.'],
          ['wallet', 'Reminders & payment', 'Customers get a payment link; you get notified when they pay.'],
        ]} />
        <div className="center-card"><p className="muted">Schedule your repeated bills hassle-free</p><Btn onClick={() => setCreating(true)}>Create Automated Bill</Btn></div>
      </> : (
        <div className="card flush"><div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Party</th><th>Item</th><th className="num">Amount (excl. tax)</th><th>Repeats</th><th>Next Bill</th><th>SMS</th><th>Status</th></tr></thead>
            <tbody>{bills.map((b) => {
              const it = state.items.find((i) => i.id === b.itemId)
              return (
                <tr key={b.id}>
                  <td>{partyName(state, b.partyId)}</td><td>{it?.name} × {b.qty}</td><td className="num">{money(b.qty * b.price)}</td>
                  <td>{b.frequency}</td><td>{b.active ? fmtDate(b.nextOn) : '-'}</td><td>{b.sendSms ? 'On' : 'Off'}</td>
                  <td><Toggle checked={b.active} onChange={() => { dispatch({ type: 'autobill/toggle', id: b.id }); toast(b.active ? 'Paused' : 'Resumed') }} label={b.active ? <Badge status="paid">Active</Badge> : <Badge status="mute">Paused</Badge>} /></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div></div>
      )}
      {creating && <AutoBillForm onClose={() => setCreating(false)} onSave={(b) => { dispatch({ type: 'autobill/save', bill: b }); toast('Automated bill scheduled') }} />}
    </div>
  )
}

function AutoBillForm({ onClose, onSave }) {
  const { state } = useData()
  const customers = state.parties.filter((p) => p.type === 'customer')
  const [f, setF] = useState({ partyId: customers[0]?.id, itemId: state.items.find((i) => i.type === 'service')?.id || state.items[0]?.id, qty: 1, frequency: 'Monthly', start: today(), sendSms: true, active: true })
  const it = state.items.find((i) => i.id === f.itemId)
  return (
    <Modal title="Create Automated Bill" onClose={onClose} width={620} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.partyId || !it} onClick={() => { onSave({ ...f, qty: Number(f.qty), price: it.salesPrice, nextOn: addDays(f.start, FREQ[f.frequency]) }); onClose() }}>Schedule</Btn>
    </>}>
      <div className="grid-2">
        <Field label="Party"><Select value={f.partyId} onChange={(x) => setF({ ...f, partyId: x })} options={customers.map((p) => ({ value: p.id, label: p.name }))} /></Field>
        <Field label="Item"><Select value={f.itemId} onChange={(x) => setF({ ...f, itemId: x })} options={state.items.map((i) => ({ value: i.id, label: i.name }))} /></Field>
        <Field label="Quantity"><input className="input" type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <Field label="Repeat every"><Select value={f.frequency} onChange={(x) => setF({ ...f, frequency: x })} options={Object.keys(FREQ)} /></Field>
        <Field label="Start date"><input className="input" type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="Send SMS to customer"><Toggle checked={f.sendSms} onChange={(x) => setF({ ...f, sendSms: x })} /></Field>
      </div>
      {it && <p className="small">Each bill: {money(it.salesPrice * f.qty * (1 + it.gstRate / 100))} incl. GST · next on {fmtDate(addDays(f.start, FREQ[f.frequency]))}</p>}
    </Modal>
  )
}

/* ---------------- Staff ---------------- */
const ATT = [
  { k: 'P', label: 'Present', tone: 'ok' }, { k: 'A', label: 'Absent', tone: 'bad' }, { k: 'HD', label: 'Half Day', tone: 'warn' },
  { k: 'PL', label: 'Paid Leave', tone: 'info' }, { k: 'WO', label: 'Weekly Off', tone: 'neutral' },
]
function payable(st, upTo) {
  const monthStart = upTo.slice(0, 8) + '01'
  let days = 0
  for (const [d, v] of Object.entries(st.attendance || {})) {
    if (d < monthStart || d > upTo) continue
    days += v === 'P' || v === 'PL' || v === 'WO' ? 1 : v === 'HD' ? 0.5 : 0
  }
  return st.salaryType === 'Daily' ? days * st.salary : Math.round((st.salary / 30) * days)
}
export function Staff() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [date, setDate] = useState(today())
  const [role, setRole] = useState('')
  const [adding, setAdding] = useState(false)
  const list = state.staff.filter((s) => !role || s.role === role)
  const count = (k) => state.staff.filter((s) => s.attendance?.[date] === k).length
  return (
    <div className="page">
      <PageHead title="Staff Attendance and Payroll"><Btn icon="plus" onClick={() => setAdding(true)}>Add Staff</Btn></PageHead>
      <div className="stats-5">{ATT.map((a) => <Stat key={a.k} tone={a.tone} label={`${a.label} (${a.k})`} value={count(a.k)} />)}</div>
      <div className="toolbar">
        <Btn variant="ghost" onClick={() => setDate(addDays(date, -1))}>‹</Btn>
        <input className="input w-160" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} aria-label="Attendance date" />
        <Btn variant="ghost" onClick={() => setDate(addDays(date, 1))} disabled={date >= today()}>›</Btn>
        <strong>{fmtDate(date)}</strong>
        <Select value={role} onChange={setRole} placeholder="All staff types" options={[...new Set(state.staff.map((s) => s.role))]} />
        <span className="spacer" />
        <Btn variant="outline" disabled={!state.staff.length} onClick={() => { state.staff.forEach((s) => dispatch({ type: 'staff/mark', id: s.id, date, value: 'P' })); toast('Everyone marked present') }}>Mark all present</Btn>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Staff Name</th><th>Salary</th><th className="num">Payable this month</th><th>Attendance</th></tr></thead>
          <tbody>{list.map((s) => (
            <tr key={s.id}>
              <td><strong>{s.name}</strong><div className="muted small">{s.phone} · {s.role}</div></td>
              <td>{money(s.salary)} / {s.salaryType === 'Daily' ? 'day' : 'month'}</td>
              <td className="num">{money(payable(s, today()))}</td>
              <td><div className="att">{ATT.map((a) => (
                <button key={a.k} type="button" title={a.label} className={`att-btn ${s.attendance?.[date] === a.k ? `on ${a.tone}` : ''}`} onClick={() => dispatch({ type: 'staff/mark', id: s.id, date, value: a.k })}>{a.k}</button>
              ))}</div></td>
            </tr>
          ))}</tbody>
        </table>
        {list.length === 0 && <Empty icon="users" title="No staff added yet" action={<Btn icon="plus" onClick={() => setAdding(true)}>Add Staff</Btn>} />}
      </div></div>
      {adding && <StaffForm onClose={() => setAdding(false)} onSave={(s) => { dispatch({ type: 'staff/save', staff: s }); toast('Staff added') }} />}
    </div>
  )
}
function StaffForm({ onClose, onSave }) {
  const [f, setF] = useState({ name: '', phone: '', role: 'Sales', salaryType: 'Monthly', salary: '' })
  return (
    <Modal title="Add Staff" onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.name} onClick={() => { onSave({ ...f, salary: Number(f.salary) || 0 }); onClose() }}>Save</Btn>
    </>}>
      <div className="grid-2">
        <Field label="Staff Name" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Mobile Number"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Staff Type"><Select value={f.role} onChange={(x) => setF({ ...f, role: x })} options={['Sales', 'Accounts', 'Technician', 'Delivery', 'Store']} /></Field>
        <Field label="Salary Cycle"><Select value={f.salaryType} onChange={(x) => setF({ ...f, salaryType: x })} options={['Monthly', 'Daily']} /></Field>
        <Field label={f.salaryType === 'Daily' ? 'Daily Wage' : 'Monthly Salary'}><input className="input" type="number" value={f.salary} onChange={(e) => setF({ ...f, salary: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

export function Activity() {
  const { state } = useData()
  const rows = state.activity.slice().sort((a, b) => b.at.localeCompare(a.at))
  return (
    <div className="page">
      <PageHead title="Activity" sub="Every create, edit, cancel and delete — who did it and when." />
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Date & Time</th><th>User</th><th>Action</th><th>Document</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id}><td>{fmtDate(a.at.slice(0, 10))} {a.at.slice(11, 16)}</td><td>{a.user}</td><td>{a.action}</td><td>{a.doc}</td></tr>)}</tbody>
        </table>
        {rows.length === 0 && <Empty title="No activity yet" />}
      </div></div>
    </div>
  )
}

/* ---------------- Online orders ---------------- */
export function OnlineOrders() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [range, setRange] = useState(makeRange('year'))
  const store = state.onlineStore
  const orders = (store.orders || []).filter((o) => inRange(o.date, range))
  const listed = state.items.filter((i) => i.online)
  const link = `${location.origin}/store/${store.slug}`
  const setStatus = (id, status) => dispatch({ type: 'store/update', patch: { orders: (store.orders || []).map((o) => (o.id === id ? { ...o, status } : o)) } })
  return (
    <div className="page">
      <PageHead title="Online Orders">{store.enabled && <Btn variant="outline" icon="link" onClick={() => copyText(link, toast, 'Store link copied')}>Share store link</Btn>}</PageHead>
      {store.enabled ? (
        <section className="card store-card">
          <div><strong>{link}</strong><p className="muted small">{listed.length} items visible · turn on “Show in Online Store” on an item to list it</p></div>
          <div className="row gap">
            <Toggle checked={store.cod !== false} onChange={(x) => dispatch({ type: 'store/update', patch: { cod: x } })} label="COD" />
            <Toggle checked={store.upi !== false} onChange={(x) => dispatch({ type: 'store/update', patch: { upi: x } })} label="UPI" />
          </div>
        </section>
      ) : (
        <section className="banner">
          <div>
            <h3>Take orders online with a single click</h3>
            <p className="muted">A catalogue website from your items. Customers order on WhatsApp or pay by UPI / COD; orders land here.</p>
            <Btn onClick={() => { dispatch({ type: 'store/update', patch: { enabled: true } }); toast('Online store created') }}>Create Online Store</Btn>
          </div>
          <span className="banner-art"><Icon name="cart" size={56} stroke={1.2} /></span>
        </section>
      )}
      <div className="toolbar"><DateRange value={range} onChange={setRange} /></div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Date</th><th>Order Number</th><th>Party Name</th><th>Items</th><th className="num">Amount</th><th>Status</th><th>Mode of Payment</th><th /></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}>
              <td>{fmtDate(o.date)}</td><td>{o.number}</td><td>{o.party}</td><td className="small">{o.items}</td><td className="num">{money(o.amount)}</td>
              <td><Badge status={o.status === 'New' ? 'open' : o.status === 'Rejected' ? 'unpaid' : 'paid'}>{o.status}</Badge></td>
              <td>{o.mode}</td>
              <td>{o.status === 'New' && <div className="row gap">
                <Btn variant="soft" onClick={() => { setStatus(o.id, 'Accepted'); toast('Order accepted') }}>Accept</Btn>
                <Btn variant="ghost" onClick={() => setStatus(o.id, 'Rejected')}>Reject</Btn>
              </div>}</td>
            </tr>
          ))}</tbody>
        </table>
        {orders.length === 0 && <Empty icon="cart" title="No orders yet" text={store.enabled ? 'Orders placed on your store will appear here.' : 'Create your online store to start receiving orders.'} />}
      </div></div>
    </div>
  )
}

/* ---------------- SMS marketing ---------------- */
const TEMPLATES = [
  { key: 'festival', title: 'Share festival offer with your customers', body: 'Festive offer at {biz}! Flat 15% off on all products till Sunday. Visit us or order on WhatsApp {phone}.' },
  { key: 'discount', title: 'Share a discount your customers will love', body: '{biz}: Get ₹200 off on bills above ₹2,000 this week. Show this SMS at billing.' },
  { key: 'arrival', title: 'Announce new arrivals', body: 'New stock just arrived at {biz}. Call {phone}.' },
  { key: 'reminder', title: 'Remind customers with dues', body: 'Dear customer, a payment is pending with {biz}. Pay by UPI to {upi}. Ignore if already paid.' },
]
export function SmsMarketing() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [tpl, setTpl] = useState(null)
  const fill = (s) => s.replace('{biz}', state.business.name).replace('{phone}', state.business.phone).replace('{upi}', state.business.upi)
  return (
    <div className="page">
      <PageHead title="SMS Promotion">
        <span className="quota"><Icon name="message" size={15} /> SMS quota available: <strong>{state.sms.quota}</strong></span>
        <Btn icon="plus" onClick={() => setTpl(TEMPLATES[0])}>Create Campaign</Btn>
      </PageHead>
      <div className="tpl-grid">{TEMPLATES.map((t) => (
        <div key={t.key} className="card tpl"><h3>{t.title}</h3><p className="sms-bubble">{fill(t.body)}</p><Btn variant="outline" onClick={() => setTpl(t)}>Select Template</Btn></div>
      ))}</div>
      <h2 className="h2">Past campaigns</h2>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Date</th><th>Campaign</th><th>Audience</th><th className="num">SMS sent</th><th>Message</th></tr></thead>
          <tbody>{state.campaigns.map((c) => <tr key={c.id}><td>{fmtDate(c.date)}</td><td>{c.name}</td><td>{c.audience}</td><td className="num">{c.sent}</td><td className="small">{c.message}</td></tr>)}</tbody>
        </table>
        {state.campaigns.length === 0 && <Empty icon="message" title="No campaigns yet" />}
      </div></div>
      {tpl && <CampaignForm tpl={tpl} fill={fill} onClose={() => setTpl(null)} onSend={(c) => { dispatch({ type: 'campaign/save', campaign: c }); toast(`Campaign queued to ${c.sent} SMS`) }} />}
    </div>
  )
}
function CampaignForm({ tpl, fill, onClose, onSend }) {
  const { state } = useData()
  const customers = state.parties.filter((p) => p.type === 'customer' && p.phone)
  const cats = [...new Set(customers.map((p) => p.category).filter(Boolean))]
  const [aud, setAud] = useState('All customers')
  const [msg, setMsg] = useState(fill(tpl.body))
  const [name, setName] = useState(tpl.title.split(' ').slice(0, 3).join(' '))
  const n = aud === 'All customers' ? customers.length : customers.filter((p) => p.category === aud).length
  const parts = Math.ceil(msg.length / 160) || 1
  return (
    <Modal title="Create SMS Campaign" onClose={onClose} width={620} footer={<>
      <span className="muted small">{n} customers × {parts} SMS = {n * parts} credits</span>
      <span className="spacer" />
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!n || n * parts > state.sms.quota} onClick={() => { onSend({ name, audience: aud, sent: n * parts, message: msg, date: today(), template: tpl.key }); onClose() }}>Send Campaign</Btn>
    </>}>
      <div className="grid-2">
        <Field label="Campaign name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Send to"><Select value={aud} onChange={setAud} options={['All customers', ...cats]} /></Field>
      </div>
      <Field label={`Message (${msg.length} characters, ${parts} SMS)`}><textarea className="input" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
      <p className="muted small">Promotional SMS go out between 9 am and 9 pm via DLT-registered templates (needs an SMS gateway to deliver).</p>
    </Modal>
  )
}
