// Party / item create-edit forms, stock adjustment, bulk import, and the pickers used in billing.
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { Btn, Modal, Field, Select, Segmented, Toggle, useToast } from './ui'
import { useData } from '../store/DataContext'
import { STATES, GST_RATES, UNITS, GSTIN_RE, stateFromGstin } from '../lib/constants'
import { exclusivePrice, partyBalance, stockOf } from '../lib/calc'
import { money, today } from '../lib/format'

const v = (e) => (e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e)

/* ---------------- Party ---------------- */
const PARTY_TABS = [
  { key: 'basic', label: 'Basic Details', icon: 'users', req: true },
  { key: 'address', label: 'Address', icon: 'mail' },
  { section: 'Advance Details' },
  { key: 'credit', label: 'Credit Settings', icon: 'wallet' },
  { key: 'contact', label: 'Contact Person Details', icon: 'message' },
  { key: 'bank', label: 'Party Bank Account', icon: 'bank' },
  { key: 'custom', label: 'Custom Fields', icon: 'file' },
]
const blankParty = (type) => ({ type, name: '', phone: '', email: '', gstin: '', pan: '', category: '', address: '', city: '', state: 'Karnataka', pincode: '', shipping: [], opening: 0, creditDays: 0, creditLimit: 0, contact: { name: '', phone: '' }, bank: { accountNo: '', ifsc: '', holder: '' }, custom: {} })

function SideTabs({ tabs, tab, setTab }) {
  return (
    <nav className="side-tabs">
      {tabs.map((t, i) => t.section
        ? <div key={i} className="side-tabs-section">{t.section}</div>
        : <button key={t.key} type="button" className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
            <Icon name={t.icon} size={16} />{t.label}{t.req && <b className="req">*</b>}
          </button>)}
    </nav>
  )
}

