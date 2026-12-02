import { useState } from 'react'
import Icon from '../components/Icon'
import { Btn, IconBtn, PageHead, Select, Search, SortTh, Menu, RowMenu, Empty, Confirm, Modal, Field, DateRange, makeRange, Segmented, Toggle, useToast, copyText } from '../components/ui'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { EXPENSE_CATEGORIES, PAY_MODES } from '../lib/constants'
import { cashBankTxns, accountBalance, totalCashBank, expenseTotal, inRange } from '../lib/calc'
import { money, fmtDate, today } from '../lib/format'

/* ---------------- Cash & Bank ---------------- */
export function CashBank() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [active, setActive] = useState('all')
  const [range, setRange] = useState(makeRange('month'))
  const [modal, setModal] = useState(null)
  const txns = cashBankTxns(state).filter((t) => (active === 'all' || t.accountId === active) && inRange(t.date, range))
  const name = (id) => state.accounts.find((a) => a.id === id)?.name
  const Row = ({ a }) => (
    <button type="button" className={`master-item ${active === a.id ? 'active' : ''}`} onClick={() => setActive(a.id)}>
      <span className="acc"><Icon name={a.kind === 'cash' ? 'wallet' : 'bank'} size={18} /><span><strong>{a.name}</strong>{a.accountNo && <span className="muted small">{a.accountNo}</span>}</span></span>
      <span>{money(accountBalance(state, a.id))}</span>
    </button>
  )
  const exportCsv = () => copyText(['Date,Type,Account,Party,Mode,Amount', ...txns.map((t) => [t.date, t.type, `"${name(t.accountId)}"`, `"${t.party || ''}"`, t.mode, t.amount].join(','))].join('\n'), toast, 'Statement copied as CSV')

  return (
    <div className="page">
      <PageHead title="Cash and Bank">
        <Btn variant="outline" icon="plus" onClick={() => setModal('adjust')}>Add/Reduce Money</Btn>
        <Btn variant="outline" icon="repeat" disabled={state.accounts.length < 2} onClick={() => setModal('transfer')}>Transfer Money</Btn>
        <Btn icon="plus" onClick={() => setModal('account')}>Add New Account</Btn>
      </PageHead>
      <div className="cb-grid">
        <aside className="card flush">
          <button type="button" className={`master-item ${active === 'all' ? 'active' : ''}`} onClick={() => setActive('all')}><strong>Total Balance</strong><strong>{money(totalCashBank(state))}</strong></button>
          <div className="list-section">Cash</div>
          {state.accounts.filter((a) => a.kind === 'cash').map((a) => <Row key={a.id} a={a} />)}
          <div className="list-section row-between">Bank Accounts <button type="button" className="link" onClick={() => setModal('account')}>+ Add New Bank</button></div>
          {state.accounts.filter((a) => a.kind === 'bank').map((a) => <Row key={a.id} a={a} />)}
        </aside>
        <section className="card flush">
          <div className="toolbar pad">
            <strong>{active === 'all' ? 'All transactions' : name(active)}</strong>
            <DateRange value={range} onChange={setRange} />
            <span className="spacer" />
            <Btn variant="ghost" icon="download" onClick={exportCsv}>Export</Btn>
          </div>
          <div className="table-wrap">
            <table className="table stack">
              <thead><tr><th>Date</th><th>Type</th><th>Account</th><th>Party / Note</th><th>Mode</th><th className="num">Amount</th></tr></thead>
              <tbody>{txns.map((t) => (
                <tr key={t.id}>
                  <td>{fmtDate(t.date)}</td><td>{t.type} {t.ref && <span className="muted">#{t.ref}</span>}</td><td>{name(t.accountId)}</td><td>{t.party}</td><td>{t.mode}</td>
                  <td className={`num ${t.amount > 0 ? 'ok-text' : 'bad-text'}`}>{t.amount > 0 ? '+' : '−'} {money(Math.abs(t.amount))}</td>
                </tr>
              ))}</tbody>
            </table>
            {txns.length === 0 && <Empty icon="bank" title="No Transactions" text="You don't have any transactions in the selected period." />}
          </div>
        </section>
      </div>
      {modal === 'account' && <AccountForm onClose={() => setModal(null)} onSave={(a) => { dispatch({ type: 'account/save', account: a }); toast('Account added') }} />}
      {modal === 'adjust' && <AdjustForm accounts={state.accounts} onClose={() => setModal(null)} onSave={(t) => { dispatch({ type: 'banktxn/add', txn: t }); toast('Balance updated') }} />}
      {modal === 'transfer' && <TransferForm accounts={state.accounts} onClose={() => setModal(null)} onSave={(t) => { dispatch({ type: 'banktxn/add', txn: t }); toast('Transfer recorded') }} />}
    </div>
  )
}

