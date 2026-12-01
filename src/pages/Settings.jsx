import { useState } from 'react'
import { Save, Check, RotateCcw } from 'lucide-react'
import { PageHeader, Card, Field, Tabs } from '../components/ui'
import { useStore } from '../store/StoreContext'
import { ACCENTS } from '../theme/palettes'

export default function Settings() {
  const { state, setSettings, reset } = useStore()
  const settings = state.settings
  const [tab, setTab] = useState('Business Profile')
  const [saved, setSaved] = useState(false)

  const flash = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const setCompany = (patch) => setSettings({ company: { ...settings.company, ...patch } })
  const setInvoice = (patch) => setSettings({ invoice: { ...settings.invoice, ...patch } })
  const setNotif = (patch) => setSettings({ notifications: { ...settings.notifications, ...patch } })

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Configure your business profile and preferences."
        actions={
          saved ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
              <Check size={16} /> Saved
            </span>
          ) : null
        }
      />

      <Card bodyClass="p-0">
        <div className="border-b border-slate-100 px-4">
          <Tabs tabs={['Business Profile', 'Invoice', 'Notifications', 'Appearance']} active={tab} onChange={setTab} />
        </div>

        <div className="p-6">
          {tab === 'Business Profile' && (
            <div className="max-w-2xl">
              <div className="mb-6 flex items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-600 text-2xl font-bold text-white">
                  {settings.company.name?.[0] || 'N'}
                </span>
                <div>
                  <button className="btn-secondary text-xs">Upload Logo</button>
                  <p className="mt-1 text-xs text-slate-400">PNG or JPG, up to 2MB</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Business Name"><input className="input" value={settings.company.name} onChange={(e) => setCompany({ name: e.target.value })} /></Field>
                <Field label="GSTIN"><input className="input" value={settings.company.gstin} onChange={(e) => setCompany({ gstin: e.target.value })} /></Field>
                <Field label="Phone"><input className="input" value={settings.company.phone} onChange={(e) => setCompany({ phone: e.target.value })} /></Field>
                <Field label="Email"><input className="input" value={settings.company.email} onChange={(e) => setCompany({ email: e.target.value })} /></Field>
                <Field label="State"><input className="input" value={settings.company.state} onChange={(e) => setCompany({ state: e.target.value })} /></Field>
                <Field label="Address" className="sm:col-span-2"><textarea className="input" rows={2} value={settings.company.address} onChange={(e) => setCompany({ address: e.target.value })} /></Field>
              </div>
              <button className="btn-primary mt-6" onClick={flash}><Save size={16} /> Save Changes</button>
            </div>
          )}

          {tab === 'Invoice' && (
            <div className="max-w-2xl space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Invoice Prefix"><input className="input" value={settings.invoice.prefix} onChange={(e) => setInvoice({ prefix: e.target.value })} /></Field>
                <Field label="Next Invoice No."><input className="input" type="number" value={settings.invoice.next} onChange={(e) => setInvoice({ next: Number(e.target.value) })} /></Field>
                <Field label="Default Due (days)"><input className="input" type="number" value={settings.invoice.dueDays} onChange={(e) => setInvoice({ dueDays: Number(e.target.value) })} /></Field>
                <Field label="Default GST %"><input className="input" type="number" value={settings.invoice.defaultGst} onChange={(e) => setInvoice({ defaultGst: Number(e.target.value) })} /></Field>
              </div>
              <Field label="Terms & Conditions"><textarea className="input" rows={3} value={settings.invoice.terms} onChange={(e) => setInvoice({ terms: e.target.value })} /></Field>
              <ToggleRow label="Enable E-Invoicing" desc="Generate IRN for B2B invoices" on={settings.invoice.eInvoicing} onToggle={(v) => setInvoice({ eInvoicing: v })} />
              <ToggleRow label="Show Bank Details on Invoice" desc="Display account info for payments" on={settings.invoice.showBank} onToggle={(v) => setInvoice({ showBank: v })} />
              <button className="btn-primary" onClick={flash}><Save size={16} /> Save Changes</button>
            </div>
          )}

          {tab === 'Notifications' && (
            <div className="max-w-2xl space-y-3">
              <ToggleRow label="Payment Reminders" desc="Auto-remind customers before due date" on={settings.notifications.paymentReminders} onToggle={(v) => setNotif({ paymentReminders: v })} />
              <ToggleRow label="Low Stock Alerts" desc="Notify when stock falls below threshold" on={settings.notifications.lowStock} onToggle={(v) => setNotif({ lowStock: v })} />
              <ToggleRow label="Daily Sales Summary" desc="Receive a daily summary email" on={settings.notifications.dailySummary} onToggle={(v) => setNotif({ dailySummary: v })} />
              <ToggleRow label="New Order Alerts" desc="Get notified of new orders" on={settings.notifications.newOrders} onToggle={(v) => setNotif({ newOrders: v })} />
            </div>
          )}

          {tab === 'Appearance' && (
            <div className="max-w-2xl">
              <p className="label">Accent Color</p>
              <div className="flex flex-wrap gap-3">
                {Object.entries(ACCENTS).map(([key, a]) => (
                  <button
                    key={key}
                    onClick={() => setSettings({ accent: key })}
                    title={a.label}
                    className={`grid h-10 w-10 place-items-center rounded-full ring-2 ring-offset-2 transition-all ${settings.accent === key ? 'ring-slate-400' : 'ring-transparent hover:ring-slate-200'}`}
                    style={{ background: a.hex }}
                  >
                    {settings.accent === key && <Check size={16} className="text-white" />}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">Pick a color — the whole app updates instantly.</p>

              <p className="label mt-6">Theme</p>
              <div className="flex gap-3">
                {['light', 'dark', 'system'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setSettings({ theme: t })}
                    className={`btn-secondary capitalize ${settings.theme === t ? 'ring-2 ring-brand-200' : ''}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">Switch between light and dark — also available from the ☀/🌙 button in the header.</p>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <p className="label">Danger Zone</p>
                <button
                  className="btn-secondary text-rose-600"
                  onClick={() => { if (confirm('Reset all data to the original sample set? This clears everything you added.')) reset() }}
                >
                  <RotateCcw size={15} /> Reset all data
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

function ToggleRow({ label, desc, on, onToggle }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
      <button
        onClick={() => onToggle(!on)}
        className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-brand-600' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}
