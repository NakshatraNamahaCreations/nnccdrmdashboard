import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

const customers = (s) => s.parties.filter((p) => p.type === 'Customer').map((p) => p.name)
const depositAccounts = (s) => s.bankAccounts.map((b) => b.name)
const modeTone = { UPI: 'violet', Cash: 'amber', 'Bank Transfer': 'blue', Cheque: 'slate', Card: 'brand' }

export default function PaymentIn() {
  return (
    <DataPage
      title="Payment In"
      subtitle="Record and track money received from customers."
      newLabel="Record Payment"
      collection="paymentsIn"
      searchKeys={['id', 'party', 'against', 'mode']}
      summary={(rows) => [
        { label: 'Total Received', value: formatINR(rows.reduce((a, p) => a + p.amount, 0)), tone: 'green' },
        { label: 'Receipts', value: rows.length, tone: 'slate' },
      ]}
      columns={[
        { key: 'id', label: 'Receipt #', cellClass: 'font-semibold text-brand-700' },
        { key: 'party', label: 'Party' },
        { key: 'date', label: 'Date', cellClass: 'text-slate-500' },
        { key: 'mode', label: 'Mode', render: (r) => <Badge tone={modeTone[r.mode]}>{r.mode}</Badge> },
        { key: 'against', label: 'Against', cellClass: 'text-slate-500' },
        { key: 'amount', label: 'Amount', align: 'right', cellClass: 'text-right font-semibold text-emerald-600', render: (r) => formatINR(r.amount) },
      ]}
      fields={[
        { type: 'section', label: 'Receipt Details' },
        { name: 'party', label: 'Customer', type: 'select', options: customers },
        { name: 'date', label: 'Payment Date', type: 'date' },
        { name: 'amount', label: 'Amount Received (₹)', type: 'number' },
        { name: 'mode', label: 'Payment Mode', type: 'select', options: ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card'] },

        { type: 'section', label: 'Reference' },
        { name: 'against', label: 'Against Invoice', type: 'text', placeholder: 'INV-1042' },
        { name: 'txnRef', label: 'Transaction / Cheque No.', type: 'text' },
        { name: 'depositTo', label: 'Deposit To', type: 'select', options: depositAccounts },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
      defaults={{ date: '2026-12-01', mode: 'UPI', amount: 0 }}
    />
  )
}
