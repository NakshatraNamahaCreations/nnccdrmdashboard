// Business logic: totals, GST split, balances, stock, ledgers.
import { DOCS, PAYMENTS } from './constants'
import { r2, today, daysBetween, fmtDate } from './format'

export const exclusivePrice = (price, rate, inclusive) => (inclusive ? r2(price / (1 + rate / 100)) : Number(price) || 0)

export function lineTotals(l) {
  const qty = Number(l.qty) || 0
  const price = Number(l.price) || 0
  const gross = qty * price
  const discount = l.discountType === 'amt' ? Number(l.discount) || 0 : (gross * (Number(l.discount) || 0)) / 100
  const taxable = Math.max(0, gross - discount)
  const tax = (taxable * (Number(l.gstRate) || 0)) / 100
  return { gross: r2(gross), discount: r2(discount), taxable: r2(taxable), tax: r2(tax), amount: r2(taxable + tax) }
}

export function calcTotals(v, interState = false) {
  const lines = (v.lines || []).map((l) => ({ ...l, ...lineTotals(l) }))
  const charges = (v.charges || []).map((c) => {
    const amt = Number(c.amount) || 0
    const tax = r2((amt * (Number(c.gstRate) || 0)) / 100)
    return { ...c, taxable: amt, tax, total: r2(amt + tax) }
  })
  const qty = lines.reduce((s, l) => s + (Number(l.qty) || 0), 0)
  const lineDiscount = lines.reduce((s, l) => s + l.discount, 0)
  const taxable = lines.reduce((s, l) => s + l.taxable, 0) + charges.reduce((s, c) => s + c.taxable, 0)
  const tax = lines.reduce((s, l) => s + l.tax, 0) + charges.reduce((s, c) => s + c.tax, 0)
  const gross = taxable + tax
  const billDiscount = v.discount?.type === 'pct' ? (gross * (Number(v.discount.value) || 0)) / 100 : Number(v.discount?.value) || 0
  const afterDisc = gross - billDiscount
  const tcs = v.tcs ? (afterDisc * (Number(v.tcsRate) || 0)) / 100 : 0
  const pre = afterDisc + tcs
  const roundOff = v.autoRound ? r2(Math.round(pre) - pre) : Number(v.roundOff) || 0
  const total = r2(pre + roundOff)

  const byRate = {}
  for (const x of [
    ...lines.map((l) => ({ r: Number(l.gstRate) || 0, t: l.taxable, x: l.tax })),
    ...charges.map((c) => ({ r: Number(c.gstRate) || 0, t: c.taxable, x: c.tax })),
  ]) {
    byRate[x.r] = byRate[x.r] || { rate: x.r, taxable: 0, tax: 0 }
    byRate[x.r].taxable += x.t
    byRate[x.r].tax += x.x
  }
  const split = Object.values(byRate).map((s) => ({
    ...s,
    taxable: r2(s.taxable),
    igst: interState ? r2(s.tax) : 0,
    cgst: interState ? 0 : r2(s.tax / 2),
    sgst: interState ? 0 : r2(s.tax / 2),
  }))
  return { lines, charges, qty, lineDiscount: r2(lineDiscount), taxable: r2(taxable), tax: r2(tax), billDiscount: r2(billDiscount), tcs: r2(tcs), roundOff, total, split, interState }
}

export const isInterState = (state, partyId) => {
  const p = state.parties.find((x) => x.id === partyId)
  return !!p && !!p.state && p.state !== state.business.state
}

const totalsCache = new WeakMap()
export function totalsOf(state, v) {
  if (totalsCache.has(v)) return totalsCache.get(v)
  const t = calcTotals(v, isInterState(state, v.partyId))
  totalsCache.set(v, t)
  return t
}

export const activeDocs = (list) => list.filter((v) => v.status !== 'cancelled')
export const partyName = (state, id) => state.parties.find((p) => p.id === id)?.name || 'Cash Sale'

export function paidAgainst(state, v) {
  let s = 0
  for (const p of state.payments) for (const x of p.settlements) if (x.voucherId === v.id) s += x.amount
  return r2(s)
}