function AccountForm({ onClose, onSave }) {
  const [f, setF] = useState({ kind: 'bank', name: '', accountNo: '', ifsc: '', holder: '', upi: '', opening: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <Modal title="Add Bank Account" onClose={onClose} width={600} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.name} onClick={() => { onSave({ ...f, opening: Number(f.opening) || 0 }); onClose() }}>Save</Btn>
    </>}>
      <div className="grid-2">
        <Field label="Account Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="ex: ICICI Current A/c" autoFocus /></Field>
        <Field label="Opening Balance"><input className="input" type="number" value={f.opening} onChange={set('opening')} /></Field>
        <Field label="Bank Account Number"><input className="input" value={f.accountNo} onChange={set('accountNo')} /></Field>
        <Field label="IFSC Code"><input className="input" value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value.toUpperCase() })} /></Field>
        <Field label="Account Holder's Name"><input className="input" value={f.holder} onChange={set('holder')} /></Field>
        <Field label="UPI ID"><input className="input" value={f.upi} onChange={set('upi')} /></Field>
      </div>
    </Modal>
  )
}

function AdjustForm({ accounts, onClose, onSave }) {
  const [f, setF] = useState({ type: 'add', accountId: accounts[0]?.id, amount: '', date: today(), note: '' })
  return (
    <Modal title="Add / Reduce Money" onClose={onClose} width={520} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!Number(f.amount)} onClick={() => { onSave({ ...f, amount: Number(f.amount) }); onClose() }}>Save</Btn>
    </>}>
      <Segmented value={f.type} onChange={(x) => setF({ ...f, type: x })} options={[{ value: 'add', label: 'Add Money' }, { value: 'reduce', label: 'Reduce Money' }]} />
      <div className="grid-2 mt">
        <Field label="Account"><Select value={f.accountId} onChange={(x) => setF({ ...f, accountId: x })} options={accounts.map((a) => ({ value: a.id, label: a.name }))} /></Field>
        <Field label="Amount" required><input className="input" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Remarks"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Owner capital, bank charges…" /></Field>
      </div>
    </Modal>
  )
}

function TransferForm({ accounts, onClose, onSave }) {
  const [f, setF] = useState({ type: 'transfer', from: accounts[1]?.id || accounts[0].id, to: accounts[0].id, amount: '', date: today(), note: '' })
  const same = f.from === f.to
  const opts = accounts.map((a) => ({ value: a.id, label: a.name }))
  return (
    <Modal title="Transfer Money" onClose={onClose} width={520} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={same || !Number(f.amount)} onClick={() => { onSave({ ...f, amount: Number(f.amount) }); onClose() }}>Transfer</Btn>
    </>}>
      <div className="grid-2">
        <Field label="From"><Select value={f.from} onChange={(x) => setF({ ...f, from: x })} options={opts} /></Field>
        <Field label="To"><Select value={f.to} onChange={(x) => setF({ ...f, to: x })} options={opts} /></Field>
        <Field label="Amount" required><input className="input" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Remarks" className="span-2"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      </div>
      {same && <p className="bad-text small">Pick two different accounts.</p>}
    </Modal>
  )
}

/* ---------------- Expenses ---------------- */
export function ExpensesList() {
  const { state, dispatch } = useData()
  const { go } = useRouter()
  const toast = useToast()
  const [range, setRange] = useState(makeRange('year'))
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState({ k: 'date', dir: 'desc' })
  const [del, setDel] = useState(null)
  const rows = state.expenses
    .filter((e) => inRange(e.date, range) && (!cat || e.category === cat) && (!q || e.category.toLowerCase().includes(q.toLowerCase()) || String(e.number).includes(q) || (e.partyName || '').toLowerCase().includes(q.toLowerCase())))
    .map((e) => ({ ...e, total: expenseTotal(e) }))
    .sort((a, b) => { const d = sort.k === 'amount' ? a.total - b.total : a.date.localeCompare(b.date); return sort.dir === 'asc' ? d : -d })

  return (
    <div className="page">
      <PageHead title="Expenses">
        <Menu trigger={<Btn variant="outline" icon="chart">Reports</Btn>} items={[
          { label: 'Expense Category Report', onClick: () => go('reports-view', { key: 'expense_category' }) },
          { label: 'Expense Transaction Report', onClick: () => go('reports-view', { key: 'expense_txn' }) },
        ]} />
      </PageHead>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search" />
        <DateRange value={range} onChange={setRange} />
        <Select value={cat} onChange={setCat} options={EXPENSE_CATEGORIES} placeholder="All Expenses Categories" />
        <span className="spacer" />
        <Btn icon="plus" onClick={() => go('expense-new')}>Create Expense</Btn>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr><SortTh label="Date" k="date" sort={sort} setSort={setSort} /><th>Expense Number</th><th>Party Name</th><th>Category</th><SortTh label="Amount" k="amount" sort={sort} setSort={setSort} className="num" /><th /></tr></thead>
          <tbody>{rows.map((e) => (
            <tr key={e.id} className="clickable" onClick={() => go('expense-new', { id: e.id })}>
              <td>{fmtDate(e.date)}</td><td>{e.number}</td><td>{e.partyName || '-'}</td><td>{e.category}</td><td className="num">{money(e.total)}</td>
              <td onClick={(x) => x.stopPropagation()}><RowMenu items={[
                { label: 'Edit', icon: 'edit', onClick: () => go('expense-new', { id: e.id }) },
                { label: 'Delete', icon: 'trash', danger: true, onClick: () => setDel(e) },
              ]} /></td>
            </tr>
          ))}</tbody>
          {rows.length > 0 && <tfoot><tr className="total-row"><td colSpan={4}>Total</td><td className="num">{money(rows.reduce((s, e) => s + e.total, 0))}</td><td /></tr></tfoot>}
        </table>
        {rows.length === 0 && <Empty icon="wallet" action={<Btn icon="plus" onClick={() => go('expense-new')}>Create Expense</Btn>} />}
      </div></div>
      {del && <Confirm danger title={`Delete expense ${del.number}?`} okLabel="Delete" text="Cash/bank balance is restored." onClose={() => setDel(null)} onOk={() => { dispatch({ type: 'expense/delete', id: del.id }); toast('Deleted') }} />}
    </div>
  )
}

