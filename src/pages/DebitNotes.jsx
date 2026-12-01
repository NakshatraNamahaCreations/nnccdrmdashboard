import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const suppliers = (s) => s.parties.filter((p) => p.type === 'Supplier').map((p) => p.name)

export default function DebitNotes() {
  return (
    <DataPage
      title="Debit Notes"
      subtitle="Purchase returns & debits raised against suppliers."
      newLabel="Create Debit Note"
      collection="debitNotes"
      searchKeys={['id', 'party', 'against', 'reason']}
      summary={(rows) => [
        { label: 'Debit Notes', value: rows.length, tone: 'slate' },
        { label: 'Total Debited', value: formatINR(rows.reduce((a, r) => a + r.amount, 0)), tone: 'green' },
      ]}
      columns={[
        { key: 'id', label: 'Note #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Supplier' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'against', label: 'Against Bill', cellClass: 'text-slate-500' },
        { key: 'reason', label: 'Reason', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-emerald-600', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Debit Note Details' },
        { name: 'party', label: 'Supplier', type: 'select', options: suppliers },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'against', label: 'Against Bill', type: 'text', placeholder: 'PUR-508' },
        { name: 'reason', label: 'Reason', type: 'select', options: ['Purchase Return', 'Short supply', 'Defective goods', 'Price adjustment', 'Other'] },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Amount (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Issued', 'Draft'] },

        { type: 'section', label: 'Note' },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Issued', amount: 0, tax: 0, reason: 'Purchase Return' }}
    />
  )
}
