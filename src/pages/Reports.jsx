import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, IconBtn, Menu, Empty, Modal, Field, Select, Tabs, DateRange, makeRange, PageHead, useToast, copyText } from '../components/ui'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { DOCS } from '../lib/constants'
import { totalsOf, activeDocs, partyName, paidAgainst, partyBalance, stockOf, stockValue, lowStockItems, cashBankTxns, accountBalance, expenseTotal, allTxns, partyLedger, inRange, openTxn } from '../lib/calc'
import { money, num, fmtDate, today, daysBetween, r2 } from '../lib/format'

const C = (k, label, kind) => ({ k, label, kind })
const sum = (rows, k) => r2(rows.reduce((s, r) => s + (Number(r[k]) || 0), 0))
const withTotals = (rows, keys) => ({ rows, totals: Object.fromEntries(keys.map((k) => [k, sum(rows, k)])) })
const docsIn = (s, types, range) => activeDocs(s.vouchers).filter((v) => types.includes(v.type) && inRange(v.date, range))

function gstRows(s, types, range) {
  return docsIn(s, types, range).map((v) => {
    const t = totalsOf(s, v)
    const p = s.parties.find((x) => x.id === v.partyId)
    const tax = t.split.reduce((a, x) => ({ cgst: a.cgst + x.cgst, sgst: a.sgst + x.sgst, igst: a.igst + x.igst }), { cgst: 0, sgst: 0, igst: 0 })
    return { date: fmtDate(v.date), number: v.number, party: p?.name || 'Cash Sale', gstin: p?.gstin || 'B2C', pos: p?.state || s.business.state, taxable: t.taxable, cgst: r2(tax.cgst), sgst: r2(tax.sgst), igst: r2(tax.igst), total: t.total, _id: v.id }
  })
}
function hsnRows(s, types, range) {
  const m = {}
  for (const v of docsIn(s, types, range)) {
    const t = totalsOf(s, v)
    for (const l of t.lines) {
      const k = `${l.hsn}|${l.gstRate}`
      m[k] = m[k] || { hsn: l.hsn || '-', desc: l.name, uqc: l.unit, rate: l.gstRate, qty: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, total: 0 }
      m[k].qty += Number(l.qty)
      m[k].taxable = r2(m[k].taxable + l.taxable)
      if (t.interState) m[k].igst = r2(m[k].igst + l.tax)
      else { m[k].cgst = r2(m[k].cgst + l.tax / 2); m[k].sgst = r2(m[k].sgst + l.tax / 2) }
      m[k].total = r2(m[k].total + l.amount)
    }
  }
  return Object.values(m)
}
const GST_COLS = [C('date', 'Date'), C('number', 'Invoice No'), C('party', 'Party'), C('gstin', 'GSTIN'), C('pos', 'Place of Supply'), C('taxable', 'Taxable Value', 'money'), C('cgst', 'CGST', 'money'), C('sgst', 'SGST', 'money'), C('igst', 'IGST', 'money'), C('total', 'Invoice Value', 'money')]
const HSN_COLS = [C('hsn', 'HSN/SAC'), C('desc', 'Description'), C('uqc', 'UQC'), C('qty', 'Total Qty', 'num'), C('rate', 'Rate %', 'num'), C('taxable', 'Taxable Value', 'money'), C('cgst', 'CGST', 'money'), C('sgst', 'SGST', 'money'), C('igst', 'IGST', 'money'), C('total', 'Total Value', 'money')]