export function PartyForm({ party, defaultType = 'customer', onClose, onSaved }) {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [tab, setTab] = useState('basic')
  const [f, setF] = useState(() => (party ? { ...blankParty(party.type), ...party } : blankParty(defaultType)))
  const [dir, setDir] = useState(party && party.opening < 0 ? 'pay' : 'collect')
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: v(e) }))
  const setIn = (obj, k) => (e) => setF((s) => ({ ...s, [obj]: { ...s[obj], [k]: v(e) } }))
  const cats = [...new Set(state.parties.map((p) => p.category).filter(Boolean))]

  const onGstin = (e) => {
    const g = e.target.value.toUpperCase()
    setF((s) => ({ ...s, gstin: g, pan: g.length >= 12 ? g.slice(2, 12) : s.pan, state: stateFromGstin(g) || s.state }))
  }

  const save = (andNew) => {
    if (!f.name.trim()) { setErr('Party name is required'); setTab('basic'); return }
    if (f.gstin && !GSTIN_RE.test(f.gstin)) { setErr('GSTIN format looks wrong (15 characters, e.g. 29ABCDE1234F1Z5)'); setTab('basic'); return }
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) { setErr('Enter a 10-digit mobile number'); setTab('basic'); return }
    const opening = Math.abs(Number(f.opening) || 0) * (dir === 'pay' ? -1 : 1)
    dispatch({ type: 'party/save', party: { ...f, name: f.name.trim(), opening, creditDays: Number(f.creditDays) || 0, creditLimit: Number(f.creditLimit) || 0 } })
    toast(`Party ${party ? 'updated' : 'created'}`)
    onSaved?.(f)
    if (andNew) { setF(blankParty(f.type)); setErr('') } else onClose()
  }

  return (
    <Modal title={party ? 'Edit Party' : 'Create New Party'} onClose={onClose} width={860} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <span className="spacer" />
      {!party && <Btn variant="secondary" onClick={() => save(true)}>Save & New</Btn>}
      <Btn onClick={() => save(false)}>Save</Btn>
    </>}>
      <div className="side-tabs-layout">
        <SideTabs tabs={PARTY_TABS} tab={tab} setTab={setTab} />
        <div className="side-tabs-body">
          {err && <div className="alert-bad">{err}</div>}
          {tab === 'basic' && (
            <div className="grid-2">
              <Field label="Party Type" required><Segmented value={f.type} onChange={set('type')} options={[{ value: 'customer', label: 'Customer' }, { value: 'supplier', label: 'Supplier' }]} /></Field>
              <Field label="Party Category">
                <input className="input" list="party-cats" value={f.category} onChange={set('category')} placeholder="Search or add category" />
                <datalist id="party-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field label="Party Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="Enter name" autoFocus /></Field>
              <Field label="Mobile Number"><input className="input" value={f.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} placeholder="Enter mobile number" /></Field>
              <Field label="GSTIN" hint="State and PAN fill in from the GSTIN"><input className="input" value={f.gstin} onChange={onGstin} maxLength={15} placeholder="EX: 29XXXXX9438X1XX" /></Field>
              <Field label="PAN Number"><input className="input" value={f.pan} onChange={set('pan')} maxLength={10} placeholder="Enter PAN number" /></Field>
              <Field label="Email"><input className="input" type="email" value={f.email} onChange={set('email')} placeholder="Enter email" /></Field>
              <Field label="Opening Balance">
                <div className="input-group">
                  <span className="addon">₹</span>
                  <input className="input" type="number" value={Math.abs(f.opening) || ''} onChange={set('opening')} placeholder="0" />
                  <select className="input addon-select" value={dir} onChange={(e) => setDir(e.target.value)}>
                    <option value="collect">To Collect</option>
                    <option value="pay">To Pay</option>
                  </select>
                </div>
              </Field>
            </div>
          )}
          {tab === 'address' && (
            <div className="grid-2">
              <Field label="Billing Address" className="span-2"><textarea className="input" rows={3} value={f.address} onChange={set('address')} placeholder="Enter billing address" /></Field>
              <Field label="State"><Select value={f.state} onChange={set('state')} options={STATES} /></Field>
              <Field label="Pincode"><input className="input" value={f.pincode} onChange={set('pincode')} maxLength={6} /></Field>
              <Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field>
              <div className="span-2">
                <div className="row-between">
                  <strong>Shipping Addresses</strong>
                  <Btn variant="ghost" icon="plus" onClick={() => setF((s) => ({ ...s, shipping: [...s.shipping, { label: '', address: '', state: s.state }] }))}>Add shipping address</Btn>
                </div>
                {f.shipping.length === 0 && <p className="muted small">Same as billing address.</p>}
                {f.shipping.map((sh, i) => {
                  const upd = (k) => (e) => setF((s) => ({ ...s, shipping: s.shipping.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) }))
                  return (
                    <div key={i} className="grid-3 boxed">
                      <input className="input" placeholder="Name / label" value={sh.label} onChange={upd('label')} />
                      <input className="input" placeholder="Address" value={sh.address} onChange={upd('address')} />
                      <Btn variant="ghost" icon="trash" onClick={() => setF((s) => ({ ...s, shipping: s.shipping.filter((_, j) => j !== i) }))}>Remove</Btn>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          {tab === 'credit' && (
            <div className="grid-2">
              <Field label="Credit Period" hint="Sets the due date on new invoices">
                <div className="input-group"><input className="input" type="number" value={f.creditDays} onChange={set('creditDays')} /><span className="addon">Days</span></div>
              </Field>
              <Field label="Credit Limit" hint="Warns when an invoice takes the balance over this">
                <div className="input-group"><span className="addon">₹</span><input className="input" type="number" value={f.creditLimit} onChange={set('creditLimit')} /></div>
              </Field>
            </div>
          )}
          {tab === 'contact' && (
            <div className="grid-2">
              <Field label="Contact Person Name"><input className="input" value={f.contact?.name || ''} onChange={setIn('contact', 'name')} /></Field>
              <Field label="Contact Number"><input className="input" value={f.contact?.phone || ''} onChange={setIn('contact', 'phone')} /></Field>
              <Field label="Date of Birth" hint="Birthday reminder on the dashboard"><input className="input" type="date" value={f.birthday || ''} onChange={set('birthday')} /></Field>
            </div>
          )}
          {tab === 'bank' && (
            <div className="grid-2">
              <Field label="Bank Account Number"><input className="input" value={f.bank?.accountNo || ''} onChange={setIn('bank', 'accountNo')} /></Field>
              <Field label="IFSC Code"><input className="input" value={f.bank?.ifsc || ''} onChange={(e) => setF((s) => ({ ...s, bank: { ...s.bank, ifsc: e.target.value.toUpperCase() } }))} /></Field>
              <Field label="Account Holder's Name"><input className="input" value={f.bank?.holder || ''} onChange={setIn('bank', 'holder')} /></Field>
              <Field label="UPI ID"><input className="input" value={f.bank?.upi || ''} onChange={setIn('bank', 'upi')} /></Field>
            </div>
          )}
          {tab === 'custom' && (
            <div className="grid-2">
              <div className="note span-2">Extra details saved on the party record.</div>
              <Field label="Drug Licence No."><input className="input" value={f.custom?.dl || ''} onChange={setIn('custom', 'dl')} /></Field>
              <Field label="Vehicle No."><input className="input" value={f.custom?.vehicle || ''} onChange={setIn('custom', 'vehicle')} /></Field>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Bulk import ---------------- */
const IMPORT = {
  parties: { cols: ['Name', 'Mobile', 'GSTIN', 'Type (customer/supplier)', 'Opening Balance'], sample: 'Anand Stores\t9876543210\t29AAAPA1234A1Z5\tcustomer\t2500' },
  items: { cols: ['Name', 'HSN', 'Sales Price', 'Purchase Price', 'GST %', 'Opening Stock', 'Unit'], sample: 'LED Bulb 12W\t8539\t150\t95\t18\t200\tPCS' },
}
export function BulkImport({ kind, onClose }) {
  const { dispatch } = useData()
  const toast = useToast()
  const [text, setText] = useState('')
  const cfg = IMPORT[kind]
  const rows = text.trim() ? text.trim().split('\n').map((r) => r.split(/\t|,/).map((c) => c.trim())) : []
  const run = () => {
    rows.forEach((r) => {
      if (kind === 'parties') {
        dispatch({ type: 'party/save', party: { ...blankParty((r[3] || 'customer').toLowerCase().startsWith('s') ? 'supplier' : 'customer'), name: r[0], phone: r[1] || '', gstin: (r[2] || '').toUpperCase(), state: stateFromGstin(r[2]) || 'Karnataka', opening: Number(r[4]) || 0 } })
      } else {
        dispatch({ type: 'item/save', item: { ...blankItem(), name: r[0], hsn: r[1] || '', salesPrice: Number(r[2]) || 0, purchasePrice: Number(r[3]) || 0, gstRate: Number(r[4]) || 0, opening: Number(r[5]) || 0, unit: r[6] || 'PCS', mrp: 0, wholesalePrice: 0, lowStock: 0 } })
      }
    })
    toast(`${rows.length} ${kind} imported`)
    onClose()
  }
  return (
    <Modal title={`Import ${kind} in bulk`} onClose={onClose} width={720} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!rows.length} onClick={run}>Import {rows.length || ''} rows</Btn>
    </>}>
      <div className="dropzone small"><Icon name="upload" size={22} /><span>Copy rows from Excel (or CSV) and paste them below — one row per line.</span></div>
      <p className="muted small">Columns in this order: {cfg.cols.join(' · ')}</p>
      <textarea className="input mono" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={cfg.sample} />
      {rows.length > 0 && <p className="small">Preview: {rows.length} rows · first: <strong>{rows[0][0]}</strong></p>}
    </Modal>
  )
}

/* ---------------- Item ---------------- */
const ITEM_TABS = [
  { key: 'basic', label: 'Basic Details', icon: 'file', req: true },
  { section: 'Advance Details' },
  { key: 'stock', label: 'Stock Details', icon: 'box' },
  { key: 'pricing', label: 'Pricing Details', icon: 'tag' },
  { key: 'partyPrices', label: 'Party Wise Prices', icon: 'users' },
  { key: 'custom', label: 'Custom Fields', icon: 'edit' },
]
export const blankItem = () => ({ type: 'product', name: '', category: '', code: '', hsn: '', unit: 'PCS', altUnit: '', altRatio: '', salesPrice: '', salesInclusive: false, purchasePrice: '', purchaseInclusive: false, gstRate: 18, mrp: '', wholesalePrice: '', discountPct: '', opening: '', openingDate: today(), lowStock: '', description: '', online: false, serialised: false, partyPrices: [] })
const gstOptions = GST_RATES.map((r) => ({ value: r, label: r ? `GST @ ${r}%` : 'None / Exempt' }))

function PriceInput({ value, onChange, inclusive, onInclusive }) {
  return (
    <div className="input-group">
      <span className="addon">₹</span>
      <input className="input" type="number" value={value} onChange={onChange} placeholder="ex: 200" />
      <select className="input addon-select" value={inclusive ? 'with' : 'without'} onChange={(e) => onInclusive(e.target.value === 'with')}>
        <option value="without">Without Tax</option>
        <option value="with">With Tax</option>
      </select>
    </div>
  )
}

export function ItemForm({ item, onClose, onSaved }) {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [tab, setTab] = useState('basic')
  const [f, setF] = useState(() => (item ? { ...blankItem(), ...item } : blankItem()))
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: v(e) }))
  const cats = [...new Set(state.items.map((i) => i.category).filter(Boolean))]
  const customers = state.parties.filter((p) => p.type === 'customer')

  const save = () => {
    if (!f.name.trim()) { setErr('Item name is required'); setTab('basic'); return }
    if (f.hsn && !/^\d{4,8}$/.test(f.hsn)) { setErr('HSN/SAC should be 4–8 digits'); setTab('stock'); return }
    const rate = Number(f.gstRate) || 0
    const out = {
      ...f, name: f.name.trim(), gstRate: rate,
      salesPrice: exclusivePrice(Number(f.salesPrice) || 0, rate, f.salesInclusive),
      purchasePrice: exclusivePrice(Number(f.purchasePrice) || 0, rate, f.purchaseInclusive),
      salesInclusive: false, purchaseInclusive: false,
      mrp: Number(f.mrp) || 0, wholesalePrice: Number(f.wholesalePrice) || 0, opening: Number(f.opening) || 0, lowStock: Number(f.lowStock) || 0,
    }
    dispatch({ type: 'item/save', item: out })
    toast(`Item ${item ? 'updated' : 'created'}`)
    onSaved?.(out)
    onClose()
  }
  const genCode = () => setF((s) => ({ ...s, code: `${(s.name || 'ITM').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}${Math.floor(10000 + Math.random() * 89999)}` }))
  const updPP = (i, k) => (e) => setF((s) => ({ ...s, partyPrices: s.partyPrices.map((x, j) => (j === i ? { ...x, [k]: v(e) } : x)) }))

  return (
    <Modal title={item ? 'Edit Item' : 'Create New Item'} onClose={onClose} width={880} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn><span className="spacer" /><Btn onClick={save}>Save Item</Btn>
    </>}>
      <div className="side-tabs-layout">
        <SideTabs tabs={ITEM_TABS} tab={tab} setTab={setTab} />
        <div className="side-tabs-body">
          {err && <div className="alert-bad">{err}</div>}
          {tab === 'basic' && (
            <div className="grid-2">
              <Field label="Item Type" required><Segmented value={f.type} onChange={set('type')} options={[{ value: 'product', label: 'Product' }, { value: 'service', label: 'Service' }]} /></Field>
              <Field label="Category">
                <input className="input" list="item-cats" value={f.category} onChange={set('category')} placeholder="Search or add category" />
                <datalist id="item-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field label="Item Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="ex: LED Bulb 9W" autoFocus /></Field>
              <Field label="Show Item in Online Store"><Toggle checked={f.online} onChange={set('online')} /></Field>
              <Field label="Sales Price"><PriceInput value={f.salesPrice} onChange={set('salesPrice')} inclusive={f.salesInclusive} onInclusive={set('salesInclusive')} /></Field>
              <Field label="GST Tax Rate (%)"><Select value={f.gstRate} onChange={set('gstRate')} options={gstOptions} /></Field>
              <Field label="Measuring Unit"><Select value={f.unit} onChange={set('unit')} options={UNITS} /></Field>
              {f.type === 'product' && (
                <Field label="Opening Stock"><div className="input-group"><input className="input" type="number" value={f.opening} onChange={set('opening')} placeholder="ex: 150" /><span className="addon">{f.unit}</span></div></Field>
              )}
              {f.type === 'product' && <div className="span-2 boxed"><Toggle checked={f.serialised} onChange={set('serialised')} label="Enable serialisation (IMEI / serial no. per unit)" /></div>}
            </div>
          )}
          {tab === 'stock' && (
            <div className="grid-2">
              <Field label="Item Code">
                <div className="input-group"><input className="input" value={f.code} onChange={set('code')} placeholder="ex: ITM12549" /><button type="button" className="addon-btn" onClick={genCode}>Generate Barcode</button></div>
              </Field>
              <Field label={f.type === 'service' ? 'SAC Code' : 'HSN Code'} hint={<a className="link" href="https://services.gst.gov.in/services/searchhsnsac" target="_blank" rel="noreferrer">Find HSN code</a>}>
                <input className="input" value={f.hsn} onChange={set('hsn')} inputMode="numeric" placeholder="ex: 8539" />
              </Field>
              <Field label="Measuring Unit"><Select value={f.unit} onChange={set('unit')} options={UNITS} /></Field>
              <Field label="Alternative Unit" hint={f.altUnit ? `1 ${f.altUnit} = ${f.altRatio || '?'} ${f.unit}` : 'e.g. 1 BOX = 12 PCS'}>
                <div className="input-group"><Select value={f.altUnit} onChange={set('altUnit')} options={UNITS.filter((u) => u !== f.unit)} placeholder="None" /><input className="input" type="number" value={f.altRatio} onChange={set('altRatio')} placeholder="Conversion" /></div>
              </Field>
              {f.type === 'product' && <>
                <Field label="Opening Stock"><div className="input-group"><input className="input" type="number" value={f.opening} onChange={set('opening')} /><span className="addon">{f.unit}</span></div></Field>
                <Field label="As of Date"><input className="input" type="date" value={f.openingDate} onChange={set('openingDate')} /></Field>
                <Field label="Low stock quantity warning" hint="Shows on dashboard and Low Stock Summary"><input className="input" type="number" value={f.lowStock} onChange={set('lowStock')} placeholder="ex: 10" /></Field>
              </>}
              <Field label="Description" className="span-2"><textarea className="input" rows={3} value={f.description} onChange={set('description')} placeholder="Shown under the item name on invoices" /></Field>
            </div>
          )}
          {tab === 'pricing' && (
            <div className="grid-2">
              <Field label="Sales Price"><PriceInput value={f.salesPrice} onChange={set('salesPrice')} inclusive={f.salesInclusive} onInclusive={set('salesInclusive')} /></Field>
              <Field label="Purchase Price"><PriceInput value={f.purchasePrice} onChange={set('purchasePrice')} inclusive={f.purchaseInclusive} onInclusive={set('purchaseInclusive')} /></Field>
              <Field label="GST Tax Rate (%)"><Select value={f.gstRate} onChange={set('gstRate')} options={gstOptions} /></Field>
              <Field label="Discount on Sales Price" hint="Applied automatically when the item is billed"><div className="input-group"><input className="input" type="number" value={f.discountPct} onChange={set('discountPct')} placeholder="ex: 12" /><span className="addon">%</span></div></Field>
              <Field label="MRP"><div className="input-group"><span className="addon">₹</span><input className="input" type="number" value={f.mrp} onChange={set('mrp')} /></div></Field>
              <Field label="Wholesale Price"><div className="input-group"><span className="addon">₹</span><input className="input" type="number" value={f.wholesalePrice} onChange={set('wholesalePrice')} /></div></Field>
            </div>
          )}
          {tab === 'partyPrices' && (
            <div>
              <p className="muted small">A party-specific price overrides the sales price when you bill that party.</p>
              {f.partyPrices.map((pp, i) => (
                <div key={i} className="grid-3 boxed">
                  <Select value={pp.partyId} onChange={updPP(i, 'partyId')} options={customers.map((p) => ({ value: p.id, label: p.name }))} placeholder="Select party" />
                  <input className="input" type="number" placeholder="Price" value={pp.price} onChange={updPP(i, 'price')} />
                  <Btn variant="ghost" icon="trash" onClick={() => setF((s) => ({ ...s, partyPrices: s.partyPrices.filter((_, j) => j !== i) }))}>Remove</Btn>
                </div>
              ))}
              <Btn variant="ghost" icon="plus" onClick={() => setF((s) => ({ ...s, partyPrices: [...s.partyPrices, { partyId: '', price: '' }] }))}>Add party price</Btn>
            </div>
          )}
          {tab === 'custom' && (
            <div className="grid-2">
              <div className="note span-2">Extra details saved on the item record.</div>
              <Field label="Brand"><input className="input" value={f.brand || ''} onChange={set('brand')} /></Field>
              <Field label="Warranty"><input className="input" value={f.warranty || ''} onChange={set('warranty')} placeholder="ex: 2 years" /></Field>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

export function StockAdjust({ item, onClose }) {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [mode, setMode] = useState('add')
  const [qty, setQty] = useState('')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const cur = stockOf(state, item.id)
  const n = Number(qty) || 0
  const after = mode === 'add' ? cur + n : cur - n
  const save = () => {
    if (!n) return
    dispatch({ type: 'item/save', item: { ...item, adjustments: [...(item.adjustments || []), { date, qty: mode === 'add' ? n : -n, note }] } })
    toast('Stock adjusted')
    onClose()
  }
  return (
    <Modal title={`Adjust Stock — ${item.name}`} onClose={onClose} width={480} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn onClick={save} disabled={!n}>Save</Btn>
    </>}>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'add', label: 'Add (+)' }, { value: 'reduce', label: 'Reduce (−)' }]} />
      <div className="grid-2 mt">
        <Field label="Adjust Quantity"><div className="input-group"><input className="input" type="number" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus /><span className="addon">{item.unit}</span></div></Field>
        <Field label="Date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Remarks" className="span-2"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Damaged, stock count correction…" /></Field>
      </div>
      <p className="small">Current stock <strong>{cur} {item.unit}</strong> → after adjustment <strong className={after < 0 ? 'bad-text' : ''}>{after} {item.unit}</strong></p>
    </Modal>
  )
}

/* ---------------- Pickers ---------------- */
export function PartyPicker({ partyType, onPick, onClose }) {
  const { state } = useData()
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const [creating, setCreating] = useState(false)
  const ref = useRef(null)
  const list = useMemo(() => state.parties
    .filter((p) => (partyType ? p.type === partyType : true))
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.phone || '').includes(q)), [state.parties, q, partyType])

  useEffect(() => {
    const on = (e) => !creating && !ref.current?.contains(e.target) && onClose()
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [onClose, creating])

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
    if (e.key === 'Enter' && list[hi]) onPick(list[hi].id)
    if (e.key === 'Escape') onClose()
  }
  return (
    <div className="picker" ref={ref}>
      <input className="input" autoFocus value={q} onChange={(e) => { setQ(e.target.value); setHi(0) }} onKeyDown={onKey} placeholder="Search party by name or number" />
      <div className="picker-head"><span>Party Name</span><span>Balance</span></div>
      <div className="picker-list">
        {list.map((p, i) => {
          const b = partyBalance(state, p.id)
          return (
            <button key={p.id} type="button" className={`picker-row ${i === hi ? 'hi' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => onPick(p.id)}>
              <span>{p.name}</span>
              <span className={b > 0 ? 'ok-text' : b < 0 ? 'bad-text' : ''}>{money(Math.abs(b))}</span>
            </button>
          )
        })}
        {list.length === 0 && <p className="muted small pad">No party matches “{q}”.</p>}
      </div>
      <button type="button" className="picker-create" onClick={() => setCreating(true)}>+ Create Party</button>
      {creating && <PartyForm defaultType={partyType || 'customer'} onClose={() => setCreating(false)} />}
    </div>
  )
}

export function ItemPicker({ purchase, onAdd, onClose }) {
  const { state } = useData()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [qty, setQty] = useState({})
  const [creating, setCreating] = useState(false)
  const cats = [...new Set(state.items.map((i) => i.category).filter(Boolean))]
  const list = state.items
    .filter((i) => !cat || i.category === cat)
    .filter((i) => !q || [i.name, i.code, i.hsn, i.category].some((x) => (x || '').toLowerCase().includes(q.toLowerCase())))
  const picked = Object.entries(qty).filter(([, n]) => n > 0)
  const price = (i) => (purchase ? i.purchasePrice : i.salesPrice)
  const total = picked.reduce((s, [id, n]) => {
    const it = state.items.find((x) => x.id === id)
    return s + n * price(it) * (1 + it.gstRate / 100)
  }, 0)
  const add = () => picked.length && onAdd(picked.map(([itemId, n]) => ({ itemId, qty: n })))
  useEffect(() => {
    const on = (e) => { if (e.key === 'F7') { e.preventDefault(); add() } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })
  const setN = (id, n) => setQty((s) => ({ ...s, [id]: Math.max(0, n) }))

  return (
    <Modal title="Add Items to Bill" onClose={onClose} width={980} footer={<>
      <span className="muted small">Search, set quantities, then <kbd>F7</kbd> to add</span>
      <span className="spacer" />
      <Btn variant="ghost" onClick={onClose}>Cancel [Esc]</Btn>
      <Btn disabled={!picked.length} onClick={add}>Add to Bill [F7]</Btn>
    </>}>
      <div className="toolbar">
        <div className="search grow"><Icon name="search" size={16} /><input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by item / HSN code / SKU / category" /></div>
        <Select value={cat} onChange={setCat} options={cats} placeholder="Select Category" />
        <Btn icon="plus" onClick={() => setCreating(true)}>Create New Item</Btn>
      </div>
      <div className="table-wrap tall">
        <table className="table">
          <thead><tr><th>Item Name</th><th>Item Code</th><th className="num">Stock</th><th className="num">Sales Price</th><th className="num">Purchase Price</th><th className="qty-col">Quantity</th></tr></thead>
          <tbody>
            {list.map((it) => {
              const st = stockOf(state, it.id)
              const n = qty[it.id] || 0
              return (
                <tr key={it.id} className={n ? 'row-picked' : ''}>
                  <td><strong>{it.name}</strong></td>
                  <td>{it.code || '-'}</td>
                  <td className={`num ${st != null && st <= 0 ? 'bad-text' : ''}`}>{st == null ? '-' : `${st} ${it.unit}`}</td>
                  <td className="num">{money(it.salesPrice)}</td>
                  <td className="num">{it.purchasePrice ? money(it.purchasePrice) : '-'}</td>
                  <td className="qty-col">
                    {n === 0
                      ? <button type="button" className="add-chip" onClick={() => setN(it.id, 1)}>+ Add</button>
                      : <div className="stepper">
                          <button type="button" onClick={() => setN(it.id, n - 1)} aria-label="Less">−</button>
                          <input value={n} onChange={(e) => setN(it.id, Number(e.target.value) || 0)} aria-label="Quantity" />
                          <button type="button" onClick={() => setN(it.id, n + 1)} aria-label="More">+</button>
                        </div>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="picker-sum"><span>{picked.length} item(s) selected</span><strong>{money(total)}</strong></div>
      {creating && <ItemForm onClose={() => setCreating(false)} />}
    </Modal>
  )
}
