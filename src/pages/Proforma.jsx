import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const customers = (s) => s.parties.filter((p) => p.type === 'Customer').map((p) => p.name)

export default function Proforma() {
  return (
    <DataPage
      title="Proforma Invoices"
      subtitle="Issue proforma invoices before the final sale."
      newLabel="Create Proforma"
      collection="proformas"
      searchKeys={['id', 'party', 'status']}
      filter={{ key: 'status', options: ['Open', 'Converted'] }}
      summary={(rows) => [
        { label: 'Proformas', value: rows.length, tone: 'slate' },
        { label: 'Open', value: rows.filter((r) => r.status === 'Open').length, tone: 'brand' },
        { label: 'Total Value', value: formatINR(rows.reduce((a, r) => a + r.amount, 0)), tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Proforma #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Customer' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'validTill', label: 'Valid Till', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Proforma Details' },
        { name: 'party', label: 'Customer', type: 'select', options: customers },
        { name: 'reference', label: 'Reference No.', type: 'text' },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'validTill', label: 'Valid Till', type: 'date' },
        { name: 'subject', label: 'Subject', type: 'text', full: true },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Subtotal (₹)', type: 'number' },
        { name: 'discount', label: 'Discount (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Converted'] },

        { type: 'section', label: 'Terms & Notes' },
        { name: 'terms', label: 'Terms & Conditions', type: 'textarea', full: true },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Open', amount: 0, discount: 0, tax: 0 }}
    />
  )
}