function profitLoss(s, range) {
  const taxable = (types) => docsIn(s, types, range).reduce((a, v) => a + totalsOf(s, v).taxable, 0)
  const tax = (types) => docsIn(s, types, range).reduce((a, v) => a + totalsOf(s, v).tax, 0)
  const sales = taxable(['sales_invoice'])
  const salesRet = taxable(['sales_return', 'credit_note'])
  const purch = taxable(['purchase_invoice'])
  const purRet = taxable(['purchase_return', 'debit_note'])
  const closing = stockValue(s)
  const opening = r2(s.items.reduce((a, i) => a + (i.opening || 0) * i.purchasePrice, 0))
  const gross = r2(sales - salesRet - purch + purRet - opening + closing)
  const exp = s.expenses.filter((e) => inRange(e.date, range)).reduce((a, e) => a + expenseTotal(e), 0)
  return {
    rows: [
      { p: 'Sale (+)', a: sales }, { p: 'Cr. Note / Sale Return (−)', a: -salesRet }, { p: 'Purchase (−)', a: -purch },
      { p: 'Dr. Note / Purchase Return (+)', a: purRet }, { p: 'Tax Payable (reference)', a: -r2(tax(['sales_invoice'])) },
      { p: 'Tax Receivable (reference)', a: r2(tax(['purchase_invoice'])) }, { p: 'Opening Stock (−)', a: -opening },
      { p: 'Closing Stock (+)', a: closing }, { p: 'Gross Profit', a: gross, strong: true }, { p: 'Other Income (+)', a: 0 },
      { p: 'Indirect Expenses (−)', a: -r2(exp) }, { p: 'Net Profit', a: r2(gross - exp), strong: true },
    ].map((r) => ({ ...r, a: r2(r.a) })),
    note: 'Tax lines are shown for reference and excluded from profit.',
  }
}

function balanceSheet(s) {
  let debtors = 0
  let creditors = 0
  for (const p of s.parties) {
    const b = partyBalance(s, p.id)
    if (b > 0) debtors += b
    else creditors -= b
  }
  const cash = s.accounts.filter((a) => a.kind === 'cash').reduce((a, x) => a + accountBalance(s, x.id), 0)
  const bank = s.accounts.filter((a) => a.kind === 'bank').reduce((a, x) => a + accountBalance(s, x.id), 0)
  const stock = stockValue(s)
  const outTax = activeDocs(s.vouchers).filter((v) => v.type === 'sales_invoice').reduce((a, v) => a + totalsOf(s, v).tax, 0)
  const inTax = activeDocs(s.vouchers).filter((v) => v.type === 'purchase_invoice').reduce((a, v) => a + totalsOf(s, v).tax, 0)
  const gstPay = r2(Math.max(0, outTax - inTax))
  const assets = r2(debtors + cash + bank + stock + Math.max(0, inTax - outTax))
  const liab = r2(creditors + gstPay)
  return {
    rows: [
      { p: 'ASSETS', a: null, strong: true }, { p: 'Sundry Debtors (Receivables)', a: r2(debtors) }, { p: 'Cash in Hand', a: r2(cash) },
      { p: 'Bank Accounts', a: r2(bank) }, { p: 'Closing Stock', a: stock }, { p: 'Input Tax Credit', a: r2(Math.max(0, inTax - outTax)) },
      { p: 'Total Assets', a: assets, strong: true }, { p: 'LIABILITIES', a: null, strong: true },
      { p: 'Sundry Creditors (Payables)', a: r2(creditors) }, { p: 'GST Payable', a: gstPay },
      { p: "Owner's Equity / Capital (balancing)", a: r2(assets - liab) }, { p: 'Total Liabilities + Equity', a: assets, strong: true },
    ],
  }
}

