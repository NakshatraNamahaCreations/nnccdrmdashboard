import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const customers = (s) => s.parties.filter((p) => p.type === 'Customer').map((p) => p.name)

export default function DeliveryChallan() {
  return (
    <DataPage
      title="Delivery Challans"
      subtitle="Dispatch goods and convert challans to invoices."
      newLabel="Create Challan"
      collection="deliveryChallans"
      searchKeys={['id', 'party', 'vehicle', 'status']}
      filter={{ key: 'status', options: ['Open', 'Converted'] }}
      summary={(rows) => [
        { label: 'Challans', value: rows.length, tone: 'slate' },
        { label: 'Open', value: rows.filter((r) => r.status === 'Open').length, tone: 'brand' },
        { label: 'Total Value', value: formatINR(rows.reduce((a, r) => a + r.amount, 0)), tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Challan #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Customer' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'vehicle', label: 'Vehicle', cellClass: 'font-mono text-xs text-slate-500' },
        { key: 'amount', label: 'Value', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Challan Details' },
        { name: 'party', label: 'Customer', type: 'select', options: customers },
        { name: 'date', label: 'Challan Date', type: 'date' },
        { name: 'challanType', label: 'Challan Type', type: 'select', options: ['Delivery', 'Job Work', 'Sample', 'Return'] },
        { name: 'amount', label: 'Value (₹)', type: 'number' },
        { name: 'shipTo', label: 'Ship To Address', type: 'textarea', full: true },

        { type: 'section', label: 'Transport' },
        { name: 'vehicle', label: 'Vehicle No.', type: 'text', placeholder: 'KA01AB1234' },
        { name: 'transporter', label: 'Transporter Name', type: 'text' },
        { name: 'lrNo', label: 'LR / Docket No.', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Converted'] },

        { type: 'section', label: 'Note' },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Open', amount: 0, challanType: 'Delivery' }}
    />
  )
}
