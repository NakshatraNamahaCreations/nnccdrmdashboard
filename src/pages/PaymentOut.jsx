import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

const suppliers = (s) => s.parties.filter((p) => p.type === 'Supplier').map((p) => p.name)
const payFromAccounts = (s) => s.bankAccounts.map((b) => b.name)
const modeTone = { UPI: 'violet', Cash: 'amber', 'Bank Transfer': 'blue', Cheque: 'slate', Card: 'brand' }

export default function PaymentOut() {
  return (
    <DataPage
      title="Payment Out"
      subtitle="Record and track money paid to suppliers."
      newLabel="Record Payment"
      collection="paymentsOut"
      searchKeys={['id', 'party', 'against', 'mode']}
      summary={(rows) => [
        { label: 'Total Paid', value: formatINR(rows.reduce((a, p) => a + p.amount, 0)), tone: 'red' },
        { label: 'Vouchers', value: rows.length, tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Voucher #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Party' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'mode', label: 'Mode', render: (r) => <Badge tone={modeTone[r.mode]}>{r.mode}</Badge> },
        { key: 'against', label: 'Against', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-rose-600', render: (r) => formatINR(r.amount) },
      ]}
      fields={[
        { type: 'section', label: 'Payment Details' },
        { name: 'party', label: 'Supplier', type: 'select', options: suppliers },
        { name: 'date', label: 'Payment Date', type: 'date' },
        { name: 'amount', label: 'Amount Paid (₹)', type: 'number' },
        { name: 'mode', label: 'Payment Mode', type: 'select', options: ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card'] },

        { type: 'section', label: 'Reference' },
        { name: 'against', label: 'Against Bill', type: 'text', placeholder: 'PUR-508' },
        { name: 'txnRef', label: 'Transaction / Cheque No.', type: 'text' },
        { name: 'payFrom', label: 'Paid From', type: 'select', options: payFromAccounts },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', mode: 'Bank Transfer', amount: 0 }}
    />
  )
}