export const REPORTS = [
  { key: 'gstr1', group: 'GST', name: 'GSTR-1 (Sales)', cols: GST_COLS, tabs: true, run: (s, r) => withTotals(gstRows(s, ['sales_invoice'], r), ['taxable', 'cgst', 'sgst', 'igst', 'total']) },
  { key: 'gstr2', group: 'GST', name: 'GSTR-2 (Purchase)', cols: GST_COLS, run: (s, r) => withTotals(gstRows(s, ['purchase_invoice'], r), ['taxable', 'cgst', 'sgst', 'igst', 'total']) },
  { key: 'gstr3b', group: 'GST', name: 'GSTR-3b', cols: [C('p', 'Nature of Supplies'), C('taxable', 'Taxable Value', 'money'), C('igst', 'IGST', 'money'), C('cgst', 'CGST', 'money'), C('sgst', 'SGST', 'money')],
    run: (s, r) => {
      const agg = (rows) => ({ taxable: sum(rows, 'taxable'), igst: sum(rows, 'igst'), cgst: sum(rows, 'cgst'), sgst: sum(rows, 'sgst') })
      const out = agg(gstRows(s, ['sales_invoice'], r))
      const ret = agg(gstRows(s, ['sales_return', 'credit_note'], r))
      const itc = agg(gstRows(s, ['purchase_invoice'], r))
      const net = { taxable: out.taxable - ret.taxable, igst: out.igst - ret.igst - itc.igst, cgst: out.cgst - ret.cgst - itc.cgst, sgst: out.sgst - ret.sgst - itc.sgst }
      return { rows: [
        { p: '3.1(a) Outward taxable supplies', ...out }, { p: 'Less: Credit notes / returns', ...ret },
        { p: '4(A)(5) Eligible ITC — all other ITC', ...itc },
        { p: 'Net tax payable (cash ledger)', ...Object.fromEntries(Object.entries(net).map(([k, x]) => [k, r2(Math.max(0, x))])), strong: true },
      ] }
    } },
  { key: 'gst_purchase_hsn', group: 'GST', name: 'GST Purchase (With HSN)', cols: HSN_COLS, run: (s, r) => withTotals(hsnRows(s, ['purchase_invoice'], r), ['taxable', 'cgst', 'sgst', 'igst', 'total']) },
  { key: 'gst_sales_hsn', group: 'GST', name: 'GST Sales (With HSN)', cols: HSN_COLS, run: (s, r) => withTotals(hsnRows(s, ['sales_invoice'], r), ['taxable', 'cgst', 'sgst', 'igst', 'total']) },
  { key: 'hsn_sales', group: 'GST', name: 'HSN Wise Sales Summary', cols: HSN_COLS.filter((c) => c.k !== 'desc'), run: (s, r) => withTotals(hsnRows(s, ['sales_invoice'], r), ['qty', 'taxable', 'total']) },
  { key: 'tcs_payable', group: 'GST', name: 'TCS Payable', cols: [C('date', 'Date'), C('number', 'Invoice'), C('party', 'Party'), C('rate', 'Rate %', 'num'), C('tcs', 'TCS', 'money')],
    run: (s, r) => withTotals(docsIn(s, ['sales_invoice'], r).filter((v) => v.tcs).map((v) => ({ date: fmtDate(v.date), number: v.number, party: partyName(s, v.partyId), rate: v.tcsRate, tcs: totalsOf(s, v).tcs, _id: v.id })), ['tcs']), empty: 'No invoices with TCS in this period.' },

  { key: 'audit', group: 'Transaction', name: 'Audit Trail', noRange: true, cols: [C('at', 'Date & Time'), C('user', 'User'), C('action', 'Action'), C('doc', 'Document')],
    run: (s) => ({ rows: s.activity.slice().sort((a, b) => b.at.localeCompare(a.at)).map((a) => ({ ...a, at: `${fmtDate(a.at.slice(0, 10))} ${a.at.slice(11, 16)}` })) }) },
  { key: 'balance_sheet', group: 'Transaction', name: 'Balance Sheet', noRange: true, cols: [C('p', 'Particulars'), C('a', 'Amount', 'money')], run: (s) => balanceSheet(s) },
  { key: 'bill_profit', group: 'Transaction', name: 'Bill Wise Profit', cols: [C('date', 'Date'), C('number', 'Invoice No'), C('party', 'Party'), C('sales', 'Sales (excl. tax)', 'money'), C('cost', 'Purchase Cost', 'money'), C('profit', 'Profit', 'money')],
    run: (s, r) => withTotals(docsIn(s, ['sales_invoice'], r).map((v) => {
      const t = totalsOf(s, v)
      const cost = r2(t.lines.reduce((a, l) => a + (s.items.find((i) => i.id === l.itemId)?.purchasePrice || 0) * l.qty, 0))
      return { date: fmtDate(v.date), number: v.number, party: partyName(s, v.partyId), sales: t.taxable, cost, profit: r2(t.taxable - cost), _id: v.id }
    }), ['sales', 'cost', 'profit']) },
  { key: 'cash_bank', group: 'Transaction', name: 'Cash and Bank Report (All Payments)', cols: [C('date', 'Date'), C('account', 'Account'), C('type', 'Type'), C('ref', 'Ref No'), C('party', 'Party / Note'), C('in', 'Money In', 'money'), C('out', 'Money Out', 'money')],
    run: (s, r) => withTotals(cashBankTxns(s).filter((t) => inRange(t.date, r)).map((t) => ({ date: fmtDate(t.date), account: s.accounts.find((a) => a.id === t.accountId)?.name, type: t.type, ref: t.ref, party: t.party, in: t.amount > 0 ? t.amount : 0, out: t.amount < 0 ? -t.amount : 0 })), ['in', 'out']) },
  { key: 'daybook', group: 'Transaction', name: 'Daybook', defaultRange: 'month', cols: [C('date', 'Date'), C('type', 'Transaction Type'), C('number', 'Number'), C('party', 'Party'), C('amount', 'Amount', 'money'), C('status', 'Status / Mode')],
    run: (s, r) => ({ rows: allTxns(s).filter((t) => inRange(t.date, r)).map((t) => ({ ...t, date: fmtDate(t.date), status: t.status.label, _txn: t })) }) },
  { key: 'expense_category', group: 'Transaction', name: 'Expense Category Report', cols: [C('category', 'Category'), C('count', 'Entries', 'num'), C('amount', 'Amount', 'money')],
    run: (s, r) => {
      const m = {}
      for (const e of s.expenses.filter((x) => inRange(x.date, r))) {
        m[e.category] = m[e.category] || { category: e.category, count: 0, amount: 0 }
        m[e.category].count += 1
        m[e.category].amount = r2(m[e.category].amount + expenseTotal(e))
      }
      return withTotals(Object.values(m), ['count', 'amount'])
    } },
  { key: 'expense_txn', group: 'Transaction', name: 'Expense Transaction Report', cols: [C('date', 'Date'), C('number', 'Expense No'), C('category', 'Category'), C('mode', 'Mode'), C('amount', 'Amount', 'money')],
    run: (s, r) => withTotals(s.expenses.filter((e) => inRange(e.date, r)).map((e) => ({ date: fmtDate(e.date), number: e.number, category: e.category, mode: e.mode, amount: expenseTotal(e) })), ['amount']) },
  { key: 'pnl', group: 'Transaction', name: 'Profit And Loss Report', cols: [C('p', 'Particulars'), C('a', 'Amount', 'money')], run: (s, r) => profitLoss(s, r) },
  { key: 'purchase_summary', group: 'Transaction', name: 'Purchase Summary', cols: [C('date', 'Date'), C('number', 'Bill No'), C('party', 'Supplier'), C('total', 'Amount', 'money'), C('paid', 'Paid', 'money'), C('due', 'Balance', 'money')],
    run: (s, r) => withTotals(docsIn(s, ['purchase_invoice'], r).map((v) => { const t = totalsOf(s, v).total; const p = paidAgainst(s, v); return { date: fmtDate(v.date), number: v.number, party: partyName(s, v.partyId), total: t, paid: p, due: r2(t - p), _id: v.id } }), ['total', 'paid', 'due']) },
  { key: 'sales_summary', group: 'Transaction', name: 'Sales Summary', cols: [C('date', 'Date'), C('number', 'Invoice No'), C('party', 'Party'), C('total', 'Amount', 'money'), C('paid', 'Received', 'money'), C('due', 'Balance', 'money')],
    run: (s, r) => withTotals(docsIn(s, ['sales_invoice'], r).map((v) => { const t = totalsOf(s, v).total; const p = paidAgainst(s, v); return { date: fmtDate(v.date), number: v.number, party: partyName(s, v.partyId), total: t, paid: p, due: r2(t - p), _id: v.id } }), ['total', 'paid', 'due']) },

  { key: 'item_by_party', group: 'Item', name: 'Item Report By Party', needsItem: true, cols: [C('item', 'Item'), C('party', 'Party'), C('qty', 'Qty Sold', 'num'), C('amount', 'Amount (excl. tax)', 'money')],
    run: (s, r, o) => {
      const m = {}
      for (const v of docsIn(s, ['sales_invoice'], r)) for (const l of v.lines) {
        if (o.itemId && l.itemId !== o.itemId) continue
        const k = `${l.itemId}|${v.partyId}`
        m[k] = m[k] || { item: l.name, party: partyName(s, v.partyId), qty: 0, amount: 0 }
        m[k].qty += Number(l.qty)
        m[k].amount = r2(m[k].amount + l.qty * l.price)
      }
      return withTotals(Object.values(m), ['qty', 'amount'])
    } },
  { key: 'item_sp_summary', group: 'Item', name: 'Item Sales and Purchase Summary', cols: [C('item', 'Item'), C('soldQty', 'Sales Qty', 'num'), C('soldAmt', 'Sales Amount', 'money'), C('purQty', 'Purchase Qty', 'num'), C('purAmt', 'Purchase Amount', 'money')],
    run: (s, r) => {
      const m = Object.fromEntries(s.items.map((i) => [i.id, { item: i.name, soldQty: 0, soldAmt: 0, purQty: 0, purAmt: 0 }]))
      for (const v of docsIn(s, ['sales_invoice', 'purchase_invoice'], r)) for (const l of v.lines) {
        const x = m[l.itemId]
        if (!x) continue
        if (v.type === 'sales_invoice') { x.soldQty += +l.qty; x.soldAmt = r2(x.soldAmt + l.qty * l.price) } else { x.purQty += +l.qty; x.purAmt = r2(x.purAmt + l.qty * l.price) }
      }
      return withTotals(Object.values(m), ['soldAmt', 'purAmt'])
    } },
  { key: 'low_stock', group: 'Item', name: 'Low Stock Summary', noRange: true, cols: [C('item', 'Item'), C('stock', 'Current Stock', 'num'), C('low', 'Low Stock Level', 'num'), C('unit', 'Unit')],
    run: (s) => ({ rows: lowStockItems(s).map((i) => ({ item: i.name, stock: stockOf(s, i.id), low: i.lowStock, unit: i.unit })) }) },
  { key: 'rate_list', group: 'Item', name: 'Rate List', noRange: true, cols: [C('item', 'Item'), C('code', 'Code'), C('mrp', 'MRP', 'money'), C('sales', 'Sales Price', 'money'), C('wholesale', 'Wholesale', 'money'), C('gst', 'GST %', 'num')],
    run: (s) => ({ rows: s.items.map((i) => ({ item: i.name, code: i.code, mrp: i.mrp, sales: i.salesPrice, wholesale: i.wholesalePrice, gst: i.gstRate })) }) },
  { key: 'stock_detail', group: 'Item', name: 'Stock Detail Report', cols: [C('item', 'Item'), C('opening', 'Opening', 'num'), C('in', 'Qty In', 'num'), C('out', 'Qty Out', 'num'), C('closing', 'Closing', 'num')],
    run: (s, r) => ({ rows: s.items.filter((i) => i.type === 'product').map((i) => {
      let qin = 0
      let qout = 0
      for (const v of docsIn(s, Object.keys(DOCS), r)) {
        const sign = DOCS[v.type].stock
        for (const l of v.lines) if (l.itemId === i.id && sign) { if (sign > 0) qin += +l.qty; else qout += +l.qty }
      }
      const closing = stockOf(s, i.id)
      return { item: i.name, opening: r2(closing - qin + qout), in: qin, out: qout, closing }
    }) }) },
  { key: 'stock_summary', group: 'Item', name: 'Stock Summary', noRange: true, cols: [C('item', 'Item'), C('code', 'Code'), C('stock', 'Stock Qty', 'num'), C('unit', 'Unit'), C('price', 'Purchase Price', 'money'), C('value', 'Stock Value', 'money')],
    run: (s) => withTotals(s.items.filter((i) => i.type === 'product').map((i) => { const q = stockOf(s, i.id); return { item: i.name, code: i.code, stock: q, unit: i.unit, price: i.purchasePrice, value: r2(q * i.purchasePrice) } }), ['value']) },

  { key: 'ageing', group: 'Party', name: 'Receivable Ageing Report', noRange: true, cols: [C('party', 'Party'), C('b0', '0–30 days', 'money'), C('b30', '31–60 days', 'money'), C('b60', '61–90 days', 'money'), C('b90', '90+ days', 'money'), C('total', 'Total Due', 'money')],
    run: (s) => {
      const m = {}
      for (const v of activeDocs(s.vouchers).filter((x) => x.type === 'sales_invoice')) {
        const due = r2(totalsOf(s, v).total - paidAgainst(s, v))
        if (due <= 0.5) continue
        const age = daysBetween(v.dueDate || v.date, today())
        const b = age <= 30 ? 'b0' : age <= 60 ? 'b30' : age <= 90 ? 'b60' : 'b90'
        m[v.partyId] = m[v.partyId] || { party: partyName(s, v.partyId), b0: 0, b30: 0, b60: 0, b90: 0, total: 0 }
        m[v.partyId][b] = r2(m[v.partyId][b] + due)
        m[v.partyId].total = r2(m[v.partyId].total + due)
      }
      return withTotals(Object.values(m), ['b0', 'b30', 'b60', 'b90', 'total'])
    } },
  { key: 'party_by_item', group: 'Party', name: 'Party Report By Item', needsParty: true, cols: [C('item', 'Item'), C('qty', 'Qty', 'num'), C('amount', 'Amount (excl. tax)', 'money')],
    run: (s, r, o) => {
      const m = {}
      for (const v of docsIn(s, ['sales_invoice', 'purchase_invoice'], r).filter((x) => !o.partyId || x.partyId === o.partyId)) for (const l of v.lines) {
        m[l.name] = m[l.name] || { item: l.name, qty: 0, amount: 0 }
        m[l.name].qty += +l.qty
        m[l.name].amount = r2(m[l.name].amount + l.qty * l.price)
      }
      return withTotals(Object.values(m), ['qty', 'amount'])
    } },
  { key: 'party_statement', group: 'Party', name: 'Party Statement (Ledger)', needsParty: true, cols: [C('date', 'Date'), C('type', 'Voucher'), C('number', 'Number'), C('debit', 'Debit', 'money'), C('credit', 'Credit', 'money'), C('balance', 'Balance', 'money')],
    run: (s, r, o) => {
      const pid = o.partyId || s.parties[0]?.id
      if (!pid) return { rows: [] }
      const l = partyLedger(s, pid, r)
      return {
        rows: [{ date: '', type: 'Opening Balance', number: '', debit: '', credit: '', balance: l.opening },
          ...l.rows.map((x) => ({ ...x, date: fmtDate(x.date), _txn: x.kind === 'voucher' ? { kind: 'voucher', id: x.id } : { kind: 'payment', id: x.id, vtype: x.vtype } }))],
        totals: { debit: l.debit, credit: l.credit, balance: l.closing },
      }
    } },
  { key: 'party_outstanding', group: 'Party', name: 'Party Wise Outstanding', noRange: true, cols: [C('party', 'Party'), C('type', 'Type'), C('phone', 'Mobile'), C('collect', 'To Collect', 'money'), C('pay', 'To Pay', 'money')],
    run: (s) => withTotals(s.parties.map((p) => { const b = partyBalance(s, p.id); return { party: p.name, type: p.type, phone: p.phone, collect: b > 0 ? b : 0, pay: b < 0 ? -b : 0 } }).filter((x) => x.collect || x.pay), ['collect', 'pay']) },
  { key: 'sales_by_category', group: 'Party', name: 'Sales Summary - Category Wise', cols: [C('category', 'Party Category'), C('count', 'Invoices', 'num'), C('amount', 'Sales', 'money')],
    run: (s, r) => {
      const m = {}
      for (const v of docsIn(s, ['sales_invoice'], r)) {
        const c = s.parties.find((p) => p.id === v.partyId)?.category || 'Uncategorised'
        m[c] = m[c] || { category: c, count: 0, amount: 0 }
        m[c].count += 1
        m[c].amount = r2(m[c].amount + totalsOf(s, v).total)
      }
      return withTotals(Object.values(m), ['count', 'amount'])
    } },
]

