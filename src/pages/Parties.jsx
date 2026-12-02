import { useMemo, useState } from 'react'
import { Btn, IconBtn, Stat, Badge, PageHead, Select, Search, SortTh, Menu, RowMenu, Empty, Confirm, Tabs, DateRange, makeRange, Toggle, useToast, copyText } from '../components/ui'
import { PartyForm, BulkImport } from '../components/forms'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { DOC_LABEL, SALES_TYPES, PURCHASE_TYPES } from '../lib/constants'
import { collectPay, partyBalance, allTxns, partyLedger, inRange, openTxn, activeDocs } from '../lib/calc'
import { money, fmtDate, r2 } from '../lib/format'

export function PartiesList() {
  const { state, dispatch } = useData()
  const { route, go } = useRouter()
  const toast = useToast()
  const [filter, setFilter] = useState(route.params.filter || 'all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState({ k: 'name', dir: 'asc' })
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const [importing, setImporting] = useState(false)
  const [sel, setSel] = useState([])
  const cp = collectPay(state)

  const rows = useMemo(() => {
    const s = q.toLowerCase()
    return state.parties
      .map((p) => ({ ...p, balance: partyBalance(state, p.id) }))
      .filter((p) => (filter === 'collect' ? p.balance > 0 : filter === 'pay' ? p.balance < 0 : true))
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !s || p.name.toLowerCase().includes(s) || (p.phone || '').includes(s) || (p.gstin || '').toLowerCase().includes(s))
      .sort((a, b) => {
        const d = sort.k === 'balance' ? a.balance - b.balance : a.name.localeCompare(b.name)
        return sort.dir === 'asc' ? d : -d
      })
  }, [state, filter, q, cat, sort])
  const cats = [...new Set(state.parties.map((p) => p.category).filter(Boolean))]

  return (
    <div className="page">
      <PageHead title="Parties">
        <Btn variant="outline" icon="link" onClick={() => go('shared-ledger')}>SharedLedger Portal</Btn>
        <Menu trigger={<Btn variant="outline" icon="chart">Reports</Btn>} items={[
          { label: 'Party Statement (Ledger)', onClick: () => go('reports-view', { key: 'party_statement' }) },
          { label: 'Party Wise Outstanding', onClick: () => go('reports-view', { key: 'party_outstanding' }) },
          { label: 'Receivable Ageing', onClick: () => go('reports-view', { key: 'ageing' }) },
          { label: 'Party Report By Item', onClick: () => go('reports-view', { key: 'party_by_item' }) },
        ]} />
      </PageHead>
      <div className="stats-3">
        <Stat icon="users" label="All Parties" value={state.parties.length} active={filter === 'all'} onClick={() => setFilter('all')} />
        <Stat tone="ok" icon="download" label="To Collect" value={money(cp.collect)} active={filter === 'collect'} onClick={() => setFilter('collect')} />
        <Stat tone="bad" icon="upload" label="To Pay" value={money(cp.pay)} active={filter === 'pay'} onClick={() => setFilter('pay')} />
      </div>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search name, mobile, GSTIN" />
        <Select value={cat} onChange={setCat} options={cats} placeholder="All Categories" aria-label="Category" />
        <span className="spacer" />
        <Menu trigger={<Btn variant="outline">Bulk Action ▾</Btn>} items={[
          { label: 'Import parties from Excel', icon: 'upload', onClick: () => setImporting(true) },
          { label: `Send payment reminder (${sel.length || 'select rows'})`, icon: 'whatsapp', disabled: !sel.length, onClick: () => toast(`Reminder queued for ${sel.length} parties`) },
          { label: `Delete selected (${sel.length})`, icon: 'trash', danger: true, disabled: !sel.length, onClick: () => setDel({ ids: sel }) },
        ]} />
        <Btn icon="plus" onClick={() => setForm({})}>Create Party</Btn>
      </div>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table stack">
            <thead><tr>
              <th className="chk"><input type="checkbox" aria-label="Select all" checked={sel.length > 0 && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} /></th>
              <SortTh label="Party Name" k="name" sort={sort} setSort={setSort} />
              <th>Category</th><th>Mobile Number</th><th>Party Type</th>
              <SortTh label="Balance" k="balance" sort={sort} setSort={setSort} className="num" />
              <th />
            </tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="clickable" onClick={() => go('party-detail', { id: p.id })}>
                  <td className="chk" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, p.id] : s.filter((x) => x !== p.id)))} />
                  </td>
                  <td><strong>{p.name}</strong>{p.gstin && <div className="muted small">{p.gstin}</div>}</td>
                  <td>{p.category || '-'}</td>
                  <td>{p.phone || '-'}</td>
                  <td className="cap">{p.type}</td>
                  <td className={`num ${p.balance > 0 ? 'ok-text' : p.balance < 0 ? 'bad-text' : ''}`}>
                    {money(Math.abs(p.balance))} {p.balance !== 0 && <span className="arrow">{p.balance > 0 ? '↓' : '↑'}</span>}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <RowMenu items={[
                      { label: 'Edit', icon: 'edit', onClick: () => setForm({ party: p }) },
                      { label: 'Create Sales Invoice', icon: 'file', onClick: () => go('voucher-edit', { type: 'sales_invoice', partyId: p.id }) },
                      { label: 'View Ledger', icon: 'chart', onClick: () => go('party-detail', { id: p.id, tab: 'ledger' }) },
                      { label: 'Delete', icon: 'trash', danger: true, onClick: () => setDel({ ids: [p.id] }) },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty icon="users" title="No parties found" action={<Btn icon="plus" onClick={() => setForm({})}>Create Party</Btn>} />}
        </div>
      </div>
      {form && <PartyForm party={form.party} onClose={() => setForm(null)} />}
      {importing && <BulkImport kind="parties" onClose={() => setImporting(false)} />}
      {del && (
        <Confirm danger title="Delete party?" okLabel="Delete" onClose={() => setDel(null)}
          text={(() => {
            const used = del.ids.filter((id) => state.vouchers.some((v) => v.partyId === id) || state.payments.some((p) => p.partyId === id))
            return used.length
              ? `${used.length} of these parties have transactions and will be kept. ${del.ids.length - used.length} will be removed.`
              : `${del.ids.length} part${del.ids.length > 1 ? 'ies' : 'y'} will be removed.`
          })()}
          onOk={() => {
            const used = new Set([...state.vouchers.map((v) => v.partyId), ...state.payments.map((p) => p.partyId)])
            del.ids.filter((id) => !used.has(id)).forEach((id) => dispatch({ type: 'party/delete', id }))
            setSel([])
            toast('Done')
          }} />
      )}
    </div>
  )
}

