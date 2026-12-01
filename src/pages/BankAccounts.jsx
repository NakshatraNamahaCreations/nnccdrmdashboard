import { Landmark, Wallet, Smartphone } from 'lucide-react'
import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

const typeIcon = { Bank: Landmark, Cash: Wallet, Wallet: Smartphone }
const typeTone = { Bank: 'blue', Cash: 'amber', Wallet: 'violet' }

export default function BankAccounts() {
  return (
    <DataPage
      title="Bank & Cash"
      subtitle="Manage your bank accounts, cash and wallets."
      newLabel="Add Account"
      collection="bankAccounts"
      searchKeys={['name', 'number', 'type']}
      filter={{ key: 'type', options: ['Bank', 'Cash', 'Wallet'] }}
      summary={(rows) => [
        { label: 'Total Balance', value: formatINR(rows.reduce((a, r) => a + r.balance, 0)), tone: 'green' },
        { label: 'Bank Balance', value: formatINR(rows.filter((r) => r.type === 'Bank').reduce((a, r) => a + r.balance, 0)), tone: 'brand' },
        { label: 'Cash in Hand', value: formatINR(rows.filter((r) => r.type === 'Cash').reduce((a, r) => a + r.balance, 0)), tone: 'amber' },
      ]}
      columns={[
        {
          key: 'name', label: 'Account', render: (r) => {
            const Icon = typeIcon[r.type] || Landmark
            return (
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-500"><Icon size={17} /></span>
                <span className="font-semibold text-slate-800">{r.name}</span>
              </div>
            )
          },
        },
        { key: 'type', label: 'Type', render: (r) => <Badge tone={typeTone[r.type] || 'slate'}>{r.type}</Badge> },
        { key: 'number', label: 'Account No.', cellClass: 'font-mono text-xs text-slate-500' },
        { key: 'balance', label: 'Balance', align: 'right', cellClass: 'text-right font-semibold text-emerald-600', render: (r) => formatINR(r.balance) },
      ]}
      fields={[
        { type: 'section', label: 'Account Details' },
        { name: 'name', label: 'Account Name', type: 'text', full: true },
        { name: 'type', label: 'Account Type', type: 'select', options: ['Bank', 'Cash', 'Wallet'] },
        { name: 'accountHolder', label: 'Account Holder', type: 'text' },
        { name: 'bankName', label: 'Bank Name', type: 'text' },
        { name: 'number', label: 'Account / UPI No.', type: 'text' },
        { name: 'ifsc', label: 'IFSC Code', type: 'text' },
        { name: 'branch', label: 'Branch', type: 'text' },
        { name: 'upiId', label: 'UPI ID', type: 'text' },

        { type: 'section', label: 'Balance' },
        { name: 'balance', label: 'Opening Balance (₹)', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
      ]}
      defaults={{ type: 'Bank', balance: 0, status: 'Active' }}
    />
  )
}
