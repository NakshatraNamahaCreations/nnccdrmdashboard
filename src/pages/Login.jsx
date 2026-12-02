import { useState } from 'react'
import Icon from '../components/Icon'
import { Logo } from '../components/ui'
import { useAuth } from '../store/AuthContext'

const POINTS = [
  ['file', 'GST invoices, quotations & challans'],
  ['box', 'Live stock, low-stock alerts & godowns'],
  ['wallet', 'Payments, cash & bank in one ledger'],
  ['chart', 'GSTR-1, 3B, P&L and balance sheet'],
]

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err.message || 'Sign in failed')
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <div className="login-side">
        <div className="row gap"><Logo size={38} /><strong style={{ color: '#fff', fontSize: 20 }}>NNC SalesCRM</strong></div>
        <div>
          <h2>Billing, stock and collections — running your business in one place.</h2>
          <p>Create GST-ready invoices in seconds, track every rupee owed, and file with confidence.</p>
          <div className="login-points">
            {POINTS.map(([icon, text]) => <div key={text}><Icon name={icon} size={16} />{text}</div>)}
          </div>
        </div>
        <span style={{ fontSize: 12, opacity: 0.7 }}>© {new Date().getFullYear()} NNC SalesCRM</span>
      </div>
      <div className="login-main">
        <form className="card login-card" onSubmit={submit}>
          <div>
            <h1>Sign in</h1>
            <p className="muted small">Welcome back — enter your details to continue.</p>
          </div>
          {error && <div className="alert-bad" role="alert">{error}</div>}
          <label className="field">
            <span className="field-label">Email</span>
            <input className="input" type="email" autoComplete="username" required autoFocus placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Password</span>
            <div className="input-group">
              <input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="addon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
              </button>
            </div>
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary login-btn">{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  )
}
