import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const suppliers = (s) => s.parties.filter((p) => p.type === 'Supplier').map((p) => p.name)

export default function Purchases() {
  return (
    <DataPage
      title="Purchase Bills"
      subtitle="Manage supplier bills and purchase records."
      newLabel="Add Purchase"
      collection="purchases"
      searchKeys={['id', 'party', 'status']}
      filter={{ key: 'status', options: ['Paid', 'Partial', 'Unpaid'] }}
      summary={(rows) => [
        { label: 'Total Purchases', value: formatINR(rows.reduce((a, p) => a + p.amount, 0)), tone: 'slate' },
        { label: 'Paid', value: formatINR(rows.reduce((a, p) => a + p.paid, 0)), tone: 'green' },
        { label: 'Payable', value: formatINR(rows.reduce((a, p) => a + (p.amount - p.paid), 0)), tone: 'red' },
      ]}
      columns={[
        { key: 'id', label: 'Bill #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Supplier' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.amount) },
        { key: 'bal', label: 'Balance', align: 'right', cellClass: 'text-right text-slate-700', render: (r) => formatINR(r.amount - r.paid) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Bill Details' },
        { name: 'party', label: 'Supplier', type: 'select', options: suppliers },
        { name: 'billNo', label: 'Supplier Bill No.', type: 'text' },
        { name: 'date', label: 'Bill Date', type: 'date' },
        { name: 'dueDate', label: 'Due Date', type: 'date' },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Total Amount (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'paid', label: 'Amount Paid (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Paid', 'Partial', 'Unpaid'] },

        { type: 'section', label: 'Other' },
        { name: 'paymentMode', label: 'Payment Mode', type: 'select', options: ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Credit'] },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Unpaid', amount: 0, tax: 0, paid: 0, paymentMode: 'Credit' }}
    />
  )
}
