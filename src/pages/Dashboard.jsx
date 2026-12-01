import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import {
  TrendingUp, ShoppingCart, ArrowDownCircle, ArrowUpCircle, Wallet, Package,
  FileText, CreditCard, Receipt, Plus,
} from 'lucide-react'
import { PageHeader, StatCard, Card, Badge } from '../components/ui'
import { useStore } from '../store/StoreContext'
import { ACCENTS } from '../theme/palettes'
import { salesTrend, salesByCategory, formatINR, statusTone } from '../data/mockData'

const LOW_STOCK = 10

export default function Dashboard() {
  const { state } = useStore()
  const navigate = useNavigate()

  // Chart colors follow the selected accent so everything stays consistent.
  const acc = ACCENTS[state.settings.accent] || ACCENTS.teal
  const c = (n) => `rgb(${acc.shades[n]})`
  const pieColors = [c(600), c(400), c(300), c(200)]

  const stats = useMemo(() => {
    const totalSales = state.invoices.reduce((a, i) => a + i.amount, 0)
    const totalPurchase = state.purchases.reduce((a, p) => a + p.amount, 0)
    const receivable = state.invoices.reduce((a, i) => a + (i.amount - i.paid), 0)
    const payable = state.purchases.reduce((a, p) => a + (p.amount - p.paid), 0)
    const stockValue = state.items.reduce((a, it) => a + it.stock * it.purchasePrice, 0)
    const lowStock = state.items.filter((it) => it.stock <= LOW_STOCK).length
    const cashInHand = state.bankAccounts.reduce((a, b) => a + b.balance, 0)
    return { totalSales, totalPurchase, receivable, payable, stockValue, lowStock, cashInHand }
  }, [state])

  const quickActions = [
    { label: 'New Invoice', icon: FileText, tone: 'bg-brand-50 text-brand-600', to: '/invoices' },
    { label: 'Add Payment', icon: CreditCard, tone: 'bg-emerald-50 text-emerald-600', to: '/payment-in' },
    { label: 'New Purchase', icon: ShoppingCart, tone: 'bg-violet-50 text-violet-600', to: '/purchases' },
    { label: 'Add Expense', icon: Receipt, tone: 'bg-amber-50 text-amber-600', to: '/expenses' },
  ]

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Welcome back! Here's your business at a glance."
        actions={<button className="btn-secondary" onClick={() => navigate('/invoices')}><Plus size={16} /> Quick Add</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Sales" value={formatINR(stats.totalSales)} change={12.4} icon={TrendingUp} tone="brand" />
        <StatCard label="Total Purchase" value={formatINR(stats.totalPurchase)} change={-3.2} icon={ShoppingCart} tone="violet" />
        <StatCard label="Receivable" value={formatINR(stats.receivable)} change={5.1} icon={ArrowDownCircle} tone="green" />
        <StatCard label="Payable" value={formatINR(stats.payable)} change={-8.6} icon={ArrowUpCircle} tone="red" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Sales vs Purchase" className="lg:col-span-2" bodyClass="p-5 pt-6">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={salesTrend} margin={{ left: -10, right: 10 }}>
              <defs>
                <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={c(600)} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={c(600)} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gPur" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={c(300)} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={c(300)} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }} />
              <Area type="monotone" dataKey="sales" stroke={c(600)} strokeWidth={2.5} fill="url(#gSales)" name="Sales" />
              <Area type="monotone" dataKey="purchase" stroke={c(400)} strokeWidth={2.5} fill="url(#gPur)" name="Purchase" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Sales by Category">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={salesByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {salesByCategory.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 space-y-2">
            {salesByCategory.map((c, i) => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: pieColors[i] }} />{c.name}</span>
                <span className="font-semibold text-slate-800">{c.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Stock Value" value={formatINR(stats.stockValue)} icon={Package} tone="violet" />
        <StatCard label="Cash & Bank" value={formatINR(stats.cashInHand)} icon={Wallet} tone="green" />
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-sm font-medium text-slate-500">Low Stock Alerts</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.lowStock} items</p>
            <p className="mt-1 text-xs font-medium text-rose-600">Needs reordering</p>
          </div>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600"><Package size={20} /></span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Recent Invoices" className="lg:col-span-2" bodyClass="p-0" actions={<button className="text-xs font-semibold text-brand-600" onClick={() => navigate('/invoices')}>View all</button>}>
          <div className="divide-y divide-slate-50">
            {state.invoices.slice(0, 5).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">{String(inv.party).slice(0, 2).toUpperCase()}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{inv.party}</p>
                    <p className="text-xs text-slate-400">{inv.id} • {inv.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">{formatINR(inv.amount)}</p>
                  <Badge tone={statusTone[inv.status]}>{inv.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <button key={a.label} onClick={() => navigate(a.to)} className="flex flex-col items-center gap-2 rounded-xl border border-slate-100 p-4 text-center hover:border-brand-200 hover:bg-brand-50/40">
                <span className={`grid h-10 w-10 place-items-center rounded-lg ${a.tone}`}><a.icon size={18} /></span>
                <span className="text-xs font-semibold text-slate-700">{a.label}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