const GROUPS = ['GST', 'Transaction', 'Item', 'Party']
const FILTERS = {
  Party: ['party_statement', 'party_outstanding', 'ageing', 'party_by_item', 'sales_by_category'],
  Category: ['sales_by_category', 'expense_category'],
  'Payment Collection': ['cash_bank', 'ageing', 'party_outstanding'],
  Item: ['stock_summary', 'stock_detail', 'item_sp_summary', 'low_stock', 'rate_list', 'item_by_party'],
  'Invoice Details': ['sales_summary', 'purchase_summary', 'bill_profit', 'gstr1'],
  Summary: ['pnl', 'balance_sheet', 'daybook', 'gstr3b'],
}

export function ReportsHome() {
  const { state, dispatch } = useData()
  const { go } = useRouter()
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [sharing, setSharing] = useState(false)
  const ref = useRef(null)
  const fav = state.settings.favReports || []
  useEffect(() => {
    const on = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); ref.current?.focus() } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const match = (r) => (!filter || FILTERS[filter].includes(r.key)) && (!q || r.name.toLowerCase().includes(q.toLowerCase()))
  const toggleFav = (k) => dispatch({ type: 'settings/update', patch: { favReports: fav.includes(k) ? fav.filter((x) => x !== k) : [...fav, k] } })
  const Col = ({ title, icon, list }) => (
    <section className="rep-col">
      <h3><Icon name={icon} size={16} />{title}</h3>
      {list.length === 0 && <p className="muted small">No reports match.</p>}
      {list.map((r) => (
        <div key={r.key} className="rep-link">
          <button type="button" className="link-plain" onClick={() => go('reports-view', { key: r.key })}>{r.name}</button>
          <button type="button" className={`star ${fav.includes(r.key) ? 'on' : ''}`} aria-label={fav.includes(r.key) ? 'Remove from favourites' : 'Add to favourites'} onClick={() => toggleFav(r.key)}><Icon name="star" size={15} /></button>
        </div>
      ))}
    </section>
  )
  return (
    <div className="page">
      <PageHead title="Reports">
        <div className="search"><Icon name="search" size={16} /><input ref={ref} className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find report (Ctrl + F)" /></div>
        <Btn icon="share" onClick={() => setSharing(true)}>CA Reports Sharing</Btn>
      </PageHead>
      <div className="chips">
        <span className="muted small">Filter by</span>
        {Object.keys(FILTERS).map((f) => <button key={f} type="button" className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(filter === f ? '' : f)}>{f}</button>)}
      </div>
      <div className="rep-grid">
        <Col title="Favourite" icon="star" list={REPORTS.filter((r) => fav.includes(r.key) && match(r))} />
        {GROUPS.map((g) => <Col key={g} title={g} icon={{ GST: 'receipt', Transaction: 'file', Item: 'box', Party: 'users' }[g]} list={REPORTS.filter((r) => r.group === g && match(r))} />)}
      </div>
      {sharing && <CaShare onClose={() => setSharing(false)} />}
    </div>
  )
}

