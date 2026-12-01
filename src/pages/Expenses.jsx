import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

const payFromAccounts = (s) => s.bankAccounts.map((b) => b.name)
const modeTone = { UPI: 'violet', Cash: 'amber', 'Bank Transfer': 'blue', Cheque: 'slate', Card: 'brand' }
const catTone = { Rent: 'blue', Electricity: 'amber', Salaries: 'violet', Transport: 'slate', Marketing: 'brand' }

export default function Expenses() {
  return (
    <DataPage
      title="Expenses"
      subtitle="Track business expenses by category."
      newLabel="Add Expense"
      collection="expenses"
      searchKeys={['id', 'category', 'note', 'mode']}
      summary={(rows) => [
        { label: 'Total Expenses', value: formatINR(rows.reduce((a, e) => a + e.amount, 0)), tone: 'red' },
        { label: 'Entries', value: rows.length, tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Expense #', cellClass: 'font-semibold text-brand-700' },
        { key: 'category', label: 'Category', render: (r) => <Badge tone={catTone[r.category] || 'slate'}>{r.category}</Badge> },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'mode', label: 'Mode', render: (r) => <Badge tone={modeTone[r.mode]}>{r.mode}</Badge> },
        { key: 'note', label: 'Note', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-rose-600', render: (r) => formatINR(r.amount) },
      ]}
      fields={[
        { type: 'section', label: 'Expense Details' },
        { name: 'category', label: 'Category', type: 'select', options: ['Rent', 'Electricity', 'Salaries', 'Transport', 'Marketing', 'Office Supplies', 'Maintenance', 'Other'] },
        { name: 'paidTo', label: 'Paid To / Vendor', type: 'text' },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'mode', label: 'Payment Mode', type: 'select', options: ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card'] },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Amount (₹)', type: 'number' },
        { name: 'gst', label: 'GST %', type: 'number' },
        { name: 'reference', label: 'Bill / Reference No.', type: 'text' },
        { name: 'payFrom', label: 'Paid From', type: 'select', options: payFromAccounts },

        { type: 'section', label: 'Note' },
        { name: 'note', label: 'Note', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', mode: 'UPI', category: 'Other', amount: 0, gst: 0 }}
    />
  )
}