export function PartyDetail() {
  const { state } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState(route.params.tab || 'transactions')
  const [range, setRange] = useState(makeRange('year'))
  const [txType, setTxType] = useState('')
  const [editing, setEditing] = useState(false)
  const party = state.parties.find((p) => p.id === route.params.id) || state.parties[0]
  if (!party) return <div className="page"><Empty icon="users" title="No parties yet" action={<Btn onClick={() => go('parties')}>Go to Parties</Btn>} /></div>
  const bal = partyBalance(state, party.id)
  const list = state.parties.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
  const txns = allTxns(state).filter((t) => t.partyId === party.id && inRange(t.date, range) && (!txType || t.type === txType))
  const ledger = partyLedger(state, party.id, range)
  const byItem = (() => {
    const m = {}
    for (const v of activeDocs(state.vouchers)) {
      if (v.partyId !== party.id || !inRange(v.date, range)) continue
      const sale = v.type === 'sales_invoice'
      if (!sale && v.type !== 'purchase_invoice') continue
      for (const l of v.lines) {
        m[l.name] = m[l.name] || { name: l.name, soldQty: 0, soldAmt: 0, purQty: 0, purAmt: 0 }
        const amt = l.qty * l.price
        if (sale) { m[l.name].soldQty += Number(l.qty); m[l.name].soldAmt += amt } else { m[l.name].purQty += Number(l.qty); m[l.name].purAmt += amt }
      }
    }
    return Object.values(m)
  })()
  const types = party.type === 'supplier' ? PURCHASE_TYPES : SALES_TYPES
  const drcr = (n) => (n > 0 ? 'Dr' : n < 0 ? 'Cr' : '')

  return (
    <div className="master-detail">
      <aside className="master">
        <Search value={q} onChange={setQ} placeholder="Search Party" />
        <Btn variant="dashed" icon="plus" onClick={() => setEditing('new')}>Create Party</Btn>
        <div className="master-list">
          {list.map((p) => {
            const b = partyBalance(state, p.id)
            return (
              <button key={p.id} type="button" className={`master-item ${p.id === party.id ? 'active' : ''}`} onClick={() => go('party-detail', { id: p.id, tab })}>
                <span><strong>{p.name}</strong><span className="muted small cap">{p.type}</span></span>
                <span className={b > 0 ? 'ok-text' : b < 0 ? 'bad-text' : 'muted'}>{money(Math.abs(b))}</span>
              </button>
            )
          })}
        </div>
      </aside>
      <section className="detail">
        <header className="page-head">
          <div className="page-title">
            <IconBtn icon="arrowLeft" label="Back" onClick={() => back('parties')} />
            <div>
              <h1>{party.name}</h1>
              <p className={`small ${bal > 0 ? 'ok-text' : bal < 0 ? 'bad-text' : 'muted'}`}>{bal > 0 ? 'To collect' : bal < 0 ? 'To pay' : 'Settled'} {money(Math.abs(bal))}</p>
            </div>
          </div>
          <div className="page-actions">
            <Menu trigger={<Btn icon="plus">Create {party.type === 'supplier' ? 'Purchase' : 'Sales Invoice'} ▾</Btn>} items={types.map((t) => ({
              label: DOC_LABEL[t],
              onClick: () => (t.startsWith('payment') ? go(`${t.replace('_', '-')}-new`, { partyId: party.id }) : go('voucher-edit', { type: t, partyId: party.id })),
            }))} />
            <Menu trigger={<IconBtn icon="more" label="More" />} items={[
              { label: 'Edit Party', icon: 'edit', onClick: () => setEditing(true) },
              { label: 'Send payment reminder', icon: 'whatsapp', disabled: bal <= 0, onClick: () => toast(`WhatsApp reminder for ${money(bal)} queued`) },
              { label: 'Share ledger link', icon: 'link', onClick: () => go('shared-ledger') },
            ]} />
          </div>
        </header>
        <Tabs value={tab} onChange={setTab} tabs={[
          { key: 'transactions', label: 'Transactions', icon: 'file' },
          { key: 'profile', label: 'Profile', icon: 'users' },
          { key: 'ledger', label: 'Ledger (Statement)', icon: 'chart' },
          { key: 'items', label: 'Item Wise Report', icon: 'box' },
        ]} />
        {tab !== 'profile' && (
          <div className="toolbar">
            <DateRange value={range} onChange={setRange} />
            {tab === 'transactions' && <Select value={txType} onChange={setTxType} placeholder="All Transaction Types" options={[...new Set(allTxns(state).filter((t) => t.partyId === party.id).map((t) => t.type))]} />}
            <span className="spacer" />
            {tab === 'ledger' && <Btn variant="outline" icon="printer" onClick={() => window.print()}>Print</Btn>}
          </div>
        )}
        {tab === 'transactions' && (
          <div className="card flush"><div className="table-wrap">
            <table className="table stack">
              <thead><tr><th>Date</th><th>Transaction Type</th><th>Transaction Number</th><th className="num">Amount</th><th>Status</th></tr></thead>
              <tbody>{txns.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => openTxn(go, t)}>
                  <td>{fmtDate(t.date)}</td><td>{t.type}</td><td>{t.number}</td><td className="num">{money(t.amount)}</td><td><Badge status={t.status.key}>{t.status.label}</Badge></td>
                </tr>
              ))}</tbody>
            </table>
            {txns.length === 0 && <Empty title="No transactions for the selected time period" />}
          </div></div>
        )}
        {tab === 'profile' && (
          <div className="card">
            <div className="row-between"><h3>General Details</h3><Btn variant="outline" icon="edit" onClick={() => setEditing(true)}>Edit</Btn></div>
            <dl className="dl-grid">
              <dt>Party Type</dt><dd className="cap">{party.type}</dd>
              <dt>Category</dt><dd>{party.category || '-'}</dd>
              <dt>Mobile</dt><dd>{party.phone || '-'}</dd>
              <dt>Email</dt><dd>{party.email || '-'}</dd>
              <dt>GSTIN</dt><dd>{party.gstin || '-'}</dd>
              <dt>PAN</dt><dd>{party.pan || '-'}</dd>
              <dt>Billing Address</dt><dd>{[party.address, party.city, party.state, party.pincode].filter(Boolean).join(', ') || '-'}</dd>
              <dt>Credit Period</dt><dd>{party.creditDays ? `${party.creditDays} days` : '-'}</dd>
              <dt>Credit Limit</dt><dd>{party.creditLimit ? money(party.creditLimit) : '-'}</dd>
              <dt>Opening Balance</dt><dd>{money(Math.abs(party.opening || 0))} {party.opening < 0 ? '(To Pay)' : party.opening > 0 ? '(To Collect)' : ''}</dd>
            </dl>
          </div>
        )}
        {tab === 'ledger' && (
          <div className="card flush"><div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Voucher</th><th>Sr No</th><th className="num">Debit (₹)</th><th className="num">Credit (₹)</th><th className="num">Balance</th></tr></thead>
              <tbody>
                <tr className="sub-row"><td colSpan={5}>Opening Balance</td><td className="num">{money(ledger.opening)}</td></tr>
                {ledger.rows.map((r) => (
                  <tr key={r.id} className="clickable" onClick={() => openTxn(go, r)}>
                    <td>{fmtDate(r.date)}</td><td>{r.type}</td><td>{r.number}</td>
                    <td className="num">{r.debit ? money(r.debit) : '-'}</td><td className="num">{r.credit ? money(r.credit) : '-'}</td>
                    <td className="num">{money(Math.abs(r.balance))} {drcr(r.balance)}</td>
                  </tr>
                ))}
                <tr className="total-row"><td colSpan={3}>Closing Balance</td><td className="num">{money(ledger.debit)}</td><td className="num">{money(ledger.credit)}</td><td className="num">{money(Math.abs(ledger.closing))} {drcr(ledger.closing)}</td></tr>
              </tbody>
            </table>
          </div></div>
        )}
        {tab === 'items' && (
          <div className="card flush"><div className="table-wrap">
            <table className="table stack">
              <thead><tr><th>Item Name</th><th className="num">Sales Qty</th><th className="num">Sales Amount</th><th className="num">Purchase Qty</th><th className="num">Purchase Amount</th></tr></thead>
              <tbody>{byItem.map((r) => (
                <tr key={r.name}><td>{r.name}</td><td className="num">{r.soldQty}</td><td className="num">{money(r2(r.soldAmt))}</td><td className="num">{r.purQty}</td><td className="num">{money(r2(r.purAmt))}</td></tr>
              ))}</tbody>
            </table>
            {byItem.length === 0 && <Empty title="No items sold or purchased in this period" />}
          </div></div>
        )}
      </section>
      {editing && <PartyForm party={editing === true ? party : undefined} onClose={() => setEditing(false)} />}
    </div>
  )
}

