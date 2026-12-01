import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Dashboard from './pages/Dashboard'
import Invoices from './pages/Invoices'
import Quotations from './pages/Quotations'
import Proforma from './pages/Proforma'
import DeliveryChallan from './pages/DeliveryChallan'
import CreditNotes from './pages/CreditNotes'
import PaymentIn from './pages/PaymentIn'
import Purchases from './pages/Purchases'
import PurchaseOrders from './pages/PurchaseOrders'
import DebitNotes from './pages/DebitNotes'
import PaymentOut from './pages/PaymentOut'
import Expenses from './pages/Expenses'
import Parties from './pages/Parties'
import Items from './pages/Items'
import BankAccounts from './pages/BankAccounts'
import Reports from './pages/Reports'
import EwayBills from './pages/EwayBills'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { useAuth } from './store/AuthContext'
import { StoreProvider } from './store/StoreContext'
import { Loader2 } from 'lucide-react'

export default function App() {
  const { user, status } = useAuth()

  if (status === 'checking') {
    return (
      <div className="grid min-h-screen place-items-center text-slate-400">
        <Loader2 size={28} className="animate-spin" />
      </div>
    )
  }
  if (!user) return <Login />

  // Data store mounts only after sign-in, so it loads with a valid token.
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen">
      <Sidebar open={sidebarOpen} />

      {sidebarOpen && <div className="overlay fixed inset-0 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="lg:pl-64">
        <Topbar onMenu={() => setSidebarOpen((v) => !v)} />
        <main className="mx-auto max-w-[1400px] px-4 py-6 lg:px-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/quotations" element={<Quotations />} />
            <Route path="/proforma" element={<Proforma />} />
            <Route path="/delivery-challan" element={<DeliveryChallan />} />
            <Route path="/credit-notes" element={<CreditNotes />} />
            <Route path="/payment-in" element={<PaymentIn />} />
            <Route path="/purchases" element={<Purchases />} />
            <Route path="/purchase-orders" element={<PurchaseOrders />} />
            <Route path="/debit-notes" element={<DebitNotes />} />
            <Route path="/payment-out" element={<PaymentOut />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/parties" element={<Parties />} />
            <Route path="/items" element={<Items />} />
            <Route path="/bank" element={<BankAccounts />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/eway-bills" element={<EwayBills />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
