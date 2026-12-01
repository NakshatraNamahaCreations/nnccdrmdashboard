import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FileText, FileCheck2, FileStack, Truck, FileMinus,
  ShoppingCart, ClipboardList, FilePlus2, ArrowDownCircle, ArrowUpCircle, Receipt,
  Users, Package, Landmark, BarChart3, Route, Settings, IndianRupee,
} from 'lucide-react'

const nav = [
  { section: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    section: 'Sales',
    items: [
      { to: '/invoices', label: 'Sales Invoices', icon: FileText },
      { to: '/quotations', label: 'Quotations', icon: FileCheck2 },
      { to: '/proforma', label: 'Proforma', icon: FileStack },
      { to: '/delivery-challan', label: 'Delivery Challan', icon: Truck },
      { to: '/credit-notes', label: 'Credit Notes', icon: FileMinus },
      { to: '/payment-in', label: 'Payment In', icon: ArrowDownCircle },
    ],
  },
  {
    section: 'Purchases',
    items: [
      { to: '/purchases', label: 'Purchase Bills', icon: ShoppingCart },
      { to: '/purchase-orders', label: 'Purchase Orders', icon: ClipboardList },
      { to: '/debit-notes', label: 'Debit Notes', icon: FilePlus2 },
      { to: '/payment-out', label: 'Payment Out', icon: ArrowUpCircle },
      { to: '/expenses', label: 'Expenses', icon: Receipt },
    ],
  },
  {
    section: 'Catalog',
    items: [
      { to: '/parties', label: 'Parties', icon: Users },
      { to: '/items', label: 'Items & Stock', icon: Package },
      { to: '/bank', label: 'Bank & Cash', icon: Landmark },
    ],
  },
  {
    section: 'More',
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/eway-bills', label: 'E-Way Bills', icon: Route },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export default function Sidebar({ open }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-white/5 bg-gradient-to-b from-[#111a2e] to-[#0b1220] transition-transform lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-white/5 px-5">
        <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg shadow-brand-600/40 ring-1 ring-white/15">
          <IndianRupee size={20} strokeWidth={2.75} />
          <span className="absolute inset-x-0 top-0 h-1/2 rounded-t-xl bg-white/10" />
        </span>
        <div className="leading-tight">
          <p className="text-[15px] font-extrabold tracking-tight text-white">
            NNC<span className="text-brand-400"> Sales</span>
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">Billing &amp; CRM</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {nav.map((group) => (
          <div key={group.section}>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">{group.section}</p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all ${
                      isActive
                        ? 'bg-white/10 font-semibold text-white'
                        : 'font-medium text-slate-400 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-400 transition-opacity ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <item.icon size={18} className={isActive ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300'} />
                      {item.label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer status */}
      <div className="border-t border-white/5 px-5 py-3.5">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400/60" />
          Connected · Cloud synced
        </div>
      </div>
    </aside>
  )
}