export function SharedLedger() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [q, setQ] = useState('')
  const list = state.parties.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
  const link = (p) => `${location.origin}/ledger/${(state.business.gstin || 'biz').slice(2, 7).toLowerCase()}/${p.id}`
  return (
    <div className="page">
      <PageHead title="SharedLedger" sub="Give a party a live, read-only view of their statement and pending bills." />
      <div className="toolbar"><Search value={q} onChange={setQ} placeholder="Search party" /></div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><th>Party</th><th className="num">Balance</th><th>Sharing</th><th>Link</th></tr></thead>
          <tbody>{list.map((p) => {
            const b = partyBalance(state, p.id)
            return (
              <tr key={p.id}>
                <td><strong>{p.name}</strong><div className="muted small">{p.phone || 'No mobile'}</div></td>
                <td className={`num ${b > 0 ? 'ok-text' : b < 0 ? 'bad-text' : ''}`}>{money(Math.abs(b))}</td>
                <td><Toggle checked={!!p.ledgerShared} onChange={(on) => dispatch({ type: 'party/save', party: { ...p, ledgerShared: on } })} label={p.ledgerShared ? 'On' : 'Off'} /></td>
                <td>{p.ledgerShared ? <Btn variant="ghost" icon="copy" onClick={() => copyText(link(p), toast, 'Ledger link copied')}>Copy link</Btn> : <span className="muted small">Turn on to share</span>}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </div></div>
    </div>
  )
}
