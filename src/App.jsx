import Shell from './components/Layout'
import { Btn, Empty, Logo } from './components/ui'
import { useRouter } from './router'
import { useAuth } from './store/AuthContext'
import { DataProvider, useData } from './store/DataContext'
import { DOCS, typeFromPage } from './lib/constants'
import { API_BASE } from './api/client'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import { PartiesList, PartyDetail, SharedLedger } from './pages/Parties'
import { ItemsList, ItemDetail, Godown } from './pages/Items'
import { VoucherList, VoucherEditor, VoucherView } from './pages/Vouchers'
import { PaymentList, PaymentForm } from './pages/Payments'
import { ReportsHome, ReportView } from './pages/Reports'
import { CashBank, ExpensesList, ExpenseForm } from './pages/Money'
import { EInvoicing, AutoBills, Staff, Activity, OnlineOrders, SmsMarketing } from './pages/Tools'
import Pos from './pages/Pos'
import { AccountSettings, BusinessSettings, InvoiceSettings, PrintSettings, UsersSettings, ReminderSettings, CaSettings, Pricing, Refer, Help } from './pages/Settings'

const PAGES = {
  dashboard: Dashboard,
  parties: PartiesList, 'party-detail': PartyDetail, 'shared-ledger': SharedLedger,
  items: ItemsList, 'item-detail': ItemDetail, godown: Godown,
  'voucher-edit': VoucherEditor, 'voucher-view': VoucherView,
  'payment-in': PaymentList, 'payment-out': PaymentList, 'payment-in-new': PaymentForm, 'payment-out-new': PaymentForm,
  reports: ReportsHome, 'reports-view': ReportView,
  'cash-bank': CashBank, expenses: ExpensesList, 'expense-new': ExpenseForm,
  'e-invoicing': EInvoicing, 'automated-bills': AutoBills, staff: Staff, 'staff-activity': Activity,
  'online-orders': OnlineOrders, 'sms-marketing': SmsMarketing, pos: Pos,
  'settings-account': AccountSettings, 'settings-business': BusinessSettings, 'settings-invoice': InvoiceSettings,
  'settings-print': PrintSettings, 'settings-users': UsersSettings, 'settings-reminders': ReminderSettings,
  'settings-ca': CaSettings, 'settings-pricing': Pricing, 'settings-refer': Refer, 'settings-help': Help,
}
const FULL_SCREEN = new Set(['voucher-edit', 'pos'])

function Splash({ children }) {
  return <div className="splash"><Logo />{children}</div>
}

function Routes() {
  const { route } = useRouter()
  const { status, error, reload, goOffline } = useData()
  const { logout } = useAuth()
  if (status === 'loading') return <Splash><p className="muted">Loading your business data…</p></Splash>
  if (status === 'error') {
    return (
      <Splash>
        <Empty icon="alert" title="Couldn't load data from the server" text={`${error} (${API_BASE})`}
          action={<div className="row gap"><Btn onClick={reload}>Retry</Btn><Btn variant="outline" onClick={goOffline}>Open offline demo</Btn><Btn variant="ghost" onClick={logout}>Sign out</Btn></div>} />
      </Splash>
    )
  }
  const Page = PAGES[route.page] || (DOCS[typeFromPage(route.page)] ? VoucherList : Dashboard)
  return (
    <Shell bare={FULL_SCREEN.has(route.page)}>
      <Page key={`${route.page}:${JSON.stringify(route.params)}`} />
    </Shell>
  )
}

export default function App() {
  const { user, status } = useAuth()
  if (status === 'checking') return <Splash><p className="muted">Signing you in…</p></Splash>
  if (!user) return <Login />
  return (
    <DataProvider>
      <Routes />
    </DataProvider>
  )
}
