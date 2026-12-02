import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, IconBtn, Stat, Badge, Segmented } from '../components/ui'
import { useCreateDoc } from '../components/Layout'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { useAuth } from '../store/AuthContext'
import { collectPay, totalCashBank, allTxns, lowStockItems, stockOf, activeDocs, totalsOf, openTxn } from '../lib/calc'
import { money, fmtDate, today, addDays } from '../lib/format'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export default function Dashboard() {
  const { state } = useData()
  const { user } = useAuth()
  const { go } = useRouter()
  const create = useCreateDoc()
  const [hide, setHide] = useState(false)
  const [period, setPeriod] = useState('daily')
  const cp = collectPay(state)
  const cash = totalCashBank(state)
  const latest = allTxns(state).slice(0, 6)
  const low = lowStockItems(state)
  const show = (v) => (hide ? '₹ ••••••' : money(v))

  const bars = useMemo(() => {
    const inv = activeDocs(state.vouchers).filter((v) => v.type === 'sales_invoice')
    const out = []
    const n = period === 'daily' ? 7 : 6
    for (let i = n - 1; i >= 0; i--) {
      const end = period === 'daily' ? addDays(today(), -i) : addDays(today(), -i * 7)
      const start = period === 'daily' ? end : addDays(end, -6)
      const docs = inv.filter((v) => v.date >= start && v.date <= end)
      out.push({
        label: period === 'daily' ? fmtDate(end).slice(0, 6) : `Wk ${fmtDate(start).slice(0, 6)}`,
        value: docs.reduce((s, v) => s + totalsOf(state, v).total, 0),
        count: docs.length,
      })
    }
    return out
  }, [state, period])
  const max = Math.max(1, ...bars.map((b) => b.value))
  const sum = bars.reduce((s, b) => s + b.value, 0)

  return (
    <div className="page">
      <section className="hero">
        <div>
          <h2>{greeting()}, {user?.name?.split(' ')[0] || 'there'}</h2>
          <p>{state.business.name} · {fmtDate(today())}</p>
        </div>
        <div className="hero-actions">
          <Btn className="btn-light" icon="plus" onClick={() => create('sales_invoice')}>New Sales Invoice</Btn>
          <Btn className="btn-glass" icon="monitor" onClick={() => go('pos')}>Open POS</Btn>
        </div>
      </section>

      <div className="quick">
        {[
          ['file', 'Quotation', () => create('quotation')],
          ['wallet', 'Payment In', () => create('payment_in')],
          ['bag', 'Purchase', () => create('purchase_invoice')],
          ['receipt', 'Expense', () => go('expense-new')],
          ['users', 'Add Party', () => go('parties')],
          ['chart', 'Reports', () => go('reports')],
        ].map(([icon, label, fn]) => (
          <button key={label} type="button" onClick={fn}><Icon name={icon} size={18} />{label}</button>
        ))}
      </div>

      <div className="row-between">
        <h2 className="h2">Business Overview <IconBtn icon={hide ? 'eyeOff' : 'eye'} label="Hide business amounts" onClick={() => setHide((h) => !h)} /></h2>
        <span className="muted small">Last updated: {fmtDate(today())}</span>
      </div>
      <div className="stats-3">
        <Stat tone="ok" icon="download" label="To Collect" value={show(cp.collect)} onClick={() => go('parties', { filter: 'collect' })} />
        <Stat tone="bad" icon="upload" label="To Pay" value={show(cp.pay)} onClick={() => go('parties', { filter: 'pay' })} />
        <Stat tone="info" icon="bank" label="Total Cash + Bank Balance" value={show(cash)} onClick={() => go('cash-bank')} />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <h3>Latest Transactions</h3>
            <button type="button" className="link" onClick={() => go('reports-view', { key: 'daybook' })}>See all transactions</button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Type</th><th>Txn No</th><th>Party Name</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {latest.map((t) => (
                  <tr key={t.id} className="clickable" onClick={() => openTxn(go, t)}>
                    <td>{fmtDate(t.date)}</td><td>{t.type}</td><td>{t.number}</td><td>{t.party}</td><td className="num">{show(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stack-col">
          <section className="card">
            <div className="card-head">
              <h3>Sales Report</h3>
              <Segmented value={period} onChange={setPeriod} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]} />
            </div>
            <div className="kpis">
              <div><span className="muted small">{period === 'daily' ? 'Last 7 days sales' : 'Last 6 weeks sales'}</span><strong>{show(sum)}</strong></div>
              <div><span className="muted small">Invoices made</span><strong>{bars.reduce((s, b) => s + b.count, 0)}</strong></div>
            </div>
            <div className="bars" role="img" aria-label="Sales by period">
              {bars.map((b) => (
                <div key={b.label} className="bar-col" title={`${b.label}: ${money(b.value)}`}>
                  <div className="bar" style={{ height: `${(b.value / max) * 100}%` }} />
                  <span>{b.label}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="card">
            <div className="card-head">
              <h3>Low Stock</h3>
              <Badge status={low.length ? 'unpaid' : 'paid'}>{low.length} items</Badge>
            </div>
            {low.length === 0 ? <p className="muted">All items above their low-stock level.</p> : (
              <ul className="plain-list">
                {low.map((it) => (
                  <li key={it.id}>
                    <button type="button" className="link" onClick={() => go('item-detail', { id: it.id })}>{it.name}</button>
                    <span className="bad-text">{stockOf(state, it.id)} {it.unit}</span>
                  </li>
                ))}
              </ul>
            )}
            <Btn variant="ghost" icon="plus" onClick={() => create('purchase_order')}>Create purchase order</Btn>
          </section>
        </div>
      </div>
    </div>
  )
}