export function docStatus(state, v) {
  const d = DOCS[v.type]
  if (v.status === 'cancelled') return { key: 'cancelled', label: 'Cancelled' }
  if (d.statusMode === 'open') return v.status === 'closed' ? { key: 'closed', label: 'Closed' } : { key: 'open', label: 'Open' }
  if (d.statusMode !== 'payment') return { key: 'none', label: '-' }
  const total = totalsOf(state, v).total
  const paid = paidAgainst(state, v)
  if (paid >= total - 0.5) return { key: 'paid', label: 'Paid' }
  if (paid > 0) return { key: 'partial', label: 'Partially Paid' }
  return { key: 'unpaid', label: 'Unpaid' }
}

export function dueInfo(state, v) {
  if (!v.dueDate) return null
  if (['paid', 'cancelled', 'closed'].includes(docStatus(state, v).key)) return null
  const d = daysBetween(today(), v.dueDate)
  if (d < 0) return { overdue: true, text: `Overdue by ${-d} days` }
  if (d === 0) return { overdue: false, text: 'Due today' }
  return { overdue: false, text: `Due in ${d} days` }
}

// Positive = party owes us (to collect); negative = we owe them (to pay).
export function partyBalance(state, partyId) {
  const p = state.parties.find((x) => x.id === partyId)
  let b = Number(p?.opening) || 0
  for (const v of activeDocs(state.vouchers)) {
    if (v.partyId !== partyId) continue
    const sign = DOCS[v.type].ledger
    if (sign) b += sign * totalsOf(state, v).total
  }
  for (const pm of state.payments) {
    if (pm.partyId === partyId) b += PAYMENTS[pm.type].ledger * (Number(pm.amount) + Number(pm.discount || 0))
  }
  return r2(b)
}

export function collectPay(state) {
  let collect = 0
  let pay = 0
  for (const p of state.parties) {
    const b = partyBalance(state, p.id)
    if (b > 0) collect += b
    else pay += -b
  }
  return { collect: r2(collect), pay: r2(pay) }
}

export function stockOf(state, itemId) {
  const it = state.items.find((x) => x.id === itemId)
  if (!it || it.type === 'service') return null
  let s = Number(it.opening) || 0
  for (const v of activeDocs(state.vouchers)) {
    const sign = DOCS[v.type].stock
    if (!sign) continue
    for (const l of v.lines) if (l.itemId === itemId) s += sign * (Number(l.qty) || 0)
  }
  for (const a of it.adjustments || []) s += a.qty
  return r2(s)
}

export const stockValue = (state, basis = 'purchase') =>
  r2(state.items.reduce((s, it) => {
    const q = stockOf(state, it.id)
    return q > 0 ? s + q * (basis === 'purchase' ? it.purchasePrice : it.salesPrice) : s
  }, 0))

export const lowStockItems = (state) =>
  state.items.filter((it) => it.type === 'product' && it.lowStock > 0 && stockOf(state, it.id) <= it.lowStock)

export const expenseTotal = (e) => {
  const s = e.items.reduce((a, x) => a + (Number(x.qty) || 0) * (Number(x.rate) || 0), 0)
  return r2(s * (e.gst ? 1.18 : 1))
}

export function cashBankTxns(state) {
  const out = []
  for (const p of state.payments) {
    const sign = p.type === 'payment_in' ? 1 : -1
    out.push({ id: p.id, date: p.date, accountId: p.accountId, type: PAYMENTS[p.type].label, ref: p.number, party: partyName(state, p.partyId), amount: sign * p.amount, mode: p.mode })
  }
  for (const e of state.expenses) {
    out.push({ id: e.id, date: e.date, accountId: e.accountId, type: 'Expense', ref: e.number, party: e.category, amount: -expenseTotal(e), mode: e.mode })
  }
  for (const t of state.bankTxns) {
    if (t.type === 'transfer') {
      out.push({ id: t.id + 'f', date: t.date, accountId: t.from, type: 'Transfer Out', ref: '', party: t.note, amount: -t.amount, mode: 'Transfer' })
      out.push({ id: t.id + 't', date: t.date, accountId: t.to, type: 'Transfer In', ref: '', party: t.note, amount: t.amount, mode: 'Transfer' })
    } else {
      out.push({ id: t.id, date: t.date, accountId: t.accountId, type: t.type === 'add' ? 'Add Money' : 'Reduce Money', ref: '', party: t.note, amount: t.type === 'add' ? t.amount : -t.amount, mode: 'Adjustment' })
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date))
}

