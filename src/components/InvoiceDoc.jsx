// The printable invoice (all document types share it). Four themes.
import { DOCS, DOC_TITLES, stateCode } from '../lib/constants'
import { money, num, fmtDate, amountInWords } from '../lib/format'

export function FakeQR({ text, size = 84 }) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const n = 21
  const cells = []
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
      let on
      if (finder) {
        const fx = x > 13 ? x - 14 : x
        const fy = y > 13 ? y - 14 : y
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)
      } else {
        h = Math.imul(h ^ (x * 31 + y), 16777619)
        on = (h >>> 7) & 1
      }
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }
  return (
    <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="qr" aria-label="UPI QR code">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {cells}
    </svg>
  )
}

export const Signature = ({ width = 120, height = 44 }) => (
  <svg width={width} height={height} viewBox="0 0 120 44" aria-hidden="true">
    <path d="M6 32c10-20 18-24 22-12s-6 18 4 8 14-22 20-10-2 16 10 4 18-10 26-4 10 4 24-2" fill="none" stroke="#1c2b4a" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

export default function InvoiceDoc({ state, voucher: v, totals: t, theme, color }) {
  const b = state.business
  const s = state.settings
  const th = theme || s.theme
  const col = color || s.themeColor
  const party = state.parties.find((p) => p.id === v.partyId)
  const d = DOCS[v.type]
  const isPurchase = d.group === 'purchases'
  const paid = v._paid || 0
  const balance = Math.max(0, t.total - paid)
  const hsnRows = Object.values(t.lines.reduce((acc, l) => {
    const k = `${l.hsn || '-'}|${l.gstRate}`
    acc[k] = acc[k] || { hsn: l.hsn || '-', rate: l.gstRate, taxable: 0, tax: 0 }
    acc[k].taxable += l.taxable
    acc[k].tax += l.tax
    return acc
  }, {}))
  const addr = (p) => [p.address, p.city, p.state, p.pincode].filter(Boolean).join(', ')

  return (
    <article className={`invoice inv-${th}`} style={{ '--inv': col }}>
      <div className="inv-top">
        <span className="inv-title">{DOC_TITLES[v.type]}</span>
        {!isPurchase && v.type === 'sales_invoice' && <span className="inv-copy">ORIGINAL FOR RECIPIENT</span>}
      </div>
      <header className="inv-head">
        <div className="inv-biz">
          <div className="inv-logo">{b.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
          <div>
            <h2>{b.name}</h2>
            <p>{[b.address, b.city, b.state].filter(Boolean).join(', ')}{b.pincode ? ` - ${b.pincode}` : ''}</p>
            <p>{b.gstRegistered && b.gstin && <><b>GSTIN:</b> {b.gstin}   </>}{b.pan && <><b>PAN:</b> {b.pan}</>}</p>
            <p>{s.showPhone && b.phone && <><b>Mobile:</b> {b.phone}   </>}{b.email && <><b>Email:</b> {b.email}</>}</p>
            {b.extra?.map((x) => <p key={x.k}><b>{x.k}:</b> {x.v}</p>)}
          </div>
        </div>
        <dl className="inv-meta">
          <div><dt>{d.label} No.</dt><dd>{v.number || '—'}</dd></div>
          <div><dt>{d.label} Date</dt><dd>{fmtDate(v.date)}</dd></div>
          {v.dueDate && <div><dt>{d.dueLabel || 'Due Date'}</dt><dd>{fmtDate(v.dueDate)}</dd></div>}
          {v.originalNo && <div><dt>Supplier Invoice No.</dt><dd>{v.originalNo}</dd></div>}
          {v.irn && <div className="wide"><dt>IRN</dt><dd className="mono tiny">{v.irn}</dd></div>}
          {v.ewb && <div><dt>E-Way Bill No.</dt><dd>{v.ewb.number}</dd></div>}
        </dl>
      </header>

      <section className="inv-parties">
        <div>
          <h4>{isPurchase ? 'BILL FROM' : 'BILL TO'}</h4>
          {party ? <>
            <strong>{party.name.toUpperCase()}</strong>
            <p>{addr(party)}</p>
            {party.gstin && <p><b>GSTIN:</b> {party.gstin}</p>}
            {party.phone && <p><b>Mobile:</b> {party.phone}</p>}
            <p><b>Place of Supply:</b> {party.state || b.state} ({stateCode(party.state || b.state)})</p>
          </> : <p className="muted">Cash Sale</p>}
        </div>
        {party && (
          <div>
            <h4>SHIP TO</h4>
            <strong>{(v.shipTo?.label || party.name).toUpperCase()}</strong>
            <p>{v.shipTo?.address || addr(party)}</p>
          </div>
        )}
      </section>

      <table className="inv-table">
        <thead><tr><th>S.NO.</th><th className="l">ITEMS</th><th>HSN/SAC</th><th className="r">QTY.</th><th className="r">RATE</th><th className="r">DISC.</th><th className="r">TAX</th><th className="r">AMOUNT</th></tr></thead>
        <tbody>
          {t.lines.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td className="l"><strong>{l.name}</strong>{s.showDescription && l.description && <div className="inv-desc">{l.description}</div>}</td>
              <td>{l.hsn || '-'}</td>
              <td className="r">{num(l.qty)} {l.unit}</td>
              <td className="r">{num(l.price)}</td>
              <td className="r">{l.discount ? num(l.discount) : '-'}</td>
              <td className="r">{num(l.tax)}<div className="inv-desc">({l.gstRate}%)</div></td>
              <td className="r">{num(l.amount)}</td>
            </tr>
          ))}
          {t.charges.map((c, i) => (
            <tr key={`c${i}`} className="inv-charge">
              <td /><td className="l" colSpan={5}>{c.label}</td><td className="r">{num(c.tax)}</td><td className="r">{num(c.total)}</td>
            </tr>
          ))}
          <tr className="inv-filler"><td colSpan={8} /></tr>
        </tbody>
        <tfoot>
          <tr><td /><td className="l"><strong>TOTAL</strong></td><td /><td className="r">{num(t.qty)}</td><td /><td className="r">{num(t.lineDiscount)}</td><td className="r">{num(t.tax)}</td><td className="r"><strong>{money(t.total)}</strong></td></tr>
        </tfoot>
      </table>

      <section className="inv-bottom">
        <div className="inv-left">
          {th === 'gst-classic' && (
            <table className="inv-hsn">
              <thead><tr><th>HSN/SAC</th><th>Taxable Value</th>{t.interState ? <th>IGST</th> : <><th>CGST</th><th>SGST</th></>}<th>Total Tax</th></tr></thead>
              <tbody>
                {hsnRows.map((r) => (
                  <tr key={r.hsn + r.rate}>
                    <td>{r.hsn}</td><td>{num(r.taxable)}</td>
                    {t.interState
                      ? <td>{num(r.tax)} <small>({r.rate}%)</small></td>
                      : <><td>{num(r.tax / 2)} <small>({r.rate / 2}%)</small></td><td>{num(r.tax / 2)} <small>({r.rate / 2}%)</small></td></>}
                    <td>{num(r.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="inv-words"><b>Total Amount (in words)</b><br />{amountInWords(t.total)}</p>
          {!isPurchase && (
            <div className="inv-bank">
              <div>
                <b>Bank Details</b>
                <p>Name: {b.bank.holder}</p>
                <p>A/c No: {b.bank.accountNo}</p>
                <p>IFSC: {b.bank.ifsc}</p>
                <p>Bank: {b.bank.bankName}</p>
              </div>
              {b.upi && <div className="inv-upi"><FakeQR text={`${b.upi}${t.total}`} /><span>Pay via UPI<br />{b.upi}</span></div>}
            </div>
          )}
          {v.notes && <p className="inv-notes"><b>Notes</b><br />{v.notes}</p>}
          {(v.terms ?? s.terms) && <div className="inv-terms"><b>Terms and Conditions</b><pre>{v.terms ?? s.terms}</pre></div>}
        </div>
        <div className="inv-right">
          <dl className="inv-totals">
            <div><dt>Taxable Amount</dt><dd>{money(t.taxable, { fixed: true })}</dd></div>
            {t.split.filter((x) => x.rate).map((x) => t.interState
              ? <div key={x.rate}><dt>IGST @{x.rate}%</dt><dd>{money(x.igst, { fixed: true })}</dd></div>
              : [<div key={`c${x.rate}`}><dt>CGST @{x.rate / 2}%</dt><dd>{money(x.cgst, { fixed: true })}</dd></div>,
                 <div key={`s${x.rate}`}><dt>SGST @{x.rate / 2}%</dt><dd>{money(x.sgst, { fixed: true })}</dd></div>])}
            {t.billDiscount > 0 && <div><dt>Discount</dt><dd>- {money(t.billDiscount, { fixed: true })}</dd></div>}
            {t.tcs > 0 && <div><dt>TCS @{v.tcsRate}%</dt><dd>{money(t.tcs, { fixed: true })}</dd></div>}
            {t.roundOff !== 0 && <div><dt>Round Off</dt><dd>{t.roundOff > 0 ? '+' : '-'} {money(Math.abs(t.roundOff), { fixed: true })}</dd></div>}
            <div className="inv-grand"><dt>Total Amount</dt><dd>{money(t.total, { fixed: true })}</dd></div>
            {d.payable && <div><dt>{isPurchase ? 'Paid Amount' : 'Received Amount'}</dt><dd>{money(paid, { fixed: true })}</dd></div>}
            {d.payable && <div><dt>Balance</dt><dd>{money(balance, { fixed: true })}</dd></div>}
            {s.showPartyBalance && party && v._partyBal != null && <div className="muted"><dt>Party Balance</dt><dd>{money(Math.abs(v._partyBal))}</dd></div>}
          </dl>
          <div className="inv-sign">
            {b.signature && <Signature />}
            <span>Authorised Signatory For</span>
            <strong>{b.name}</strong>
          </div>
        </div>
      </section>
    </article>
  )
}
