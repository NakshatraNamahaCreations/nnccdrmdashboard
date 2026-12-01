import { useMemo, useState } from 'react'
import { Plus, Download, Trash2, Pencil, Printer } from 'lucide-react'
import { PageHeader, Card, Table, Badge, SearchInput, Modal, Field, EmptyRow } from '../components/ui'
import { useStore } from '../store/StoreContext'
import { exportCSV, printInvoice } from '../utils/export'
import { formatINR, formatINRDec, statusTone, company } from '../data/mockData'

const blankLine = () => ({ item: '', qty: 1, price: 0, gst: 18 })

function addDays(dateStr, days) {
  const d = new Date(dateStr)
  if (isNaN(d)) return dateStr
  d.setDate(d.getDate() + Number(days || 0))
  return d.toISOString().slice(0, 10)
}

export default function Invoices() {
  const { state, add, update, remove } = useStore()
  const invoices = state.invoices
  const catalog = state.items
  const customers = state.parties.filter((p) => p.type === 'Customer')

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [editing, setEditing] = useState(null) // invoice draft or null
  const [confirm, setConfirm] = useState(null)

  const filtered = useMemo(
    () =>
      invoices.filter((i) => {
        const matchQuery = `${i.id} ${i.party}`.toLowerCase().includes(query.toLowerCase())
        const matchFilter = filter === 'All' || i.status === filter
        return matchQuery && matchFilter
      }),
    [invoices, query, filter],
  )

  const summary = {
    total: invoices.reduce((a, i) => a + i.amount, 0),
    paid: invoices.reduce((a, i) => a + i.paid, 0),
    unpaid: invoices.reduce((a, i) => a + (i.amount - i.paid), 0),
  }

  const openNew = () =>
    setEditing({
      party: '',
      date: '2026-12-01',
      dueDate: addDays('2026-12-01', state.settings.invoice.dueDays),
      reference: '',
      paymentTerms: `Net ${state.settings.invoice.dueDays} days`,
      paid: 0,
      discount: 0,
      otherCharges: 0,
      notes: '',
      terms: state.settings.invoice.terms,
      status: 'Unpaid',
      lines: [blankLine()],
    })

  const openEdit = (inv) =>
    setEditing({ ...inv, lines: inv.lines?.length ? inv.lines : [blankLine()] })

  const totals = useMemo(() => {
    if (!editing) return { subtotal: 0, tax: 0, grand: 0 }
    let subtotal = 0
    let tax = 0
    editing.lines.forEach((l) => {
      const base = (Number(l.qty) || 0) * (Number(l.price) || 0)
      subtotal += base
      tax += (base * (Number(l.gst) || 0)) / 100
    })
    const discount = Number(editing.discount) || 0
    const otherCharges = Number(editing.otherCharges) || 0
    return { subtotal, tax, discount, otherCharges, grand: subtotal + tax - discount + otherCharges }
  }, [editing])

  const setLine = (idx, key, val) =>
    setEditing((e) => ({ ...e, lines: e.lines.map((l, i) => (i === idx ? { ...l, [key]: val } : l)) }))

  const onItemSelect = (idx, name) => {
    const found = catalog.find((c) => c.name === name)
    setEditing((e) => ({
      ...e,
      lines: e.lines.map((l, i) =>
        i === idx ? { ...l, item: name, price: found?.salePrice ?? 0, gst: found?.gst ?? 18 } : l,
      ),
    }))
  }

  const save = () => {
    const amount = Math.round(totals.grand)
    const paid = Number(editing.paid) || 0
    const status =
      paid >= amount && amount > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid'
    const payload = {
      party: editing.party,
      date: editing.date,
      dueDate: editing.dueDate,
      reference: editing.reference || '',
      paymentTerms: editing.paymentTerms || '',
      discount: Number(editing.discount) || 0,
      otherCharges: Number(editing.otherCharges) || 0,
      notes: editing.notes || '',
      terms: editing.terms || '',
      amount,
      paid,
      status,
      lines: editing.lines,
    }
    if (editing.id && invoices.some((i) => i.id === editing.id)) {
      update('invoices', editing.id, payload)
    } else {
      add('invoices', payload)
    }
    setEditing(null)
  }

  const isEdit = editing?.id && invoices.some((i) => i.id === editing.id)
  const columns = [
    { label: 'Invoice #' }, { label: 'Party' }, { label: 'Date' }, { label: 'Due Date' },
    { label: 'Amount', align: 'right' }, { label: 'Balance', align: 'right' }, { label: 'Status' }, { label: '', align: 'right' },
  ]

  return (
    <div>
      <PageHeader
        title="Sales Invoices"
        subtitle="Create, track and manage all your GST invoices."
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCSV('invoices.csv', filtered)}><Download size={16} /> Export</button>
            <button className="btn-primary" onClick={openNew}><Plus size={16} /> Create Invoice</button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card bodyClass="p-5"><p className="text-sm text-slate-500">Total Invoiced</p><p className="mt-1 text-xl font-bold text-slate-900">{formatINR(summary.total)}</p></Card>
        <Card bodyClass="p-5"><p className="text-sm text-slate-500">Received</p><p className="mt-1 text-xl font-bold text-emerald-600">{formatINR(summary.paid)}</p></Card>
        <Card bodyClass="p-5"><p className="text-sm text-slate-500">Outstanding</p><p className="mt-1 text-xl font-bold text-rose-600">{formatINR(summary.unpaid)}</p></Card>
      </div>

      <Card bodyClass="p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full max-w-xs"><SearchInput value={query} onChange={setQuery} placeholder="Search invoice or party…" /></div>
          <div className="flex flex-wrap gap-1">
            {['All', 'Paid', 'Partial', 'Unpaid', 'Overdue'].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === f ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{f}</button>
            ))}
          </div>
        </div>

        <Table columns={columns}>
          {filtered.length === 0 && <EmptyRow colSpan={columns.length} />}
          {filtered.map((inv) => (
            <tr key={inv.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3.5 font-semibold text-brand-700">{inv.id}</td>
              <td className="px-5 py-3.5 text-slate-700">{inv.party}</td>
              <td className="px-5 py-3.5 text-slate-500">{inv.date}</td>
              <td className="px-5 py-3.5 text-slate-500">{inv.dueDate}</td>
              <td className="px-5 py-3.5 text-right font-semibold text-slate-800">{formatINR(inv.amount)}</td>
              <td className="px-5 py-3.5 text-right text-slate-700">{formatINR(inv.amount - inv.paid)}</td>
              <td className="px-5 py-3.5"><Badge tone={statusTone[inv.status]}>{inv.status}</Badge></td>
              <td className="px-5 py-3.5">
                <div className="flex justify-end gap-1 text-slate-400">
                  <button onClick={() => openEdit(inv)} className="rounded p-1.5 hover:bg-slate-100 hover:text-slate-700" title="Edit"><Pencil size={16} /></button>
                  <button onClick={() => printInvoice(inv, state.settings.company)} className="rounded p-1.5 hover:bg-slate-100 hover:text-slate-700" title="Print"><Printer size={16} /></button>
                  <button onClick={() => setConfirm(inv)} className="rounded p-1.5 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={16} /></button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      {/* Create / edit invoice modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isEdit ? `Edit Invoice ${editing.id}` : 'Create New Invoice'}
        size="xl"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={!editing?.party}>Save Invoice</button>
          </>
        }
      >
        {editing && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Customer">
                <select className="input" value={editing.party} onChange={(e) => setEditing({ ...editing, party: e.target.value })}>
                  <option value="">Select party</option>
                  {customers.map((p) => <option key={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Invoice Date">
                <input type="date" className="input" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value, dueDate: addDays(e.target.value, state.settings.invoice.dueDays) })} />
              </Field>
              <Field label="Due Date">
                <input type="date" className="input" value={editing.dueDate} onChange={(e) => setEditing({ ...editing, dueDate: e.target.value })} />
              </Field>
              <Field label="Reference / PO No.">
                <input className="input" placeholder="PO-1234" value={editing.reference || ''} onChange={(e) => setEditing({ ...editing, reference: e.target.value })} />
              </Field>
              <Field label="Payment Terms">
                <input className="input" placeholder="Net 15 days" value={editing.paymentTerms || ''} onChange={(e) => setEditing({ ...editing, paymentTerms: e.target.value })} />
              </Field>
              <Field label="Status">
                <select className="input" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  {['Unpaid', 'Partial', 'Paid', 'Overdue'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>

            <div className="mt-6">
              <p className="mb-2 text-sm font-bold text-slate-800">Items</p>
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Item</th>
                      <th className="px-3 py-2 text-right font-semibold">Qty</th>
                      <th className="px-3 py-2 text-right font-semibold">Price</th>
                      <th className="px-3 py-2 text-right font-semibold">GST %</th>
                      <th className="px-3 py-2 text-right font-semibold">Amount</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {editing.lines.map((l, idx) => {
                      const amt = (Number(l.qty) || 0) * (Number(l.price) || 0) * (1 + (Number(l.gst) || 0) / 100)
                      return (
                        <tr key={idx}>
                          <td className="px-3 py-2">
                            <select className="input" value={l.item} onChange={(e) => onItemSelect(idx, e.target.value)}>
                              <option value="">Select item</option>
                              {catalog.map((c) => <option key={c.id}>{c.name}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2"><input type="number" className="input w-20 text-right" value={l.qty} onChange={(e) => setLine(idx, 'qty', e.target.value)} /></td>
                          <td className="px-3 py-2"><input type="number" className="input w-24 text-right" value={l.price} onChange={(e) => setLine(idx, 'price', e.target.value)} /></td>
                          <td className="px-3 py-2"><input type="number" className="input w-16 text-right" value={l.gst} onChange={(e) => setLine(idx, 'gst', e.target.value)} /></td>
                          <td className="px-3 py-2 text-right font-semibold text-slate-800">{formatINRDec(amt)}</td>
                          <td className="px-3 py-2 text-right">
                            <button className="text-slate-400 hover:text-rose-600" onClick={() => setEditing((e) => ({ ...e, lines: e.lines.filter((_, i) => i !== idx) }))}><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <button className="btn-ghost mt-2 text-brand-600" onClick={() => setEditing((e) => ({ ...e, lines: [...e.lines, blankLine()] }))}>
                <Plus size={16} /> Add Item
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-4">
                <Field label="Customer Notes">
                  <textarea className="input" rows={2} placeholder="Notes visible to the customer…" value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
                </Field>
                <Field label="Terms & Conditions">
                  <textarea className="input" rows={2} value={editing.terms || ''} onChange={(e) => setEditing({ ...editing, terms: e.target.value })} />
                </Field>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-slate-500"><span>Subtotal</span><span className="font-medium text-slate-700">{formatINRDec(totals.subtotal)}</span></div>
                <div className="flex items-center justify-between text-slate-500"><span>GST</span><span className="font-medium text-slate-700">{formatINRDec(totals.tax)}</span></div>
                <div className="flex items-center justify-between gap-2 text-slate-500">
                  <span>Discount (₹)</span>
                  <input type="number" className="input h-8 w-28 text-right" value={editing.discount} onChange={(e) => setEditing({ ...editing, discount: e.target.value })} />
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-500">
                  <span>Other Charges (₹)</span>
                  <input type="number" className="input h-8 w-28 text-right" value={editing.otherCharges} onChange={(e) => setEditing({ ...editing, otherCharges: e.target.value })} />
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900"><span>Grand Total</span><span>{formatINRDec(totals.grand)}</span></div>
                <div className="flex items-center justify-between gap-2 text-slate-500">
                  <span>Amount Received (₹)</span>
                  <input type="number" className="input h-8 w-28 text-right" value={editing.paid} onChange={(e) => setEditing({ ...editing, paid: e.target.value })} />
                </div>
                <div className="flex justify-between text-sm font-semibold text-rose-600"><span>Balance Due</span><span>{formatINRDec(Math.max(totals.grand - (Number(editing.paid) || 0), 0))}</span></div>
                <p className="pt-1 text-xs text-slate-400">Billed by {company.name} • GSTIN {company.gstin}</p>
              </div>
            </div>
          </>
        )}
      </Modal>

      {/* delete confirm */}
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete invoice"
        size="sm"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => { remove('invoices', confirm.id); setConfirm(null) }}>Delete</button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Delete invoice <span className="font-semibold text-slate-900">{confirm?.id}</span>? This cannot be undone.</p>
      </Modal>
    </div>
  )
}