export function accountBalance(state, accountId) {
  const a = state.accounts.find((x) => x.id === accountId)
  const moved = cashBankTxns(state).filter((t) => t.accountId === accountId).reduce((s, t) => s + t.amount, 0)
  return r2((Number(a?.opening) || 0) + moved)
}
export const totalCashBank = (state) => r2(state.accounts.reduce((s, a) => s + accountBalance(state, a.id), 0))

export function allTxns(state) {
  const out = []
  for (const v of state.vouchers) {
    out.push({ id: v.id, kind: 'voucher', date: v.date, type: DOCS[v.type].label, vtype: v.type, number: v.number, partyId: v.partyId, party: partyName(state, v.partyId), amount: totalsOf(state, v).total, status: docStatus(state, v) })
  }
  for (const p of state.payments) {
    out.push({ id: p.id, kind: 'payment', date: p.date, type: PAYMENTS[p.type].label, vtype: p.type, number: p.number, partyId: p.partyId, party: partyName(state, p.partyId), amount: p.amount, status: { key: 'none', label: p.mode } })
  }
  for (const e of state.expenses) {
    out.push({ id: e.id, kind: 'expense', date: e.date, type: 'Expense', vtype: 'expense', number: e.number, partyId: null, party: e.category, amount: expenseTotal(e), status: { key: 'none', label: e.mode } })
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || String(b.number).localeCompare(String(a.number)))
}

export function pendingInvoices(state, partyId, type) {
  return state.vouchers
    .filter((v) => v.partyId === partyId && v.type === type && v.status !== 'cancelled')
    .map((v) => ({ v, total: totalsOf(state, v).total, paid: paidAgainst(state, v) }))
    .filter((x) => x.total - x.paid > 0.5)
    .sort((a, b) => a.v.date.localeCompare(b.v.date))
}

export const inRange = (date, range) => (range ? (!range.from || date >= range.from) && (!range.to || date <= range.to) : true)

export function openTxn(go, t) {
  if (t.kind === 'voucher') go('voucher-view', { id: t.id })
  else if (t.kind === 'payment') go(`${t.vtype.replace('_', '-')}-new`, { id: t.id })
  else if (t.kind === 'expense') go('expense-new', { id: t.id })
}

export function partyLedger(state, partyId, range) {
  const p = state.parties.find((x) => x.id === partyId)
  const rows = []
  for (const v of activeDocs(state.vouchers)) {
    if (v.partyId !== partyId) continue
    const sign = DOCS[v.type].ledger
    if (!sign) continue
    const t = totalsOf(state, v).total
    rows.push({ id: v.id, kind: 'voucher', date: v.date, type: DOCS[v.type].label, number: v.number, debit: sign > 0 ? t : 0, credit: sign < 0 ? t : 0 })
  }
  for (const pm of state.payments) {
    if (pm.partyId !== partyId) continue
    const sign = PAYMENTS[pm.type].ledger
    const amt = Number(pm.amount) + Number(pm.discount || 0)
    rows.push({ id: pm.id, kind: 'payment', vtype: pm.type, date: pm.date, type: PAYMENTS[pm.type].label, number: pm.number, mode: pm.mode, debit: sign > 0 ? amt : 0, credit: sign < 0 ? amt : 0 })
  }
  rows.sort((a, b) => a.date.localeCompare(b.date))
  let bal = Number(p?.opening) || 0
  let opening = bal
  const out = []
  for (const r of rows) {
    if (range?.from && r.date < range.from) {
      bal += r.debit - r.credit
      opening = bal
      continue
    }
    if (range?.to && r.date > range.to) continue
    bal += r.debit - r.credit
    out.push({ ...r, balance: r2(bal) })
  }
  return {
    opening: r2(opening),
    rows: out,
    closing: r2(bal),
    debit: r2(out.reduce((s, r) => s + r.debit, 0)),
    credit: r2(out.reduce((s, r) => s + r.credit, 0)),
  }
}

export const lastPriceFor = (state, { type, partyId, itemId, excludeId }) =>
  activeDocs(state.vouchers)
    .filter((v) => v.type === type && v.partyId === partyId && v.id !== excludeId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((v) => v.lines.filter((l) => l.itemId === itemId).map((l) => ({ price: l.price, date: v.date })))[0] || null

export { fmtDate }
