import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const customers = (s) => s.parties.filter((p) => p.type === 'Customer').map((p) => p.name)

export default function CreditNotes() {
  return (
    <DataPage
      title="Credit Notes"
      subtitle="Sales returns & refunds issued to customers."
      newLabel="Create Credit Note"
      collection="creditNotes"
      searchKeys={['id', 'party', 'against', 'reason']}
      summary={(rows) => [
        { label: 'Credit Notes', value: rows.length, tone: 'slate' },
        { label: 'Total Credited', value: formatINR(rows.reduce((a, r) => a + r.amount, 0)), tone: 'red' },
      ]}
      columns={[
        { key: 'id', label: 'Note #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Customer' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'against', label: 'Against Invoice', cellClass: 'text-slate-500' },
        { key: 'reason', label: 'Reason', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-rose-600', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Credit Note Details' },
        { name: 'party', label: 'Customer', type: 'select', options: customers },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'against', label: 'Against Invoice', type: 'text', placeholder: 'INV-1042' },
        { name: 'reason', label: 'Reason', type: 'select', options: ['Sales Return', 'Damaged item', 'Price adjustment', 'Discount', 'Other'] },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Amount (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Issued', 'Draft'] },

        { type: 'section', label: 'Note' },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Issued', amount: 0, tax: 0, reason: 'Sales Return' }}
    />
  )
}
