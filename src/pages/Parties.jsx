import { Phone } from 'lucide-react'
import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

export default function Parties() {
  return (
    <DataPage
      title="Parties"
      subtitle="Manage your customers and suppliers."
      newLabel="Add Party"
      collection="parties"
      searchKeys={['name', 'phone', 'gstin', 'type']}
      filter={{ key: 'type', options: ['Customer', 'Supplier'] }}
      summary={(rows) => [
        { label: 'Total Parties', value: rows.length, tone: 'slate' },
        { label: 'To Collect', value: formatINR(rows.filter((p) => p.balanceType === 'receivable').reduce((a, p) => a + p.balance, 0)), tone: 'green' },
        { label: 'To Pay', value: formatINR(rows.filter((p) => p.balanceType === 'payable').reduce((a, p) => a + p.balance, 0)), tone: 'red' },
      ]}
      columns={[
        {
          key: 'name', label: 'Party', render: (r) => (
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-600">
                {String(r.name).slice(0, 2).toUpperCase()}
              </span>
              <span className="font-semibold text-slate-800">{r.name}</span>
            </div>
          ),
        },
        { key: 'type', label: 'Type', render: (r) => <Badge tone={r.type === 'Customer' ? 'blue' : 'violet'}>{r.type}</Badge> },
        { key: 'phone', label: 'Phone', render: (r) => <span className="flex items-center gap-1.5 text-slate-500"><Phone size={13} /> {r.phone}</span> },
        { key: 'gstin', label: 'GSTIN', cellClass: 'font-mono text-xs text-slate-500' },
        {
          key: 'balance', label: 'Balance', align: 'right', render: (r) =>
            r.balanceType === 'settled' || !r.balance ? (
              <span className="text-slate-400">Settled</span>
            ) : (
              <span className={`font-semibold ${r.balanceType === 'payable' ? 'text-rose-600' : 'text-emerald-600'}`}>{formatINR(r.balance)}</span>
            ),
        },
      ]}
      fields={[
        { type: 'section', label: 'Basic Details' },
        { name: 'name', label: 'Party Name', type: 'text' },
        { name: 'type', label: 'Party Type', type: 'select', options: ['Customer', 'Supplier'] },
        { name: 'contactPerson', label: 'Contact Person', type: 'text' },
        { name: 'phone', label: 'Phone', type: 'text' },
        { name: 'email', label: 'Email', type: 'text' },
        { name: 'altPhone', label: 'Alternate Phone', type: 'text' },

        { type: 'section', label: 'Tax Information' },
        { name: 'gstType', label: 'GST Type', type: 'select', options: ['Registered', 'Unregistered', 'Composition', 'Consumer'] },
        { name: 'gstin', label: 'GSTIN', type: 'text', placeholder: '29ABCDE1234F1Z5' },
        { name: 'pan', label: 'PAN', type: 'text', placeholder: 'ABCDE1234F' },

        { type: 'section', label: 'Address' },
        { name: 'billingAddress', label: 'Billing Address', type: 'textarea', full: true },
        { name: 'city', label: 'City', type: 'text' },
        { name: 'state', label: 'State', type: 'text' },
        { name: 'pincode', label: 'Pincode', type: 'text' },
        { name: 'shippingAddress', label: 'Shipping Address (if different)', type: 'textarea', full: true },

        { type: 'section', label: 'Credit & Opening Balance' },
        { name: 'creditLimit', label: 'Credit Limit (₹)', type: 'number' },
        { name: 'creditDays', label: 'Credit Period (days)', type: 'number' },
        { name: 'balance', label: 'Opening Balance (₹)', type: 'number' },
        { name: 'balanceType', label: 'Balance Type', type: 'select', options: ['receivable', 'payable', 'settled'] },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ type: 'Customer', gstType: 'Registered', balance: 0, balanceType: 'receivable', creditLimit: 0, creditDays: 0 }}
    />
  )
}