export function ExpenseForm() {
  const { state, dispatch } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const existing = route.params.id ? state.expenses.find((e) => e.id === route.params.id) : null
  const banks = state.accounts.filter((a) => a.kind === 'bank')
  const [f, setF] = useState(existing || { gst: false, category: '', date: today(), mode: 'Cash', accountId: 'cash', originalNo: '', partyName: '', note: '', items: [{ name: '', qty: 1, rate: '' }] })
  const [err, setErr] = useState('')
  const total = expenseTotal({ ...f, items: f.items.map((i) => ({ ...i, qty: Number(i.qty), rate: Number(i.rate) })) })
  const setItem = (i, x) => setF({ ...f, items: f.items.map((it, j) => (j === i ? { ...it, ...x } : it)) })
  const save = () => {
    if (!f.category) { setErr('Pick an expense category'); return }
    if (!(total > 0)) { setErr('Add at least one item with an amount'); return }
    dispatch({ type: 'expense/save', expense: {
      ...f,
      items: f.items.filter((i) => i.name || i.rate).map((i) => ({ ...i, qty: Number(i.qty) || 1, rate: Number(i.rate) || 0 })),
      accountId: f.mode === 'Cash' ? 'cash' : f.accountId === 'cash' ? banks[0]?.id || 'cash' : f.accountId,
    } })
    toast('Expense saved')
    go('expenses')
  }
  return (
    <div className="page">
      <PageHead title={existing ? `Expense #${existing.number}` : 'Create Expense'} back={() => back('expenses')}>
        <Btn variant="ghost" onClick={() => back('expenses')}>Cancel</Btn>
        <Btn onClick={save}>Save</Btn>
      </PageHead>
      {err && <div className="alert-bad">{err}</div>}
      <div className="grid-2 gap-lg">
        <section className="card">
          <div className="boxed"><Toggle checked={f.gst} onChange={(x) => setF({ ...f, gst: x })} label="Expense With GST (18% input credit)" /></div>
          <Field label="Expense Category" required><Select value={f.category} onChange={(x) => setF({ ...f, category: x })} options={EXPENSE_CATEGORIES} placeholder="Select Category" /></Field>
          <Field label="Expense Number"><input className="input" value={existing ? existing.number : state.settings.numbering.expense} disabled /></Field>
          <Field label="Party Name (optional)"><input className="input" value={f.partyName} onChange={(e) => setF({ ...f, partyName: e.target.value })} placeholder="Vendor" /></Field>
        </section>
        <section className="card">
          <div className="grid-2">
            <Field label="Original Invoice Number"><input className="input" value={f.originalNo} onChange={(e) => setF({ ...f, originalNo: e.target.value })} /></Field>
            <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Payment Mode"><Select value={f.mode} onChange={(x) => setF({ ...f, mode: x })} options={PAY_MODES} /></Field>
            {f.mode !== 'Cash' && banks.length > 0 && <Field label="Paid From"><Select value={f.accountId === 'cash' ? banks[0].id : f.accountId} onChange={(x) => setF({ ...f, accountId: x })} options={banks.map((a) => ({ value: a.id, label: a.name }))} /></Field>}
          </div>
          <Field label="Note"><textarea className="input" rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Enter notes" /></Field>
        </section>
      </div>
      <section className="card flush mt">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>No</th><th>Item</th><th className="num">Qty</th><th className="num">Rate (₹)</th><th className="num">Amount</th><th /></tr></thead>
            <tbody>{f.items.map((it, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td><input className="input cell" value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} placeholder="Expense item" /></td>
                <td className="num"><input className="input cell num w-80" type="number" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} /></td>
                <td className="num"><input className="input cell num w-120" type="number" value={it.rate} onChange={(e) => setItem(i, { rate: e.target.value })} /></td>
                <td className="num">{money((Number(it.qty) || 0) * (Number(it.rate) || 0))}</td>
                <td><IconBtn icon="trash" label="Remove" onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="add-row"><button type="button" className="dashed-box grow" onClick={() => setF({ ...f, items: [...f.items, { name: '', qty: 1, rate: '' }] })}>+ Add Item</button></div>
        <div className="subtotal"><span>Total Expense Amount{f.gst ? ' (incl. 18% GST)' : ''}</span><strong>{money(total)}</strong></div>
      </section>
    </div>
  )
}
