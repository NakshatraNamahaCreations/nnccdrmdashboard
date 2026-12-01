import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR, statusTone } from '../data/mockData'

export default function EwayBills() {
  return (
    <DataPage
      title="E-Way Bills"
      subtitle="Generate and manage e-way bills for goods transport."
      newLabel="Generate E-Way Bill"
      collection="ewayBills"
      searchKeys={['id', 'invoice', 'party', 'status']}
      filter={{ key: 'status', options: ['Active', 'Expired'] }}
      summary={(rows) => [
        { label: 'Total Bills', value: rows.length, tone: 'slate' },
        { label: 'Active', value: rows.filter((e) => e.status === 'Active').length, tone: 'green' },
        { label: 'Total Value', value: formatINR(rows.reduce((a, e) => a + e.value, 0)), tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'E-Way Bill No.', cellClass: 'font-mono text-xs font-semibold text-brand-700' },
        { key: 'invoice', label: 'Invoice' },
        { key: 'party', label: 'Party' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'distance', label: 'Distance', cellClass: 'text-slate-500', render: (r) => `${r.distance} km` },
        { key: 'value', label: 'Value', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.value) },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Document Details' },
        { name: 'invoice', label: 'Invoice / Document No.', type: 'text' },
        { name: 'docType', label: 'Document Type', type: 'select', options: ['Tax Invoice', 'Bill of Supply', 'Delivery Challan', 'Credit Note'] },
        { name: 'party', label: 'Party', type: 'select', options: (s) => s.parties.map((p) => p.name) },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'value', label: 'Invoice Value (₹)', type: 'number' },

        { type: 'section', label: 'Transport Details' },
        { name: 'transportMode', label: 'Mode', type: 'select', options: ['Road', 'Rail', 'Air', 'Ship'] },
        { name: 'transporter', label: 'Transporter Name', type: 'text' },
        { name: 'vehicle', label: 'Vehicle No.', type: 'text', placeholder: 'KA01AB1234' },
        { name: 'fromPlace', label: 'From', type: 'text' },
        { name: 'toPlace', label: 'To', type: 'text' },
        { name: 'distance', label: 'Distance (km)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Expired'] },
      ]}
      defaults={{ date: '2026-12-01', status: 'Active', distance: 0, value: 0, docType: 'Tax Invoice', transportMode: 'Road' }}
    />
  )
}
