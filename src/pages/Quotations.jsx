import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const customers = (s) => s.parties.filter((p) => p.type === 'Customer').map((p) => p.name)

export default function Quotations() {
  return (
    <DataPage
      title="Quotations"
      subtitle="Send professional quotes and convert them to invoices."
      newLabel="Create Quotation"
      collection="quotations"
      searchKeys={['id', 'party', 'status']}
      filter={{ key: 'status', options: ['Open', 'Accepted', 'Expired'] }}
      summary={(rows) => [
        { label: 'Open Quotes', value: rows.filter((q) => q.status === 'Open').length, tone: 'brand' },
        { label: 'Accepted', value: rows.filter((q) => q.status === 'Accepted').length, tone: 'green' },
        { label: 'Total Value', value: formatINR(rows.reduce((a, q) => a + q.amount, 0)), tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Quotation #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Party' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'validTill', label: 'Valid Till', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Quotation Details' },
        { name: 'party', label: 'Customer', type: 'select', options: customers },
        { name: 'reference', label: 'Reference No.', type: 'text' },
        { name: 'date', label: 'Quotation Date', type: 'date' },
        { name: 'validTill', label: 'Valid Till', type: 'date' },
        { name: 'subject', label: 'Subject', type: 'text', full: true },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Subtotal (₹)', type: 'number' },
        { name: 'discount', label: 'Discount (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Accepted', 'Expired'] },

        { type: 'section', label: 'Terms & Notes' },
        { name: 'terms', label: 'Terms & Conditions', type: 'textarea', full: true },
        { name: 'notes', label: 'Customer Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Open', amount: 0, discount: 0, tax: 0 }}
    />
  )
}