export function CaShare({ onClose }) {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [f, setF] = useState(state.ca || { name: '', phone: '', email: '', reports: ['gstr1', 'gstr2', 'gstr3b', 'pnl', 'balance_sheet'], frequency: 'Monthly' })
  return (
    <Modal title="CA Reports Sharing" onClose={onClose} width={600} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.email && !f.phone} onClick={() => { dispatch({ type: 'ca/save', ca: f }); toast('CA details saved'); onClose() }}>Save & Share</Btn>
    </>}>
      <p className="muted small">Save your CA's details and the reports they need on a schedule.</p>
      <div className="grid-2">
        <Field label="CA Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Mobile Number"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Email" required><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Send"><Select value={f.frequency} onChange={(x) => setF({ ...f, frequency: x })} options={['Weekly', 'Monthly', 'Quarterly']} /></Field>
      </div>
      <div className="check-grid">
        {REPORTS.filter((r) => ['GST', 'Transaction'].includes(r.group)).map((r) => (
          <label key={r.key} className="check">
            <input type="checkbox" checked={f.reports.includes(r.key)} onChange={(e) => setF({ ...f, reports: e.target.checked ? [...f.reports, r.key] : f.reports.filter((x) => x !== r.key) })} /> {r.name}
          </label>
        ))}
      </div>
    </Modal>
  )
}

