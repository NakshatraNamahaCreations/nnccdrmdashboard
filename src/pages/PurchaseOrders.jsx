import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

const suppliers = (s) => s.parties.filter((p) => p.type === 'Supplier').map((p) => p.name)

export default function PurchaseOrders() {
  return (
    <DataPage
      title="Purchase Orders"
      subtitle="Raise POs to suppliers and track deliveries."
      newLabel="Create Purchase Order"
      collection="purchaseOrders"
      searchKeys={['id', 'party', 'status']}
      filter={{ key: 'status', options: ['Open', 'Received'] }}
      summary={(rows) => [
        { label: 'Purchase Orders', value: rows.length, tone: 'slate' },
        { label: 'Open', value: rows.filter((r) => r.status === 'Open').length, tone: 'brand' },
        { label: 'Total Value', value: formatINR(rows.reduce((a, r) => a + r.amount, 0)), tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'PO #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Supplier' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'expected', label: 'Expected', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.amount) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Order Details' },
        { name: 'party', label: 'Supplier', type: 'select', options: suppliers },
        { name: 'reference', label: 'Reference No.', type: 'text' },
        { name: 'date', label: 'Order Date', type: 'date' },
        { name: 'expected', label: 'Expected Delivery', type: 'date' },
        { name: 'shipTo', label: 'Ship To', type: 'text', full: true },

        { type: 'section', label: 'Amounts' },
        { name: 'amount', label: 'Subtotal (₹)', type: 'number' },
        { name: 'tax', label: 'Tax (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Received'] },

        { type: 'section', label: 'Terms & Notes' },
        { name: 'terms', label: 'Terms', type: 'textarea', full: true },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', status: 'Open', amount: 0, tax: 0 }}
    />
  )
}
