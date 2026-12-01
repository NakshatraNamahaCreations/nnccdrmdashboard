// CSV export + printable invoice helpers.

const SKIP = ['_id', '__v', 'createdAt', 'updatedAt', 'lines']

export function exportCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert('Nothing to export.')
    return
  }
  const cols = Object.keys(rows[0]).filter((k) => !SKIP.includes(k))
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [
    cols.join(','),
    ...rows.map((r) => cols.map((c) => esc(r[c])).join(',')),
  ].join('\n')

  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const inr = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(v || 0)

export function printInvoice(inv, company = {}) {
  const lines = inv.lines || []
  let subtotal = 0
  let tax = 0
  const rows = lines
    .map((l) => {
      const base = (Number(l.qty) || 0) * (Number(l.price) || 0)
      const lineTax = (base * (Number(l.gst) || 0)) / 100
      subtotal += base
      tax += lineTax
      return `<tr>
        <td>${l.item || ''}</td>
        <td class="r">${l.qty || 0}</td>
        <td class="r">${inr(l.price)}</td>
        <td class="r">${l.gst || 0}%</td>
        <td class="r">${inr(base + lineTax)}</td>
      </tr>`
    })
    .join('')

  const grand = inv.amount ?? subtotal + tax
  const balance = (inv.amount || 0) - (inv.paid || 0)

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${inv.id}</title>
  <style>
    *{font-family:Inter,Arial,sans-serif;box-sizing:border-box}
    body{margin:0;padding:40px;color:#0f172a}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0d9488;padding-bottom:16px}
    .brand{font-size:22px;font-weight:800}
    .muted{color:#64748b;font-size:13px}
    h1{font-size:28px;margin:0;color:#0d9488}
    .meta{margin-top:24px;display:flex;justify-content:space-between;font-size:14px}
    table{width:100%;border-collapse:collapse;margin-top:24px;font-size:14px}
    th{background:#f1f5f9;text-align:left;padding:10px;font-size:12px;text-transform:uppercase;color:#64748b}
    td{padding:10px;border-bottom:1px solid #eef2f7}
    .r{text-align:right}
    .totals{margin-top:20px;margin-left:auto;width:280px;font-size:14px}
    .totals div{display:flex;justify-content:space-between;padding:4px 0}
    .grand{border-top:2px solid #0f172a;margin-top:6px;padding-top:8px;font-weight:800;font-size:18px}
    .status{display:inline-block;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;background:#e0f2f1;color:#0d9488}
    .foot{margin-top:40px;font-size:12px;color:#94a3b8;border-top:1px solid #eef2f7;padding-top:12px}
  </style></head><body>
    <div class="head">
      <div>
        <div class="brand">${company.name || 'NNC Enterprises'}</div>
        <div class="muted">${company.address || ''}</div>
        <div class="muted">GSTIN: ${company.gstin || '-'} · ${company.phone || ''}</div>
      </div>
      <div style="text-align:right">
        <h1>INVOICE</h1>
        <div class="muted">${inv.id}</div>
        <div class="status">${inv.status || ''}</div>
      </div>
    </div>
    <div class="meta">
      <div><div class="muted">BILL TO</div><div style="font-weight:700;font-size:16px">${inv.party || ''}</div></div>
      <div style="text-align:right">
        <div class="muted">Invoice Date: <b>${inv.date || ''}</b></div>
        <div class="muted">Due Date: <b>${inv.dueDate || ''}</b></div>
      </div>
    </div>
    <table>
      <thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">GST</th><th class="r">Amount</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5" style="color:#94a3b8">No line items</td></tr>'}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>${inr(subtotal)}</span></div>
      <div><span>GST</span><span>${inr(tax)}</span></div>
      <div class="grand"><span>Grand Total</span><span>${inr(grand)}</span></div>
      <div><span>Received</span><span>${inr(inv.paid)}</span></div>
      <div><span>Balance Due</span><span>${inr(balance)}</span></div>
    </div>
    <div class="foot">${company.terms || 'Thank you for your business.'}</div>
    <script>window.onload=function(){window.print()}</script>
  </body></html>`

  const w = window.open('', '_blank', 'width=820,height=920')
  if (!w) {
    alert('Please allow pop-ups to print the invoice.')
    return
  }
  w.document.write(html)
  w.document.close()
}
