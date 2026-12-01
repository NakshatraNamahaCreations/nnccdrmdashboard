import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { FileText, TrendingUp, Package, Users, Receipt, Download, ChevronRight } from 'lucide-react'
import { PageHeader, Card } from '../components/ui'
import { useStore } from '../store/StoreContext'
import { ACCENTS } from '../theme/palettes'
import { exportCSV } from '../utils/export'
import { salesTrend, formatINR } from '../data/mockData'

const reportList = [
  { title: 'GSTR-1 (Outward Supplies)', desc: 'Monthly sales return for GST filing', icon: FileText, tone: 'bg-brand-50 text-brand-600', source: 'invoices', file: 'gstr1-invoices.csv' },
  { title: 'GSTR-3B Summary', desc: 'Summary of inward & outward supplies', icon: FileText, tone: 'bg-violet-50 text-violet-600', source: 'purchases', file: 'gstr3b-purchases.csv' },
  { title: 'Profit & Loss', desc: 'Income vs expenses for the period', icon: TrendingUp, tone: 'bg-emerald-50 text-emerald-600', source: 'expenses', file: 'profit-loss.csv' },
  { title: 'Stock Summary', desc: 'Current inventory valuation report', icon: Package, tone: 'bg-amber-50 text-amber-600', source: 'items', file: 'stock-summary.csv' },
  { title: 'Party Statement', desc: 'Ledger of customer/supplier balances', icon: Users, tone: 'bg-blue-50 text-blue-600', source: 'parties', file: 'party-statement.csv' },
  { title: 'Expense Report', desc: 'Category-wise expense breakdown', icon: Receipt, tone: 'bg-rose-50 text-rose-600', source: 'expenses', file: 'expense-report.csv' },
]

export default function Reports() {
  const { state } = useStore()
  const acc = ACCENTS[state.settings.accent] || ACCENTS.teal
  const c = (n) => `rgb(${acc.shades[n]})`

  const pl = useMemo(() => {
    const income = state.invoices.reduce((a, i) => a + i.amount, 0)
    const expense =
      state.purchases.reduce((a, p) => a + p.amount, 0) +
      state.expenses.reduce((a, e) => a + e.amount, 0)
    return { income, expense }
  }, [state])

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="GST, financial and inventory reports."
        actions={
          <button
            className="btn-secondary"
            onClick={() => {
              exportCSV('invoices.csv', state.invoices)
              exportCSV('purchases.csv', state.purchases)
              exportCSV('expenses.csv', state.expenses)
            }}
          >
            <Download size={16} /> Export All
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Monthly Sales Overview" className="lg:col-span-2" bodyClass="p-5 pt-6">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={salesTrend} margin={{ left: -10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }} />
              <Bar dataKey="sales" fill={c(600)} radius={[6, 6, 0, 0]} name="Sales" />
              <Bar dataKey="purchase" fill={c(300)} radius={[6, 6, 0, 0]} name="Purchase" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Profit & Loss (Snapshot)">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Total Income</span><span className="font-semibold text-emerald-600">{formatINR(pl.income)}</span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: '100%' }} /></div>
            </div>
            <div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Total Expenses</span><span className="font-semibold text-rose-600">{formatINR(pl.expense)}</span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-rose-500" style={{ width: `${Math.min((pl.expense / (pl.income || 1)) * 100, 100)}%` }} /></div>
            </div>
            <div className="rounded-xl bg-brand-50 p-4">
              <p className="text-sm text-brand-700">Net Profit</p>
              <p className="mt-1 text-2xl font-bold text-brand-800">{formatINR(pl.income - pl.expense)}</p>
            </div>
          </div>
        </Card>
      </div>

      <h2 className="mb-3 mt-6 text-sm font-bold uppercase tracking-wide text-slate-400">All Reports</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reportList.map((r) => (
          <button key={r.title} onClick={() => exportCSV(r.file, state[r.source])} className="card flex items-center gap-4 p-5 text-left hover:border-brand-200 hover:shadow-soft">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${r.tone}`}><r.icon size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-800">{r.title}</p>
              <p className="truncate text-xs text-slate-500">{r.desc}</p>
            </div>
            <ChevronRight size={18} className="text-slate-300" />
          </button>
        ))}
      </div>
    </div>
  )
}