export function ReportView() {
  const { state, dispatch } = useData()
  const { route, go, back } = useRouter()
  const toast = useToast()
  const rep = REPORTS.find((r) => r.key === route.params.key) || REPORTS[0]
  const [range, setRange] = useState(makeRange(rep.defaultRange || 'year'))
  const [partyId, setPartyId] = useState(state.parties[0]?.id)
  const [itemId, setItemId] = useState('')
  const [tab, setTab] = useState('b2b')
  const fav = (state.settings.favReports || []).includes(rep.key)
  const res = useMemo(() => rep.run(state, rep.noRange ? null : range, { partyId, itemId }), [rep, state, range, partyId, itemId])
  let rows = res.rows
  if (rep.tabs) rows = rows.filter((r) => (tab === 'b2b' ? r.gstin !== 'B2C' : r.gstin === 'B2C'))
  const fmt = (c, val) => (val === '' || val == null ? '' : c.kind === 'money' ? money(val) : c.kind === 'num' ? num(val) : val)
  const csv = () => [rep.cols.map((c) => c.label).join(','), ...rows.map((r) => rep.cols.map((c) => `"${String(r[c.k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
  const download = () => {
    const blob = new Blob([csv()], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${rep.key}-${today()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const open = (r) => (r._txn ? openTxn(go, r._txn) : r._id ? go('voucher-view', { id: r._id }) : null)

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-title">
          <IconBtn icon="arrowLeft" label="Back" onClick={() => back('reports')} />
          <h1>{rep.name}</h1>
          <button type="button" className={`fav-pill ${fav ? 'on' : ''}`} onClick={() => dispatch({ type: 'settings/update', patch: { favReports: fav ? state.settings.favReports.filter((x) => x !== rep.key) : [...(state.settings.favReports || []), rep.key] } })}>
            <Icon name="star" size={14} /> Favourite
          </button>
        </div>
        <div className="page-actions">
          <Menu trigger={<Btn variant="outline" icon="download">Download ▾</Btn>} items={[
            { label: 'Download CSV (Excel)', onClick: download },
            { label: 'Copy as CSV', onClick: () => copyText(csv(), toast, 'Copied as CSV — paste into Excel') },
          ]} />
          <Btn variant="outline" icon="printer" onClick={() => window.print()}>Print PDF</Btn>
        </div>
      </header>
      <div className="toolbar">
        {!rep.noRange && <DateRange value={range} onChange={setRange} />}
        {rep.needsParty && <Select value={partyId} onChange={setPartyId} options={state.parties.map((p) => ({ value: p.id, label: p.name }))} aria-label="Party" />}
        {rep.needsItem && <Select value={itemId} onChange={setItemId} placeholder="All items" options={state.items.map((i) => ({ value: i.id, label: i.name }))} aria-label="Item" />}
        {rep.tabs && <Tabs value={tab} onChange={setTab} tabs={[{ key: 'b2b', label: 'B2B Invoices – 4A, 4B' }, { key: 'b2c', label: 'B2C (Large & Small) – 5, 7' }]} />}
      </div>
      <div className="card flush print-area"><div className="table-wrap">
        <table className="table report">
          <thead><tr>{rep.cols.map((c) => <th key={c.k} className={c.kind ? 'num' : ''}>{c.label}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} className={`${r.strong ? 'total-row' : ''} ${r._id || r._txn ? 'clickable' : ''}`} onClick={() => open(r)}>
              {rep.cols.map((c) => <td key={c.k} className={`${c.kind ? 'num' : ''} ${c.kind === 'money' && Number(r[c.k]) < 0 ? 'bad-text' : ''}`}>{fmt(c, r[c.k])}</td>)}
            </tr>
          ))}</tbody>
          {res.totals && rows.length > 0 && !rep.tabs && (
            <tfoot><tr className="total-row">{rep.cols.map((c, i) => <td key={c.k} className={c.kind ? 'num' : ''}>{i === 0 ? 'Total' : res.totals[c.k] != null ? fmt(c, res.totals[c.k]) : ''}</td>)}</tr></tfoot>
          )}
        </table>
        {rows.length === 0 && <Empty icon="chart" title="No data for this period" text={rep.empty} />}
      </div></div>
      {res.note && <p className="muted small">{res.note}</p>}
    </div>
  )
}
