// Keyboard-first counter billing with held bills (multiple tabs).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, Select, Modal, Field, useToast } from '../components/ui'
import { ItemForm } from '../components/forms'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { PAY_MODES } from '../lib/constants'
import { calcTotals, isInterState, stockOf } from '../lib/calc'
import { money, today, r2 } from '../lib/format'

const newBill = (id) => ({ id, lines: [], discount: { type: 'pct', value: 0 }, charges: [], partyId: '', received: '', mode: 'Cash', sel: -1 })

export default function Pos() {
  const { state, dispatch } = useData()
  const { go } = useRouter()
  const toast = useToast()
  const [bills, setBills] = useState([newBill(1)])
  const [activeId, setActiveId] = useState(1)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [hi, setHi] = useState(0)
  const [dropOpen, setDropOpen] = useState(true)
  const [edit, setEdit] = useState(null)
  const [newItem, setNewItem] = useState(false)
  const [val, setVal] = useState('')
  const searchRef = useRef(null)
  const recvRef = useRef(null)
  const bill = bills.find((b) => b.id === activeId)

  const update = useCallback((x) => setBills((bs) => bs.map((b) => (b.id === activeId ? { ...b, ...(typeof x === 'function' ? x(b) : x) } : b))), [activeId])
  const t = useMemo(() => calcTotals({ ...bill, autoRound: true }, isInterState(state, bill.partyId)), [bill, state])
  const cats = [...new Set(state.items.map((i) => i.category).filter(Boolean))]
  const results = state.items.filter((i) => (!cat || i.category === cat) && (!q || [i.name, i.code, i.hsn].some((x) => (x || '').toLowerCase().includes(q.toLowerCase())))).slice(0, 8)

  const addItem = useCallback((it) => {
    update((b) => {
      const i = b.lines.findIndex((l) => l.itemId === it.id)
      if (i > -1) return { lines: b.lines.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l)), sel: i }
      return { lines: [...b.lines, { itemId: it.id, name: it.name, hsn: it.hsn, unit: it.unit, gstRate: it.gstRate, qty: 1, price: it.salesPrice, discount: Number(it.discountPct) || 0, discountType: 'pct' }], sel: b.lines.length }
    })
    const st = stockOf(state, it.id)
    if (st != null && st <= 0) toast(`${it.name} is out of stock`, 'bad')
    setQ(''); setHi(0); setDropOpen(false)
    searchRef.current?.focus()
  }, [update, state, toast])

  const saveBill = useCallback((andPrint) => {
    if (!bill.lines.length) { toast('Add items first', 'bad'); return }
    const recv = bill.received === '' ? t.total : Number(bill.received) || 0
    if (!bill.partyId && recv < t.total - 0.5) { toast('Add a customer to bill on credit', 'bad'); return }
    dispatch({
      type: 'voucher/save',
      voucher: { type: 'sales_invoice', date: today(), dueDate: null, partyId: bill.partyId || null, lines: bill.lines, charges: bill.charges, discount: bill.discount, tcs: false, tcsRate: 0, autoRound: true, notes: 'POS bill', terms: '', source: 'pos', linkedId: null },
      received: Math.min(recv, t.total), mode: bill.mode, accountId: bill.mode === 'Cash' ? 'cash' : state.accounts.find((a) => a.kind === 'bank')?.id || 'cash',
    })
    toast(`Bill saved. Change to return: ${money(Math.max(0, r2(recv - t.total)))}`)
    if (andPrint) setTimeout(() => go('voucher-view', { id: 'last' }), 0)
    setBills((bs) => {
      const rest = bs.filter((b) => b.id !== activeId)
      const fresh = newBill(Math.max(0, ...bs.map((b) => b.id)) + 1)
      setActiveId(rest[0]?.id || fresh.id)
      return rest.length ? rest : [fresh]
    })
  }, [bill, t.total, dispatch, toast, state.accounts, activeId, go])

  const holdNew = useCallback(() => {
    const id = Math.max(...bills.map((b) => b.id)) + 1
    setBills((bs) => [...bs, newBill(id)])
    setActiveId(id)
    setTimeout(() => searchRef.current?.focus(), 0)
  }, [bills])

  const openEdit = useCallback((k) => {
    if (['price', 'qty', 'discount'].includes(k) && bill.sel < 0) { toast('Select an item row first', 'info'); return }
    const l = bill.lines[bill.sel]
    setVal(k === 'price' ? l.price : k === 'qty' ? l.qty : k === 'discount' ? l.discount : k === 'billDiscount' ? bill.discount.value : '')
    setEdit(k)
  }, [bill, toast])
  const applyEdit = () => {
    const n = Number(val) || 0
    if (edit === 'billDiscount') update({ discount: { type: 'pct', value: n } })
    else if (edit === 'charge') update((b) => ({ charges: [...b.charges, { label: 'Additional Charge', amount: n, gstRate: 0 }] }))
    else update((b) => ({ lines: b.lines.map((l, i) => (i === b.sel ? { ...l, [edit]: n } : l)) }))
    setEdit(null)
  }
  const removeSel = () => bill.sel > -1 && update((b) => ({ lines: b.lines.filter((_, i) => i !== b.sel), sel: -1 }))

  useEffect(() => {
    const on = (e) => {
      if (edit || newItem) return
      const k = e.key
      const mod = e.ctrlKey || e.metaKey
      const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)
      if (k === 'F1') { e.preventDefault(); searchRef.current?.focus() }
      else if (k === 'F2') { e.preventDefault(); openEdit('billDiscount') }
      else if (k === 'F3') { e.preventDefault(); openEdit('charge') }
      else if (k === 'F4') { e.preventDefault(); recvRef.current?.focus() }
      else if (k === 'F5') { e.preventDefault(); document.getElementById('pos-cust')?.focus() }
      else if (k === 'F6') { e.preventDefault(); saveBill(true) }
      else if (k === 'F7') { e.preventDefault(); saveBill(false) }
      else if (mod && k.toLowerCase() === 'b') { e.preventDefault(); holdNew() }
      else if (mod && k.toLowerCase() === 'q') { e.preventDefault(); go('dashboard') }
      else if (mod && k.toLowerCase() === 'i') { e.preventDefault(); setNewItem(true) }
      else if (mod && /^[1-9]$/.test(k)) { const b = bills[Number(k) - 1]; if (b) { e.preventDefault(); setActiveId(b.id) } }
      else if (!typing && k.toLowerCase() === 'p') openEdit('price')
      else if (!typing && k.toLowerCase() === 'q') openEdit('qty')
      else if (!typing && k.toLowerCase() === 'd') openEdit('discount')
      else if (!typing && k === 'Delete') removeSel()
      else if (!typing && k === 'ArrowDown') update((b) => ({ sel: Math.min(b.sel + 1, b.lines.length - 1) }))
      else if (!typing && k === 'ArrowUp') update((b) => ({ sel: Math.max(b.sel - 1, 0) }))
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
    if (e.key === 'Enter') {
      const exact = state.items.find((i) => (i.code || '').toLowerCase() === q.trim().toLowerCase())
      if (exact) addItem(exact)
      else if (results[hi]) addItem(results[hi])
    }
    if (e.key === 'Escape') { setDropOpen(false); e.currentTarget.blur() }
  }
  const recv = bill.received === '' ? t.total : Number(bill.received) || 0

  return (
    <div className="pos">
      <header className="pos-bar">
        <Btn variant="outline" icon="arrowLeft" onClick={() => go('dashboard')}>Exit POS <kbd>Ctrl+Q</kbd></Btn>
        <h1>POS Billing</h1>
        <span className="spacer" />
        <Btn variant="ghost" icon="settings" onClick={() => go('settings-print')}>Settings</Btn>
      </header>
      <div className="pos-tabs">
        {bills.map((b, i) => (
          <button key={b.id} type="button" className={`pos-tab ${b.id === activeId ? 'on' : ''}`} onClick={() => setActiveId(b.id)}>
            Billing Screen {b.id} <kbd>Ctrl+{i + 1}</kbd>
            {bills.length > 1 && (
              <span role="button" tabIndex={0} aria-label="Close bill" className="pos-x" onClick={(e) => {
                e.stopPropagation()
                const rest = bills.filter((x) => x.id !== b.id)
                setBills(rest)
                if (activeId === b.id) setActiveId(rest[0].id)
              }}>×</span>
            )}
          </button>
        ))}
        <button type="button" className="pos-tab add" onClick={holdNew}>+ Hold Bill & Create Another <kbd>Ctrl+B</kbd></button>
      </div>
      <div className="pos-body">
        <section className="pos-left">
          <div className="pos-actions">
            <Btn variant="outline" onClick={() => setNewItem(true)}>+ New Item <kbd>Ctrl+I</kbd></Btn>
            <Btn variant="outline" onClick={() => openEdit('price')}>Change Price <kbd>P</kbd></Btn>
            <Btn variant="outline" onClick={() => openEdit('qty')}>Change QTY <kbd>Q</kbd></Btn>
            <Btn variant="outline" onClick={() => openEdit('discount')}>Change Discount <kbd>D</kbd></Btn>
            <Btn variant="outline" className="danger-outline" onClick={removeSel}>Delete Item <kbd>DEL</kbd></Btn>
          </div>
          <div className="pos-search">
            <Select value={cat} onChange={setCat} options={cats} placeholder="Category" />
            <div className="search grow">
              <Icon name="search" size={16} />
              <input ref={searchRef} className="input" autoFocus value={q} onFocus={() => setDropOpen(true)} onChange={(e) => { setQ(e.target.value); setHi(0); setDropOpen(true) }} onKeyDown={onSearchKey} placeholder="Search by item / HSN / code or scan barcode" />
              <kbd>F1</kbd>
            </div>
            {dropOpen && (q || !bill.lines.length) && (
              <div className="pos-drop">
                <div className="picker-head"><span>Item Name</span><button type="button" className="link" onClick={() => setDropOpen(false)}>Esc ✕</button></div>
                {results.map((it, i) => (
                  <button key={it.id} type="button" className={`pos-res ${i === hi ? 'hi' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => addItem(it)}>
                    <span><strong>{it.name}</strong><span className="muted tiny">PP: {money(it.purchasePrice)} · Stock: {stockOf(state, it.id) ?? '—'}</span></span>
                    <span>{money(it.salesPrice)}<span className="muted tiny">/{it.unit}</span></span>
                  </button>
                ))}
                <button type="button" className="picker-create" onClick={() => setNewItem(true)}>+ Create Item</button>
              </div>
            )}
          </div>
          <div className="table-wrap pos-table" onClick={() => setDropOpen(false)}>
            <table className="table">
              <thead><tr><th>No</th><th>Items</th><th>Item Code</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Disc %</th><th className="num">Amount</th></tr></thead>
              <tbody>{t.lines.map((l, i) => (
                <tr key={i} className={`clickable ${bill.sel === i ? 'row-picked' : ''}`} onClick={() => update({ sel: i })}>
                  <td>{i + 1}</td><td>{l.name}</td><td>{state.items.find((x) => x.id === l.itemId)?.code}</td>
                  <td className="num">{l.qty} {l.unit}</td><td className="num">{money(l.price)}</td><td className="num">{l.discount || '-'}</td><td className="num">{money(l.amount)}</td>
                </tr>
              ))}</tbody>
            </table>
            {!t.lines.length && (
              <div className="empty"><Icon name="barcode" size={34} stroke={1.3} /><p className="empty-title">Add items by searching their name or code, or scan the barcode</p></div>
            )}
          </div>
        </section>
        <aside className="pos-right">
          <div className="pos-mini">
            <Btn variant="outline" onClick={() => openEdit('billDiscount')}>Add Discount <kbd>F2</kbd></Btn>
            <Btn variant="outline" onClick={() => openEdit('charge')}>Add Additional Charge <kbd>F3</kbd></Btn>
          </div>
          <div className="card">
            <h3>Bill details</h3>
            <div className="sum-row"><span>Sub Total</span><span>{money(t.taxable)}</span></div>
            <div className="sum-row"><span>Tax</span><span>{money(t.tax)}</span></div>
            {t.billDiscount > 0 && <div className="sum-row"><span>Discount ({bill.discount.value}%)</span><span>- {money(t.billDiscount)}</span></div>}
            {t.charges.length > 0 && <div className="sum-row"><span>Additional charges</span><span>{money(t.charges.reduce((s, c) => s + c.total, 0))}</span></div>}
            {t.roundOff !== 0 && <div className="sum-row muted"><span>Round off</span><span>{t.roundOff.toFixed(2)}</span></div>}
            <div className="sum-row grand"><span>Total Amount</span><span>{money(t.total)}</span></div>
          </div>
          <div className="card">
            <h3>Received Amount <kbd>F4</kbd></h3>
            <div className="input-group">
              <span className="addon">₹</span>
              <input ref={recvRef} className="input" type="number" value={bill.received} placeholder={String(t.total)} onChange={(e) => update({ received: e.target.value })} />
              <select className="input addon-select" value={bill.mode} onChange={(e) => update({ mode: e.target.value })}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select>
            </div>
            {recv > t.total && <p className="ok-text small">Return change {money(r2(recv - t.total))}</p>}
            {recv < t.total && <p className="bad-text small">Balance due {money(r2(t.total - recv))}{!bill.partyId && ' — add a customer to bill on credit'}</p>}
          </div>
          <div className="card">
            <h3>Customer Details <kbd>F5</kbd></h3>
            <Select id="pos-cust" value={bill.partyId} onChange={(x) => update({ partyId: x })} placeholder="Cash Sale (walk-in)"
              options={state.parties.filter((p) => p.type === 'customer').map((p) => ({ value: p.id, label: `${p.name}${p.phone ? ` · ${p.phone}` : ''}` }))} />
          </div>
          <div className="pos-save">
            <Btn variant="secondary" onClick={() => saveBill(true)}>Save & Print <kbd>F6</kbd></Btn>
            <Btn onClick={() => saveBill(false)}>Save Bill <kbd>F7</kbd></Btn>
          </div>
        </aside>
      </div>
      {edit && (
        <Modal title={{ price: 'Change Price', qty: 'Change Quantity', discount: 'Change Discount %', billDiscount: 'Bill Discount %', charge: 'Additional Charge (₹)' }[edit]} onClose={() => setEdit(null)} width={360} footer={<Btn onClick={applyEdit}>Apply</Btn>}>
          <Field label={edit === 'charge' ? 'Amount' : 'Value'}><input className="input" type="number" autoFocus value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyEdit()} /></Field>
        </Modal>
      )}
      {newItem && <ItemForm onClose={() => setNewItem(false)} />}
    </div>
  )
}
