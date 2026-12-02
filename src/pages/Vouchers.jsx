import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, IconBtn, Stat, Badge, PageHead, Select, Search, SortTh, Menu, RowMenu, Empty, Confirm, Modal, Field, DateRange, makeRange, Segmented, Toggle, useToast, copyText } from '../components/ui'
import { PartyPicker, ItemPicker } from '../components/forms'
import InvoiceDoc from '../components/InvoiceDoc'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { DOCS, PAYMENTS, GST_RATES, PAY_MODES, INVOICE_THEMES, typeFromPage, pageFromType } from '../lib/constants'
import { totalsOf, calcTotals, isInterState, paidAgainst, docStatus, dueInfo, partyName, partyBalance, inRange, lastPriceFor } from '../lib/calc'
import { money, fmtDate, today, addDays, r2 } from '../lib/format'

const isLinkType = (t) => ['sales_return', 'credit_note', 'purchase_return', 'debit_note'].includes(t)

/* ------------------------------------------------------------------ */
export function VoucherList() {
  const { state, dispatch } = useData()
  const { route, go } = useRouter()
  const toast = useToast()
  const type = typeFromPage(route.page)
  const d = DOCS[type]
  const [q, setQ] = useState('')
  const [range, setRange] = useState(makeRange('year'))
  const [stat, setStat] = useState('total')
  const [openFilter, setOpenFilter] = useState('')
  const [sort, setSort] = useState({ k: 'date', dir: 'desc' })
  const [confirm, setConfirm] = useState(null)
  const [showDeleted, setShowDeleted] = useState(false)
  const [sel, setSel] = useState([])

  const all = useMemo(() => state.vouchers.filter((v) => v.type === type && inRange(v.date, range)).map((v) => {
    const t = totalsOf(state, v)
    const paid = paidAgainst(state, v)
    return { v, total: t.total, paid, unpaid: r2(Math.max(0, t.total - paid)), status: docStatus(state, v), due: dueInfo(state, v), party: partyName(state, v.partyId) }
  }), [state, type, range])

  const sums = useMemo(() => {
    const live = all.filter((r) => r.status.key !== 'cancelled')
    return {
      total: live.reduce((s, r) => s + r.total, 0),
      paid: live.reduce((s, r) => s + Math.min(r.paid, r.total), 0),
      unpaid: live.reduce((s, r) => s + r.unpaid, 0),
      cancelled: all.filter((r) => r.status.key === 'cancelled').reduce((s, r) => s + r.total, 0),
    }
  }, [all])

  const rows = useMemo(() => {
    const s = q.toLowerCase()
    return all
      .filter((r) => (stat === 'paid' ? r.status.key === 'paid' : stat === 'unpaid' ? ['unpaid', 'partial'].includes(r.status.key) : stat === 'cancelled' ? r.status.key === 'cancelled' : true))
      .filter((r) => !openFilter || r.status.key === openFilter)
      .filter((r) => !s || r.v.number.toLowerCase().includes(s) || r.party.toLowerCase().includes(s))
      .sort((a, b) => {
        const x = sort.k === 'amount' ? a.total - b.total : a.v.date.localeCompare(b.v.date) || a.v.number.localeCompare(b.v.number, undefined, { numeric: true })
        return sort.dir === 'asc' ? x : -x
      })
  }, [all, q, stat, openFilter, sort])

  const create = () => go('voucher-edit', { type })
  const deleted = state.deleted.filter((v) => v.type === type)
  const actions = (r) => [
    { label: 'Edit', icon: 'edit', disabled: r.status.key === 'cancelled', onClick: () => go('voucher-edit', { id: r.v.id }) },
    { label: 'Duplicate', icon: 'copy', onClick: () => go('voucher-edit', { type, duplicateId: r.v.id }) },
    ...(d.convertTo || []).map((t) => ({
      label: isLinkType(t) ? `Issue ${DOCS[t].label}` : `Convert to ${DOCS[t].label}`,
      icon: 'repeat',
      disabled: r.status.key === 'cancelled' || (d.statusMode === 'open' && r.status.key === 'closed'),
      onClick: () => go('voucher-edit', DOCS[t].linkTo ? { type: t, linkedId: r.v.id } : { type: t, sourceId: r.v.id }),
    })),
    d.statusMode === 'payment' && r.unpaid > 0 && r.status.key !== 'cancelled' && { label: 'Record Payment', icon: 'wallet', onClick: () => go(d.group === 'sales' ? 'payment-in-new' : 'payment-out-new', { partyId: r.v.partyId, voucherId: r.v.id }) },
    '-',
    r.status.key !== 'cancelled' && { label: `Cancel ${d.label}`, icon: 'x', onClick: () => setConfirm({ kind: 'cancel', r }) },
    { label: 'Delete', icon: 'trash', danger: true, onClick: () => setConfirm({ kind: 'delete', r }) },
  ]

  return (
    <div className="page">
      <PageHead title={d.plural}>
        <Menu trigger={<Btn variant="outline" icon="chart">Reports</Btn>} items={[
          { label: d.group === 'sales' ? 'Sales Summary' : 'Purchase Summary', onClick: () => go('reports-view', { key: d.group === 'sales' ? 'sales_summary' : 'purchase_summary' }) },
          { label: d.group === 'sales' ? 'GSTR-1 (Sales)' : 'GSTR-2 (Purchase)', onClick: () => go('reports-view', { key: d.group === 'sales' ? 'gstr1' : 'gstr2' }) },
          { label: 'Daybook', onClick: () => go('reports-view', { key: 'daybook' }) },
        ]} />
        <Btn variant="ghost" icon="trash" onClick={() => setShowDeleted(true)}>Recently deleted {deleted.length ? `(${deleted.length})` : ''}</Btn>
      </PageHead>
      {d.stats && (
        <div className={`stats-${d.stats.length}`}>
          <Stat icon="file" label={type === 'sales_invoice' ? 'Total Sales' : 'Total Purchases'} value={money(sums.total)} active={stat === 'total'} onClick={() => setStat('total')} />
          <Stat tone="ok" icon="check" label="Paid" value={money(sums.paid)} active={stat === 'paid'} onClick={() => setStat('paid')} />
          <Stat tone="bad" icon="wallet" label="Unpaid" value={money(sums.unpaid)} active={stat === 'unpaid'} onClick={() => setStat('unpaid')} />
          {d.stats.includes('cancelled') && <Stat icon="x" label="Cancelled" value={sums.cancelled ? money(sums.cancelled) : '–'} active={stat === 'cancelled'} onClick={() => setStat('cancelled')} />}
        </div>
      )}
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder={`Search ${d.numberLabel.toLowerCase()} or party`} />
        <DateRange value={range} onChange={setRange} />
        {d.statusMode === 'open' && <Select value={openFilter} onChange={setOpenFilter} placeholder="Show all" options={[{ value: 'open', label: 'Show Open' }, { value: 'closed', label: 'Show Closed' }]} />}
        <span className="spacer" />
        <Menu trigger={<Btn variant="outline">Bulk Actions ▾</Btn>} items={[
          { label: `Print (${sel.length})`, icon: 'printer', disabled: !sel.length, onClick: () => toast('Open each document and use Print — bulk PDF is coming soon', 'info') },
          { label: 'Export to Excel (CSV)', icon: 'file', onClick: () => {
            const csv = ['Date,Number,Party,Amount,Status', ...rows.map((r) => [r.v.date, r.v.number, `"${r.party}"`, r.total, r.status.label].join(','))].join('\n')
            copyText(csv, toast, 'Copied as CSV — paste into Excel')
          } },
        ]} />
        <Btn icon="plus" onClick={create}>Create {d.label}</Btn>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr>
            <th className="chk"><input type="checkbox" aria-label="Select all" checked={sel.length > 0 && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.v.id) : [])} /></th>
            <SortTh label="Date" k="date" sort={sort} setSort={setSort} />
            <th>{d.numberLabel}</th><th>Party Name</th>
            {d.due && <th>{d.statusMode === 'payment' ? 'Due In' : d.dueLabel || 'Due In'}</th>}
            {d.linkTo && <th>Against</th>}
            <SortTh label="Amount" k="amount" sort={sort} setSort={setSort} className="num" />
            {d.statusMode !== 'none' && <th>Status</th>}
            <th />
          </tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.v.id} className={`clickable ${r.status.key === 'cancelled' ? 'row-muted' : ''}`} onClick={() => go('voucher-view', { id: r.v.id, from: route.page })}>
              <td className="chk" onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" aria-label={`Select ${r.v.number}`} checked={sel.includes(r.v.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, r.v.id] : s.filter((x) => x !== r.v.id)))} />
              </td>
              <td>{fmtDate(r.v.date)}</td>
              <td>{r.v.number}</td>
              <td>{r.party}</td>
              {d.due && <td className={r.due?.overdue ? 'bad-text' : ''}>{r.due ? r.due.text : '-'}</td>}
              {d.linkTo && <td>{state.vouchers.find((x) => x.id === r.v.linkedId)?.number || '-'}</td>}
              <td className="num">{money(r.total)}{d.statusMode === 'payment' && r.unpaid > 0 && r.paid > 0 && <div className="muted tiny">({money(r.unpaid)} unpaid)</div>}</td>
              {d.statusMode !== 'none' && <td><Badge status={r.status.key}>{r.status.label}</Badge></td>}
              <td onClick={(e) => e.stopPropagation()}><RowMenu items={actions(r)} /></td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <Empty action={<Btn icon="plus" onClick={create}>Create {d.label}</Btn>} />}
      </div></div>

      {confirm && (
        <Confirm danger
          title={confirm.kind === 'cancel' ? `Cancel ${d.label} ${confirm.r.v.number}?` : `Delete ${d.label} ${confirm.r.v.number}?`}
          okLabel={confirm.kind === 'cancel' ? 'Cancel document' : 'Delete'}
          text={confirm.kind === 'cancel' ? 'It stays on record with zero effect on stock, party balance and GST reports.' : 'It moves to Recently deleted, where you can restore it. Linked payments become unsettled advances.'}
          onClose={() => setConfirm(null)}
          onOk={() => { dispatch({ type: confirm.kind === 'cancel' ? 'voucher/cancel' : 'voucher/delete', id: confirm.r.v.id }); toast(confirm.kind === 'cancel' ? 'Cancelled' : 'Deleted') }} />
      )}
      {showDeleted && (
        <Modal title="Recently deleted" onClose={() => setShowDeleted(false)} width={560}>
          {deleted.length === 0 ? <p className="muted">Nothing deleted yet.</p> : (
            <table className="table"><tbody>{deleted.map((v) => (
              <tr key={v.id}>
                <td>{v.number}</td><td>{partyName(state, v.partyId)}</td><td>{fmtDate(v.date)}</td>
                <td><Btn variant="ghost" icon="refresh" onClick={() => { dispatch({ type: 'voucher/restore', id: v.id }); toast('Restored') }}>Restore</Btn></td>
              </tr>
            ))}</tbody></table>
          )}
        </Modal>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
const blankVoucher = (state, type) => ({
  type, number: '', date: today(), dueDate: null, partyId: null, lines: [], charges: [],
  discount: { type: 'pct', value: 0 }, tcs: false, tcsRate: 0.1, autoRound: true, roundOff: 0,
  notes: '', terms: state.settings.terms, originalNo: '', linkedId: null, repeat: false,
})

function lineFromItem(it, qty, partyId, purchase) {
  const pp = it.partyPrices?.find((x) => x.partyId === partyId && Number(x.price))
  return {
    itemId: it.id, name: it.name, hsn: it.hsn, unit: it.unit, gstRate: it.gstRate, description: it.description, qty,
    price: purchase ? it.purchasePrice : pp ? Number(pp.price) : it.salesPrice,
    discount: purchase ? 0 : Number(it.discountPct) || 0, discountType: 'pct',
  }
}

export function VoucherEditor() {
  const { state, dispatch } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const p = route.params
  const existing = p.id ? state.vouchers.find((v) => v.id === p.id) : null
  const type = existing?.type || p.type || 'sales_invoice'
  const d = DOCS[type]
  const purchase = d.group === 'purchases'
  const nextNo = `${state.settings.prefix[type] || ''}${state.settings.numbering[type]}`

  const [v, setV] = useState(() => {
    if (existing) return { ...existing }
    let x = blankVoucher(state, type)
    const srcId = p.sourceId || p.duplicateId || p.linkedId
    const src = srcId && state.vouchers.find((y) => y.id === srcId)
    if (src) {
      x = { ...x, partyId: src.partyId, lines: src.lines.map((l) => ({ ...l })), charges: src.charges.map((c) => ({ ...c })), discount: { ...src.discount }, notes: src.notes }
      if (p.sourceId) x.sourceId = src.id
      if (p.linkedId) x.linkedId = src.id
    }
    if (p.partyId) x.partyId = p.partyId
    if (p.itemId) {
      const it = state.items.find((i) => i.id === p.itemId)
      if (it) x.lines = [lineFromItem(it, 1, x.partyId, purchase)]
    }
    const party = state.parties.find((y) => y.id === x.partyId)
    if (d.due && party?.creditDays) x.dueDate = addDays(x.date, party.creditDays)
    return x
  })
  const [mode, setMode] = useState('edit')
  const [pickParty, setPickParty] = useState(false)
  const [pickItems, setPickItems] = useState(false)
  const [scan, setScan] = useState(null)
  const [received, setReceived] = useState('')
  const [payMode, setPayMode] = useState('Cash')
  const [fullyPaid, setFullyPaid] = useState(false)
  const [showCharges, setShowCharges] = useState(v.charges.length > 0)
  const [showDisc, setShowDisc] = useState(Number(v.discount.value) > 0)
  const [showNotes, setShowNotes] = useState(!!v.notes)
  const [err, setErr] = useState('')
  const [discard, setDiscard] = useState(false)
  const [dirty, setDirty] = useState(false)

  const patch = (x) => { setDirty(true); setV((s) => ({ ...s, ...x })) }
  const party = state.parties.find((x) => x.id === v.partyId)
  const t = useMemo(() => calcTotals(v, isInterState(state, v.partyId)), [v, state])
  const paidNow = fullyPaid ? t.total : Number(received) || 0
  const newBal = party
    ? partyBalance(state, party.id) + (d.ledger || 0) * t.total - (existing ? (d.ledger || 0) * totalsOf(state, existing).total : 0) - (d.payable ? (purchase ? -paidNow : paidNow) : 0)
    : 0
  const overLimit = party?.creditLimit > 0 && !purchase && newBal > party.creditLimit

  const pickPartyId = (id) => {
    const pt = state.parties.find((x) => x.id === id)
    patch({ partyId: id, dueDate: d.due && pt?.creditDays ? addDays(v.date, pt.creditDays) : v.dueDate, linkedId: null })
    setPickParty(false)
  }
  const addItems = (picked) => {
    const lines = [...v.lines]
    for (const x of picked) {
      const it = state.items.find((i) => i.id === x.itemId)
      const i = lines.findIndex((l) => l.itemId === x.itemId)
      if (i > -1) lines[i] = { ...lines[i], qty: Number(lines[i].qty) + x.qty }
      else lines.push(lineFromItem(it, x.qty, v.partyId, purchase))
    }
    patch({ lines })
    setPickItems(false)
  }
  const setLine = (i, x) => patch({ lines: v.lines.map((l, j) => (j === i ? { ...l, ...x } : l)) })
  const setCharge = (i, x) => patch({ charges: v.charges.map((c, j) => (j === i ? { ...c, ...x } : c)) })
  const scanCode = (code) => {
    const it = state.items.find((i) => (i.code || '').toLowerCase() === code.trim().toLowerCase())
    if (!it) { toast(`No item with code “${code}”`, 'bad'); return }
    addItems([{ itemId: it.id, qty: 1 }])
    setScan(null)
    toast(`${it.name} added`)
  }
  const linkable = v.partyId && d.linkTo ? state.vouchers.filter((x) => x.type === d.linkTo && x.partyId === v.partyId && x.status !== 'cancelled') : []

  const save = useCallback((andNew) => {
    if (!v.partyId && type !== 'sales_invoice') { setErr('Select a party'); return }
    if (!v.lines.length) { setErr('Add at least one item'); return }
    if (v.lines.some((l) => !(Number(l.qty) > 0))) { setErr('Every line needs a quantity above 0'); return }
    if (paidNow > t.total + 0.5) { setErr('Amount received is more than the bill total'); return }
    if (!existing && v.number && v.number !== nextNo && state.vouchers.some((x) => x.type === type && x.number === v.number)) { setErr(`${d.label} number ${v.number} is already used`); return }
    const out = { ...v, lines: v.lines.map((l) => ({ ...l, qty: Number(l.qty), price: Number(l.price), discount: Number(l.discount) || 0 })) }
    if (!existing && (!v.number || v.number === nextNo)) delete out.number
    const repeat = out.repeat
    delete out.repeat
    dispatch({ type: 'voucher/save', voucher: out, received: d.payable ? paidNow : 0, mode: payMode, accountId: payMode === 'Cash' ? 'cash' : state.accounts.find((a) => a.kind === 'bank')?.id || 'cash' })
    if (repeat && !existing && v.partyId) {
      dispatch({ type: 'autobill/save', bill: { partyId: v.partyId, itemId: v.lines[0].itemId, qty: v.lines[0].qty, price: v.lines[0].price, frequency: 'Monthly', start: v.date, nextOn: addDays(v.date, 30), active: true, sendSms: true } })
    }
    toast(`${d.label} ${existing ? 'updated' : 'saved'}`)
    if (andNew) {
      setV(blankVoucher(state, type)); setReceived(''); setFullyPaid(false); setDirty(false); setErr('')
    } else go(pageFromType(type))
  }, [v, type, paidNow, t.total, existing, nextNo, state, dispatch, d, payMode, toast, go])

  useEffect(() => {
    const on = (e) => {
      if (pickItems) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false) }
      if (e.altKey && e.key.toLowerCase() === 'i') { e.preventDefault(); setPickItems(true) }
      if (e.altKey && e.key.toLowerCase() === 'p') { e.preventDefault(); setMode((m) => (m === 'edit' ? 'preview' : 'edit')) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [save, pickItems])

  const exit = () => (dirty ? setDiscard(true) : back(pageFromType(type)))
  const previewDoc = { ...v, number: v.number || existing?.number || nextNo, _paid: paidNow, _partyBal: party ? newBal : null }

  return (
    <div className="editor">
      <header className="editor-bar">
        <Btn variant="outline" icon="arrowLeft" onClick={exit}>Exit</Btn>
        <h1>{existing ? `Edit ${d.label}` : `Create ${d.label}`}</h1>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'edit', label: 'Edit Mode' }, { value: 'preview', label: 'Preview Mode' }]} />
        <span className="spacer" />
        <IconBtn icon="settings" label="Invoice settings" onClick={() => go('settings-invoice')} />
        {!existing && <Btn variant="secondary" onClick={() => save(true)}>Save & New</Btn>}
        <Btn onClick={() => save(false)}>Save <kbd>Ctrl+S</kbd></Btn>
      </header>
      {err && <div className="alert-bad editor-alert" role="alert">{err} <button type="button" className="link" onClick={() => setErr('')}>Dismiss</button></div>}
      {overLimit && <div className="alert-warn editor-alert">This bill takes {party.name} to {money(newBal)}, above their credit limit of {money(party.creditLimit)}.</div>}

      {mode === 'preview' ? (
        <div className="preview-wrap"><InvoiceDoc state={state} voucher={previewDoc} totals={t} /></div>
      ) : (
        <div className="editor-body">
          <section className="ed-card ed-party">
            <div className="ed-card-head"><span>{purchase ? 'Bill From' : 'Bill To'}</span></div>
            <div className="ed-party-body">
              {party ? (
                <div className="party-box">
                  <div className="row-between"><strong>{party.name}</strong><button type="button" className="link" onClick={() => setPickParty(true)}>Change</button></div>
                  <p className="muted small">{[party.address, party.city, party.state].filter(Boolean).join(', ')}</p>
                  {party.gstin && <p className="small">GSTIN: {party.gstin}</p>}
                  <p className="small">{isInterState(state, party.id) ? 'Inter-state supply → IGST' : 'Intra-state supply → CGST + SGST'}</p>
                  {party.shipping?.length > 0 && (
                    <Field label="Ship To">
                      <Select value={v.shipTo?.label || ''} onChange={(x) => patch({ shipTo: party.shipping.find((s) => s.label === x) || null })} options={party.shipping.map((s) => s.label)} placeholder="Same as billing" />
                    </Field>
                  )}
                </div>
              ) : (
                <button type="button" className="dashed-box" onClick={() => setPickParty(true)}>
                  + Add Party{type === 'sales_invoice' && <span className="muted small">or leave empty for a cash sale</span>}
                </button>
              )}
              {pickParty && <PartyPicker partyType={d.partyType} onPick={pickPartyId} onClose={() => setPickParty(false)} />}
            </div>
          </section>

          <section className="ed-card ed-meta">
            <div className="ed-card-head">
              <span>{d.label} Details</span>
              {type === 'sales_invoice' && !existing && <Toggle checked={v.repeat} onChange={(x) => patch({ repeat: x })} label="Repeat monthly" />}
            </div>
            <div className="grid-2 pad">
              <Field label={`${d.label} No.`}><input className="input" value={v.number || (existing ? existing.number : nextNo)} onChange={(e) => patch({ number: e.target.value })} disabled={!!existing} /></Field>
              <Field label={`${d.label} Date`}><input className="input" type="date" value={v.date} onChange={(e) => patch({ date: e.target.value })} /></Field>
              {d.due && (v.dueDate !== null ? (
                <Field label={d.dueLabel || 'Due Date'}>
                  <div className="input-group">
                    <input className="input" type="date" value={v.dueDate} onChange={(e) => patch({ dueDate: e.target.value })} />
                    <button type="button" className="addon-btn" onClick={() => patch({ dueDate: null })} aria-label="Remove due date"><Icon name="x" size={14} /></button>
                  </div>
                </Field>
              ) : (
                <button type="button" className="dashed-box slim" onClick={() => patch({ dueDate: addDays(v.date, party?.creditDays || 30) })}>+ Add {d.dueLabel || 'Due Date'}</button>
              ))}
              {d.originalNo && <Field label="Supplier Invoice No."><input className="input" value={v.originalNo} onChange={(e) => patch({ originalNo: e.target.value })} placeholder="As printed on the bill" /></Field>}
              {d.linkTo && (
                <Field label={`Link to ${DOCS[d.linkTo].label}`}>
                  <Select value={v.linkedId || ''} placeholder={v.partyId ? 'Select invoice (optional)' : 'Select party first'}
                    onChange={(id) => {
                      const src = state.vouchers.find((x) => x.id === id)
                      patch({ linkedId: id || null, lines: src && !v.lines.length ? src.lines.map((l) => ({ ...l })) : v.lines })
                    }}
                    options={linkable.map((x) => ({ value: x.id, label: `${x.number} · ${fmtDate(x.date)} · ${money(totalsOf(state, x).total)}` }))} />
                </Field>
              )}
            </div>
          </section>

          <section className="ed-card ed-items">
            <div className="table-wrap">
              <table className="table ed-table">
                <thead><tr><th>No</th><th className="w-item">Items / Services</th><th>HSN/SAC</th><th className="num">Qty</th><th className="num">Price/Item (₹)</th><th className="num">Discount</th><th className="num">Tax</th><th className="num">Amount (₹)</th><th /></tr></thead>
                <tbody>{t.lines.map((l, i) => {
                  const last = party && state.settings.priceHistory ? lastPriceFor(state, { type, partyId: v.partyId, itemId: l.itemId, excludeId: v.id }) : null
                  return (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td className="w-item">
                        <strong>{l.name}</strong>
                        {last && <div className="muted tiny">Last billed {money(last.price)} on {fmtDate(last.date)}</div>}
                        <input className="input ghost tiny" value={l.description || ''} onChange={(e) => setLine(i, { description: e.target.value })} placeholder="Add description" />
                      </td>
                      <td><input className="input cell" value={l.hsn || ''} onChange={(e) => setLine(i, { hsn: e.target.value })} /></td>
                      <td className="num"><div className="input-group cell"><input className="input cell num" type="number" min="0" step="any" value={v.lines[i].qty} onChange={(e) => setLine(i, { qty: e.target.value })} /><span className="addon">{l.unit}</span></div></td>
                      <td className="num"><input className="input cell num" type="number" step="any" value={v.lines[i].price} onChange={(e) => setLine(i, { price: e.target.value })} /></td>
                      <td className="num">
                        <div className="input-group cell">
                          <input className="input cell num" type="number" step="any" value={v.lines[i].discount} onChange={(e) => setLine(i, { discount: e.target.value })} />
                          <select className="input addon-select" value={l.discountType} onChange={(e) => setLine(i, { discountType: e.target.value })}><option value="pct">%</option><option value="amt">₹</option></select>
                        </div>
                        {l.discount > 0 && <div className="muted tiny">{money(l.discount)}</div>}
                      </td>
                      <td className="num">
                        <select className="input cell" value={l.gstRate} onChange={(e) => setLine(i, { gstRate: Number(e.target.value) })}>
                          {GST_RATES.map((r) => <option key={r} value={r}>{r ? `GST ${r}%` : 'None'}</option>)}
                        </select>
                        <div className="muted tiny">{money(l.tax)}</div>
                      </td>
                      <td className="num"><strong>{money(l.amount)}</strong></td>
                      <td><IconBtn icon="trash" label="Remove line" onClick={() => patch({ lines: v.lines.filter((_, j) => j !== i) })} /></td>
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
            <div className="add-row">
              <button type="button" className="dashed-box grow" onClick={() => setPickItems(true)}>+ Add Item <span className="muted small">Alt+I</span></button>
              <Btn variant="outline" icon="barcode" onClick={() => setScan('')}>Scan Barcode</Btn>
            </div>
            <div className="subtotal">
              <span>Subtotal</span><span>Qty {t.qty}</span><span>Discount {money(t.lineDiscount)}</span><span>Tax {money(t.tax)}</span>
              <strong>{money(t.lines.reduce((s, l) => s + l.amount, 0))}</strong>
            </div>
          </section>

          <section className="ed-card ed-left">
            {showNotes
              ? <Field label="Notes"><textarea className="input" rows={2} value={v.notes} onChange={(e) => patch({ notes: e.target.value })} /></Field>
              : <button type="button" className="link" onClick={() => setShowNotes(true)}>+ Add Notes</button>}
            <Field label="Terms & Conditions"><textarea className="input" rows={3} value={v.terms ?? ''} onChange={(e) => patch({ terms: e.target.value })} /></Field>
            {!purchase && (
              <div className="bank-box">
                <div>
                  <span className="field-label">Bank Details</span>
                  <p className="small">A/c {state.business.bank.accountNo || '-'} · IFSC {state.business.bank.ifsc || '-'}</p>
                  <p className="small muted">{state.business.bank.bankName} · {state.business.bank.holder}</p>
                </div>
                <div className="muted small">UPI QR prints with<br />{state.business.upi || 'no UPI set'}</div>
              </div>
            )}
          </section>

          <section className="ed-card ed-right">
            {showCharges ? (
              <div className="charges">
                {v.charges.map((c, i) => (
                  <div key={i} className="charge-row">
                    <input className="input" value={c.label} onChange={(e) => setCharge(i, { label: e.target.value })} placeholder="Delivery / packing charges" />
                    <input className="input num" type="number" value={c.amount} onChange={(e) => setCharge(i, { amount: e.target.value })} placeholder="₹" />
                    <select className="input" value={c.gstRate} onChange={(e) => setCharge(i, { gstRate: Number(e.target.value) })}>
                      {GST_RATES.map((r) => <option key={r} value={r}>{r ? `${r}%` : 'No tax'}</option>)}
                    </select>
                    <IconBtn icon="x" label="Remove charge" onClick={() => patch({ charges: v.charges.filter((_, j) => j !== i) })} />
                  </div>
                ))}
                <button type="button" className="link" onClick={() => patch({ charges: [...v.charges, { label: '', amount: '', gstRate: 18 }] })}>+ Add another charge</button>
              </div>
            ) : (
              <button type="button" className="link" onClick={() => { setShowCharges(true); patch({ charges: [{ label: 'Delivery Charges', amount: '', gstRate: 18 }] }) }}>+ Add Additional Charges</button>
            )}
            <div className="sum-row"><span>Taxable Amount</span><span>{money(t.taxable)}</span></div>
            {t.split.filter((x) => x.rate).map((x) => t.interState
              ? <div key={x.rate} className="sum-row muted"><span>IGST @{x.rate}%</span><span>{money(x.igst)}</span></div>
              : <div key={x.rate} className="sum-row muted"><span>CGST + SGST @{x.rate}%</span><span>{money(x.cgst + x.sgst)}</span></div>)}
            {showDisc ? (
              <div className="sum-row">
                <span>Discount (after tax)</span>
                <div className="input-group w-160">
                  <input className="input num" type="number" value={v.discount.value} onChange={(e) => patch({ discount: { ...v.discount, value: e.target.value } })} />
                  <select className="input addon-select" value={v.discount.type} onChange={(e) => patch({ discount: { ...v.discount, type: e.target.value } })}><option value="pct">%</option><option value="amt">₹</option></select>
                </div>
              </div>
            ) : <button type="button" className="link" onClick={() => setShowDisc(true)}>+ Add Discount</button>}
            {t.billDiscount > 0 && <div className="sum-row muted"><span /><span>- {money(t.billDiscount)}</span></div>}
            {state.business.tcs && (
              <div className="sum-row">
                <label className="check"><input type="checkbox" checked={v.tcs} onChange={(e) => patch({ tcs: e.target.checked })} /> Apply TCS</label>
                {v.tcs && <span className="input-group w-160"><input className="input num" type="number" step="0.1" value={v.tcsRate} onChange={(e) => patch({ tcsRate: e.target.value })} /><span className="addon">%</span></span>}
                {v.tcs && <span>{money(t.tcs)}</span>}
              </div>
            )}
            <div className="sum-row">
              <label className="check"><input type="checkbox" checked={v.autoRound} onChange={(e) => patch({ autoRound: e.target.checked })} /> Auto Round Off</label>
              {v.autoRound
                ? <span>{t.roundOff >= 0 ? '+' : '-'} {money(Math.abs(t.roundOff))}</span>
                : <input className="input num w-120" type="number" step="0.01" value={v.roundOff} onChange={(e) => patch({ roundOff: e.target.value })} />}
            </div>
            <div className="sum-row grand"><span>Total Amount</span><span>{money(t.total)}</span></div>
            {d.payable && !existing && <>
              <div className="sum-row">
                <span>Amount {purchase ? 'Paid' : 'Received'}</span>
                <div className="input-group w-240">
                  <span className="addon">₹</span>
                  <input className="input num" type="number" value={fullyPaid ? t.total : received} disabled={fullyPaid} onChange={(e) => setReceived(e.target.value)} placeholder="0" />
                  <select className="input addon-select" value={payMode} onChange={(e) => setPayMode(e.target.value)}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select>
                </div>
              </div>
              <label className="check"><input type="checkbox" checked={fullyPaid} onChange={(e) => setFullyPaid(e.target.checked)} /> Mark as fully paid</label>
              <div className={`sum-row ${t.total - paidNow > 0 ? 'bad-text' : 'ok-text'}`}><span>Balance Amount</span><strong>{money(r2(t.total - paidNow))}</strong></div>
            </>}
            <div className="sign-box"><span className="muted small">Authorised signatory for {state.business.name}</span></div>
          </section>
        </div>
      )}

      {pickItems && <ItemPicker purchase={purchase} onAdd={addItems} onClose={() => setPickItems(false)} />}
      {scan !== null && (
        <Modal title="Scan Barcode" onClose={() => setScan(null)} width={420} footer={<Btn onClick={() => scanCode(scan)} disabled={!scan}>Add Item</Btn>}>
          <p className="muted small">Scan with a USB scanner or type the item code, then press Enter.</p>
          <input className="input" autoFocus value={scan} onChange={(e) => setScan(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && scanCode(scan)} />
        </Modal>
      )}
      {discard && (
        <Modal title="Discard changes?" onClose={() => setDiscard(false)} width={420} footer={<>
          <Btn variant="ghost" onClick={() => setDiscard(false)}>Keep editing</Btn>
          <Btn variant="danger" onClick={() => back(pageFromType(type))}>Discard</Btn>
        </>}>
          <p className="muted">This {d.label.toLowerCase()} hasn't been saved.</p>
        </Modal>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
const randHex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('')
export { randHex }

export function VoucherView() {
  const { state, dispatch } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const vid = route.params.id === 'last' ? state._last : route.params.id
  const v = state.vouchers.find((x) => x.id === vid)
  const [theme, setTheme] = useState(state.settings.theme)
  const [modal, setModal] = useState(null)
  const [ewb, setEwb] = useState({ transporter: '', vehicle: '', distance: '', mode: 'Road' })

  if (!v) return <div className="page"><Empty title="Document not found" action={<Btn onClick={() => go('dashboard')}>Back</Btn>} /></div>
  const d = DOCS[v.type]
  const t = totalsOf(state, v)
  const paid = paidAgainst(state, v)
  const st = docStatus(state, v)
  const pays = state.payments.filter((pm) => pm.settlements.some((s) => s.voucherId === v.id))
  const party = state.parties.find((x) => x.id === v.partyId)
  const doc = { ...v, _paid: paid, _partyBal: party ? partyBalance(state, party.id) : null }
  const profit = t.lines.reduce((s, l) => s + l.taxable - (state.items.find((i) => i.id === l.itemId)?.purchasePrice || 0) * l.qty, 0)
  const shareText = `${state.business.name}: ${d.label} ${v.number} for ${money(t.total)}${d.payable ? `, balance ${money(r2(t.total - paid))}` : ''}.`
  const print = () => window.print()

  return (
    <div className="page view-page">
      <header className="page-head">
        <div className="page-title">
          <IconBtn icon="arrowLeft" label="Back" onClick={() => back(pageFromType(v.type))} />
          <h1>{d.label} #{v.number}</h1>
          {st.key !== 'none' && <Badge status={st.key}>{st.label}</Badge>}
        </div>
        <div className="page-actions">
          {d.statusMode === 'payment' && <Btn variant="ghost" icon="chart" onClick={() => setModal('profit')}>Profit Details</Btn>}
          <Menu trigger={<IconBtn icon="more" label="More actions" />} items={[
            { label: 'Edit', icon: 'edit', disabled: st.key === 'cancelled', onClick: () => go('voucher-edit', { id: v.id }) },
            { label: 'Duplicate', icon: 'copy', onClick: () => go('voucher-edit', { type: v.type, duplicateId: v.id }) },
            ...(d.convertTo || []).map((x) => ({ label: `${DOCS[x].linkTo ? 'Issue' : 'Convert to'} ${DOCS[x].label}`, icon: 'repeat', onClick: () => go('voucher-edit', DOCS[x].linkTo ? { type: x, linkedId: v.id } : { type: x, sourceId: v.id }) })),
            '-',
            st.key !== 'cancelled' && { label: `Cancel ${d.label}`, icon: 'x', onClick: () => setModal('cancel') },
            { label: 'Delete', icon: 'trash', danger: true, onClick: () => setModal('delete') },
          ]} />
        </div>
      </header>
      <div className="view-actions">
        <Btn variant="outline" icon="printer" onClick={print}>Print / Save PDF</Btn>
        <Menu align="left" trigger={<Btn variant="outline" icon="share">Share ▾</Btn>} items={[
          { label: 'WhatsApp', icon: 'whatsapp', onClick: () => window.open(`https://wa.me/${party?.phone ? `91${party.phone}` : ''}?text=${encodeURIComponent(shareText)}`, '_blank') },
          { label: 'Email', icon: 'mail', onClick: () => { location.href = `mailto:${party?.email || ''}?subject=${encodeURIComponent(`${d.label} ${v.number}`)}&body=${encodeURIComponent(shareText)}` } },
          { label: 'Copy summary', icon: 'copy', onClick: () => copyText(shareText, toast) },
        ]} />
        <Select value={theme} onChange={setTheme} options={INVOICE_THEMES.map((x) => ({ value: x.key, label: `Theme: ${x.label}` }))} aria-label="Invoice theme" />
        <span className="spacer" />
        {v.type === 'sales_invoice' && st.key !== 'cancelled' && <>
          <Btn variant="soft" icon="truck" onClick={() => setModal(v.ewb ? 'ewbInfo' : 'ewb')}>{v.ewb ? `E-way Bill ${v.ewb.number}` : 'Generate E-way Bill'}</Btn>
          <Btn variant="soft" icon="receipt" onClick={() => setModal(v.irn ? 'irnInfo' : 'irn')}>{v.irn ? 'e-Invoice generated' : 'Generate e-Invoice'}</Btn>
        </>}
        {d.statusMode === 'payment' && st.key !== 'paid' && st.key !== 'cancelled' && (
          <Btn icon="wallet" onClick={() => go(d.group === 'sales' ? 'payment-in-new' : 'payment-out-new', { partyId: v.partyId, voucherId: v.id })}>Record Payment</Btn>
        )}
      </div>
      <div className="view-grid">
        <div className="preview-wrap print-area"><InvoiceDoc state={state} voucher={doc} totals={t} theme={theme} /></div>
        <aside className="card history">
          <h3>Payment History</h3>
          {d.statusMode !== 'payment' ? <p className="muted small">Not applicable for {d.plural}.</p>
            : pays.length === 0 ? <p className="muted small">No payments recorded yet.</p>
            : (
              <ul className="plain-list">{pays.map((pm) => (
                <li key={pm.id}>
                  <button type="button" className="link" onClick={() => go(`${pm.type.replace('_', '-')}-new`, { id: pm.id })}>{PAYMENTS[pm.type].label} #{pm.number}</button>
                  <span>{money(pm.settlements.find((s) => s.voucherId === v.id).amount)}<br /><span className="muted tiny">{fmtDate(pm.date)} · {pm.mode}</span></span>
                </li>
              ))}</ul>
            )}
          {d.statusMode === 'payment' && <div className="sum-row"><span>Balance</span><strong className={t.total - paid > 0 ? 'bad-text' : 'ok-text'}>{money(r2(Math.max(0, t.total - paid)))}</strong></div>}
          {v.linkedId && <p className="small">Against <button type="button" className="link" onClick={() => go('voucher-view', { id: v.linkedId })}>{state.vouchers.find((x) => x.id === v.linkedId)?.number}</button></p>}
        </aside>
      </div>

      {modal === 'profit' && (
        <Modal title="Profit Details" onClose={() => setModal(null)} width={620}>
          <table className="table">
            <thead><tr><th>Item</th><th className="num">Sale (excl. tax)</th><th className="num">Purchase cost</th><th className="num">Profit</th></tr></thead>
            <tbody>{t.lines.map((l, i) => {
              const cost = (state.items.find((x) => x.id === l.itemId)?.purchasePrice || 0) * l.qty
              return <tr key={i}><td>{l.name}</td><td className="num">{money(l.taxable)}</td><td className="num">{money(cost)}</td><td className={`num ${l.taxable - cost >= 0 ? 'ok-text' : 'bad-text'}`}>{money(r2(l.taxable - cost))}</td></tr>
            })}</tbody>
            <tfoot><tr className="total-row"><td colSpan={3}>Gross profit</td><td className="num">{money(r2(profit))}</td></tr></tfoot>
          </table>
          <p className="muted small">Cost uses each item's current purchase price.</p>
        </Modal>
      )}
      {modal === 'irn' && (
        <Modal title="Generate e-Invoice" onClose={() => setModal(null)} width={520} footer={<>
          <Btn variant="ghost" onClick={() => setModal(null)}>Cancel</Btn>
          <Btn disabled={!party?.gstin} onClick={() => { dispatch({ type: 'einvoice/generate', id: v.id, kind: 'irn', value: randHex(64), label: v.number }); toast('IRN recorded (sandbox)'); setModal(null) }}>Generate IRN</Btn>
        </>}>
          <p>The invoice is registered with the IRP (Invoice Registration Portal) through a GSP. The IRN and signed QR print on the invoice.</p>
          <dl className="dl-grid">
            <dt>Seller GSTIN</dt><dd>{state.business.gstin}</dd>
            <dt>Buyer GSTIN</dt><dd>{party?.gstin || <span className="bad-text">Missing — B2C invoices don't need an IRN</span>}</dd>
            <dt>Invoice value</dt><dd>{money(t.total)}</dd>
          </dl>
          <p className="muted small">Sandbox mode: a sample IRN is recorded. Connect your GSP credentials to go live.</p>
        </Modal>
      )}
      {modal === 'irnInfo' && <Modal title="e-Invoice details" onClose={() => setModal(null)} width={560}><p className="mono tiny">{v.irn}</p></Modal>}
      {modal === 'ewb' && (
        <Modal title="Generate E-way Bill" onClose={() => setModal(null)} width={560} footer={<>
          <Btn variant="ghost" onClick={() => setModal(null)}>Cancel</Btn>
          <Btn disabled={!ewb.vehicle || !ewb.distance} onClick={() => {
            dispatch({ type: 'einvoice/generate', id: v.id, kind: 'ewb', value: { ...ewb, number: String(Math.floor(1e11 + Math.random() * 9e11)) }, label: v.number })
            toast('E-way bill recorded (sandbox)'); setModal(null)
          }}>Generate</Btn>
        </>}>
          {t.total < 50000 && <div className="note">Invoice value is below ₹50,000 — an e-way bill is optional for this movement.</div>}
          <div className="grid-2">
            <Field label="Transport Mode"><Select value={ewb.mode} onChange={(x) => setEwb({ ...ewb, mode: x })} options={['Road', 'Rail', 'Air', 'Ship']} /></Field>
            <Field label="Approx. Distance (km)" required><input className="input" type="number" value={ewb.distance} onChange={(e) => setEwb({ ...ewb, distance: e.target.value })} /></Field>
            <Field label="Vehicle Number" required><input className="input" value={ewb.vehicle} onChange={(e) => setEwb({ ...ewb, vehicle: e.target.value.toUpperCase() })} placeholder="KA01AB1234" /></Field>
            <Field label="Transporter Name / ID"><input className="input" value={ewb.transporter} onChange={(e) => setEwb({ ...ewb, transporter: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {modal === 'ewbInfo' && (
        <Modal title="E-way Bill" onClose={() => setModal(null)} width={480}>
          <dl className="dl-grid"><dt>EWB No.</dt><dd>{v.ewb.number}</dd><dt>Vehicle</dt><dd>{v.ewb.vehicle}</dd><dt>Distance</dt><dd>{v.ewb.distance} km</dd><dt>Mode</dt><dd>{v.ewb.mode}</dd></dl>
        </Modal>
      )}
      {(modal === 'cancel' || modal === 'delete') && (
        <Confirm danger title={modal === 'cancel' ? `Cancel ${d.label}?` : `Delete ${d.label}?`} okLabel={modal === 'cancel' ? 'Cancel document' : 'Delete'}
          text={modal === 'cancel' ? 'Stock, party balance and GST reports will ignore it.' : 'You can restore it from Recently deleted.'}
          onClose={() => setModal(null)}
          onOk={() => { dispatch({ type: modal === 'cancel' ? 'voucher/cancel' : 'voucher/delete', id: v.id }); toast('Done'); if (modal === 'delete') go(pageFromType(v.type)) }} />
      )}
    </div>
  )
}
