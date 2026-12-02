import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, PageHead, Select, Search, RowMenu, Empty, Confirm, Field, DateRange, makeRange, useToast } from '../components/ui'
import { PartyPicker } from '../components/forms'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { PAYMENTS, PAY_MODES } from '../lib/constants'
import { partyName, partyBalance, pendingInvoices, inRange } from '../lib/calc'
import { money, fmtDate, today, r2 } from '../lib/format'

const typeOf = (page) => (page.startsWith('payment-in') ? 'payment_in' : 'payment_out')

export function PaymentList() {
  const { state, dispatch } = useData()
  const { route, go } = useRouter()
  const toast = useToast()
  const type = typeOf(route.page)
  const P = PAYMENTS[type]
  const [q, setQ] = useState('')
  const [range, setRange] = useState(makeRange('year'))
  const [del, setDel] = useState(null)
  const rows = state.payments
    .filter((p) => p.type === type && inRange(p.date, range))
    .filter((p) => !q || partyName(state, p.partyId).toLowerCase().includes(q.toLowerCase()) || String(p.number).includes(q))
    .sort((a, b) => b.date.localeCompare(a.date))
  const formPage = `${route.page}-new`

  return (
    <div className="page">
      <PageHead title={P.label} />
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search party or number" />
        <DateRange value={range} onChange={setRange} />
        <span className="spacer" />
        <Btn icon="plus" onClick={() => go(formPage)}>Create {P.label}</Btn>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Date</th><th>Payment Number</th><th>Party Name</th><th className="num">Total Amount Settled</th><th className="num">Amount {P.verb}</th><th>Payment Mode</th><th /></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className="clickable" onClick={() => go(formPage, { id: p.id })}>
              <td>{fmtDate(p.date)}</td><td>{p.number}</td><td>{partyName(state, p.partyId)}</td>
              <td className="num">{money(p.settlements.reduce((s, x) => s + x.amount, 0))}</td>
              <td className="num">{money(p.amount)}</td><td>{p.mode}</td>
              <td onClick={(e) => e.stopPropagation()}><RowMenu items={[
                { label: 'View / Edit', icon: 'edit', onClick: () => go(formPage, { id: p.id }) },
                { label: 'Delete', icon: 'trash', danger: true, onClick: () => setDel(p) },
              ]} /></td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <Empty title="No payments in this period" action={<Btn icon="plus" onClick={() => go(formPage)}>Create {P.label}</Btn>} />}
      </div></div>
      {del && <Confirm danger title={`Delete ${P.label} ${del.number}?`} okLabel="Delete" text="Invoices it settled will show as unpaid again." onClose={() => setDel(null)} onOk={() => { dispatch({ type: 'payment/delete', id: del.id }); toast('Deleted') }} />}
    </div>
  )
}

export function PaymentForm() {
  const { state, dispatch } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const type = typeOf(route.page)
  const P = PAYMENTS[type]
  const existing = route.params.id ? state.payments.find((p) => p.id === route.params.id) : null
  const banks = state.accounts.filter((a) => a.kind === 'bank')
  const [f, setF] = useState(() => (existing ? { ...existing } : {
    type, partyId: route.params.partyId || null, amount: '', discount: '', date: today(), mode: 'Cash', accountId: 'cash', notes: '', settlements: [],
  }))
  const [picking, setPicking] = useState(false)
  const [manual, setManual] = useState(!!existing)
  const [err, setErr] = useState('')
  const party = state.parties.find((p) => p.id === f.partyId)
  const listPage = type === 'payment_in' ? 'payment-in' : 'payment-out'

  // Invoices this payment can settle. When editing, add back what this payment already settled.
  const open = useMemo(() => {
    if (!f.partyId) return []
    const pending = pendingInvoices(state, f.partyId, P.settles)
    let rows = pending.map((x) => ({ ...x, due: r2(x.total - x.paid) }))
    if (existing) {
      const extra = existing.settlements.map((s) => state.vouchers.find((v) => v.id === s.voucherId)).filter((v) => v && !pending.some((x) => x.v.id === v.id)).map((v) => ({ v, total: 0, paid: 0, due: 0 }))
      rows = [...rows, ...extra].map((x) => {
        const mine = existing.settlements.find((s) => s.voucherId === x.v.id)?.amount || 0
        return { ...x, due: r2(x.due + mine) }
      })
    }
    return rows
  }, [state, f.partyId, P.settles, existing])

  const settlements = useMemo(() => {
    if (manual) return f.settlements
    let left = (Number(f.amount) || 0) + (Number(f.discount) || 0)
    const out = []
    for (const x of open) {
      if (left <= 0) break
      const amt = r2(Math.min(left, x.due))
      out.push({ voucherId: x.v.id, amount: amt })
      left -= amt
    }
    return out
  }, [manual, f.settlements, f.amount, f.discount, open])
  const settled = r2(settlements.reduce((s, x) => s + x.amount, 0))
  const gross = (Number(f.amount) || 0) + (Number(f.discount) || 0)
  const advance = r2(gross - settled)

  const setSettle = (vid, val, max) => {
    setManual(true)
    const n = Math.max(0, Math.min(Number(val) || 0, max))
    const rest = settlements.filter((s) => s.voucherId !== vid)
    setF((s) => ({ ...s, settlements: n ? [...rest, { voucherId: vid, amount: n }] : rest }))
  }
  const save = () => {
    if (!f.partyId) { setErr('Select a party'); return }
    if (!(Number(f.amount) > 0)) { setErr(`Enter the amount ${P.verb.toLowerCase()}`); return }
    if (settled > gross + 0.01) { setErr('Settled amount is more than the payment'); return }
    const accountId = f.mode === 'Cash' ? 'cash' : f.accountId === 'cash' ? banks[0]?.id || 'cash' : f.accountId
    dispatch({ type: 'payment/save', payment: { ...f, amount: Number(f.amount), discount: Number(f.discount) || 0, settlements, accountId } })
    toast(`${P.label} saved`)
    go(listPage)
  }
  const bal = party ? partyBalance(state, party.id) : 0

  return (
    <div className="page">
      <PageHead title={existing ? `${P.label} #${existing.number}` : `Record ${P.label} #${state.settings.numbering[type]}`} back={() => back(listPage)}>
        <Btn variant="ghost" onClick={() => back(listPage)}>Cancel</Btn>
        <Btn onClick={save}>Save</Btn>
      </PageHead>
      {err && <div className="alert-bad">{err}</div>}
      <div className="grid-2 gap-lg">
        <section className="card">
          <Field label="Party Name" required>
            <div className="picker-anchor">
              <button type="button" className="input as-select" onClick={() => setPicking(true)}>{party ? party.name : 'Search party by name or number'}<Icon name="chevronDown" size={15} /></button>
              {picking && <PartyPicker partyType={P.partyType} onPick={(id) => { setF((s) => ({ ...s, partyId: id, settlements: [] })); setManual(false); setPicking(false) }} onClose={() => setPicking(false)} />}
            </div>
          </Field>
          {party && <p className={`small ${bal > 0 ? 'ok-text' : 'bad-text'}`}>Current balance {money(Math.abs(bal))} {bal > 0 ? 'to collect' : bal < 0 ? 'to pay' : ''}</p>}
          <div className="grid-2">
            <Field label={`Amount ${P.verb}`} required><div className="input-group"><span className="addon">₹</span><input className="input" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} disabled={!party} /></div></Field>
            <Field label={`${P.label} Discount`} hint="Settles the bill for less than its value"><div className="input-group"><span className="addon">₹</span><input className="input" type="number" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} disabled={!party} /></div></Field>
          </div>
        </section>
        <section className="card">
          <div className="grid-2">
            <Field label="Payment Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Payment Mode"><Select value={f.mode} onChange={(m) => setF({ ...f, mode: m })} options={PAY_MODES} /></Field>
            {f.mode !== 'Cash' && banks.length > 0 && (
              <Field label={type === 'payment_in' ? 'Received In' : 'Paid From'}>
                <Select value={f.accountId === 'cash' ? banks[0].id : f.accountId} onChange={(a) => setF({ ...f, accountId: a })} options={banks.map((a) => ({ value: a.id, label: a.name }))} />
              </Field>
            )}
            <Field label={`${P.label} Number`}><input className="input" value={existing ? existing.number : state.settings.numbering[type]} disabled /></Field>
          </div>
          <Field label="Notes"><textarea className="input" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Enter notes" /></Field>
        </section>
      </div>
      <section className="card flush mt">
        {party ? <>
          <div className="card-head pad">
            <h3>Settle invoices with this payment</h3>
            {manual && <button type="button" className="link" onClick={() => { setManual(false); setF((s) => ({ ...s, settlements: [] })) }}>Auto-settle oldest first</button>}
          </div>
          <div className="table-wrap">
            <table className="table stack">
              <thead><tr><th>Date</th><th>Invoice Number</th><th className="num">Invoice Amount</th><th className="num">Amount Due</th><th className="num">Amount Settled</th></tr></thead>
              <tbody>{open.map((x) => {
                const amt = settlements.find((s) => s.voucherId === x.v.id)?.amount || 0
                return (
                  <tr key={x.v.id}>
                    <td>{fmtDate(x.v.date)}</td><td>{x.v.number}</td><td className="num">{money(x.total || x.due)}</td><td className="num">{money(x.due)}</td>
                    <td className="num"><input className="input cell num w-120" type="number" value={amt || ''} onChange={(e) => setSettle(x.v.id, e.target.value, x.due)} placeholder="0" /></td>
                  </tr>
                )
              })}</tbody>
            </table>
            {open.length === 0 && <Empty icon="check" title="No pending invoices" text="The whole amount will be saved as an advance." />}
          </div>
          <div className="subtotal"><span>Settled {money(settled)}</span><span className={advance > 0 ? 'ok-text' : ''}>{advance > 0 ? `Advance / on account ${money(advance)}` : ''}</span></div>
        </> : <Empty icon="wallet" title="No party selected!" text="Pick a party to see their pending invoices." />}
      </section>
    </div>
  )
}
