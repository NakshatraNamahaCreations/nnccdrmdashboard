import { useMemo, useState } from 'react'
import Icon from '../components/Icon'
import { Btn, Stat, PageHead, Select, Search, SortTh, Menu, RowMenu, Empty, Confirm, Tabs, Modal, Field, useToast } from '../components/ui'
import { ItemForm, StockAdjust, BulkImport } from '../components/forms'
import { useRouter } from '../router'
import { useData } from '../store/DataContext'
import { DOCS } from '../lib/constants'
import { stockOf, stockValue, lowStockItems, activeDocs, partyName } from '../lib/calc'
import { money, num, fmtDate, uid } from '../lib/format'

export function ItemsList() {
  const { state, dispatch } = useData()
  const { go } = useRouter()
  const toast = useToast()
  const [type, setType] = useState('product')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [sort, setSort] = useState({ k: 'name', dir: 'asc' })
  const [form, setForm] = useState(null)
  const [adjust, setAdjust] = useState(null)
  const [importing, setImporting] = useState(false)
  const [sel, setSel] = useState([])
  const [del, setDel] = useState(null)
  const low = lowStockItems(state)

  const rows = useMemo(() => {
    const s = q.toLowerCase()
    const lowIds = new Set(low.map((i) => i.id))
    return state.items
      .filter((i) => i.type === type)
      .filter((i) => !lowOnly || lowIds.has(i.id))
      .filter((i) => !cat || i.category === cat)
      .filter((i) => !s || i.name.toLowerCase().includes(s) || (i.code || '').toLowerCase().includes(s) || (i.hsn || '').includes(s))
      .map((i) => ({ ...i, stock: stockOf(state, i.id) }))
      .sort((a, b) => {
        const d = sort.k === 'name' ? a.name.localeCompare(b.name) : (a[sort.k] || 0) - (b[sort.k] || 0)
        return sort.dir === 'asc' ? d : -d
      })
  }, [state, type, q, cat, lowOnly, sort, low])
  const cats = [...new Set(state.items.map((i) => i.category).filter(Boolean))]
  const usedIds = new Set(state.vouchers.flatMap((v) => v.lines.map((l) => l.itemId)))

  return (
    <div className="page">
      <PageHead title="Items">
        <Menu trigger={<Btn variant="outline" icon="chart">Reports</Btn>} items={[
          { label: 'Stock Summary', onClick: () => go('reports-view', { key: 'stock_summary' }) },
          { label: 'Low Stock Summary', onClick: () => go('reports-view', { key: 'low_stock' }) },
          { label: 'Rate List', onClick: () => go('reports-view', { key: 'rate_list' }) },
          { label: 'Item Sales and Purchase Summary', onClick: () => go('reports-view', { key: 'item_sp_summary' }) },
        ]} />
      </PageHead>
      <div className="stats-2">
        <Stat icon="chart" label="Stock Value (purchase price)" value={money(stockValue(state))} onClick={() => go('reports-view', { key: 'stock_summary' })} />
        <Stat tone="warn" icon="box" label="Low Stock" value={low.length} active={lowOnly} onClick={() => setLowOnly((x) => !x)} />
      </div>
      <Tabs value={type} onChange={(t) => { setType(t); setSel([]) }} tabs={[
        { key: 'product', label: 'Products', badge: state.items.filter((i) => i.type === 'product').length },
        { key: 'service', label: 'Services', badge: state.items.filter((i) => i.type === 'service').length },
      ]} />
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search by name, code or HSN" />
        <Select value={cat} onChange={setCat} options={cats} placeholder="All Categories" aria-label="Category" />
        <span className="spacer" />
        <Menu trigger={<Btn variant="outline">Bulk Actions ▾</Btn>} items={[
          { label: 'Import items from Excel', icon: 'upload', onClick: () => setImporting(true) },
          { label: `Print barcode labels (${sel.length})`, icon: 'barcode', disabled: !sel.length, onClick: () => go('settings-print', { tab: 'barcode' }) },
          { label: `Delete selected (${sel.length})`, icon: 'trash', danger: true, disabled: !sel.length, onClick: () => setDel(sel) },
        ]} />
        <Btn icon="plus" onClick={() => setForm({})}>Create Item</Btn>
      </div>
      <div className="card flush"><div className="table-wrap">
        <table className="table stack">
          <thead><tr>
            <th className="chk"><input type="checkbox" aria-label="Select all" checked={sel.length > 0 && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} /></th>
            <SortTh label={type === 'service' ? 'Service Name' : 'Item Name'} k="name" sort={sort} setSort={setSort} />
            <th>{type === 'service' ? 'Service Code' : 'Item Code'}</th>
            {type === 'product' && <SortTh label="Stock QTY" k="stock" sort={sort} setSort={setSort} className="num" />}
            <SortTh label="Selling Price" k="salesPrice" sort={sort} setSort={setSort} className="num" />
            {type === 'product' && <SortTh label="Purchase Price" k="purchasePrice" sort={sort} setSort={setSort} className="num" />}
            <th />
          </tr></thead>
          <tbody>{rows.map((it) => (
            <tr key={it.id} className="clickable" onClick={() => go('item-detail', { id: it.id })}>
              <td className="chk" onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" aria-label={`Select ${it.name}`} checked={sel.includes(it.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, it.id] : s.filter((x) => x !== it.id)))} />
              </td>
              <td><strong>{it.name}</strong>{it.category && <div className="muted small">{it.category}</div>}</td>
              <td>{it.code || '-'}</td>
              {type === 'product' && <td className={`num ${it.lowStock && it.stock <= it.lowStock ? 'bad-text' : ''}`}>{num(it.stock)} {it.unit}</td>}
              <td className="num">{it.salesPrice ? money(it.salesPrice) : '-'}</td>
              {type === 'product' && <td className="num">{it.purchasePrice ? money(it.purchasePrice) : '-'}</td>}
              <td onClick={(e) => e.stopPropagation()}>
                <RowMenu items={[
                  { label: 'Edit', icon: 'edit', onClick: () => setForm({ item: it }) },
                  type === 'product' && { label: 'Adjust Stock', icon: 'box', onClick: () => setAdjust(it) },
                  { label: 'Delete', icon: 'trash', danger: true, onClick: () => setDel([it.id]) },
                ]} />
              </td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <Empty icon="box" title="No items found" action={<Btn icon="plus" onClick={() => setForm({})}>Create Item</Btn>} />}
      </div></div>
      {form && <ItemForm item={form.item} onClose={() => setForm(null)} />}
      {adjust && <StockAdjust item={adjust} onClose={() => setAdjust(null)} />}
      {importing && <BulkImport kind="items" onClose={() => setImporting(false)} />}
      {del && (
        <Confirm danger title="Delete items?" okLabel="Delete" onClose={() => setDel(null)}
          text={del.some((id) => usedIds.has(id)) ? 'Items already used on bills are kept (so old invoices stay correct). The rest will be removed.' : `${del.length} item(s) will be removed.`}
          onOk={() => { del.filter((id) => !usedIds.has(id)).forEach((id) => dispatch({ type: 'item/delete', id })); setSel([]); toast('Done') }} />
      )}
    </div>
  )
}

export function ItemDetail() {
  const { state } = useData()
  const { route, go, back } = useRouter()
  const [tab, setTab] = useState('details')
  const [editing, setEditing] = useState(false)
  const [adjusting, setAdjusting] = useState(false)
  const it = state.items.find((i) => i.id === route.params.id) || state.items[0]

  const moves = useMemo(() => {
    if (!it) return []
    const out = []
    for (const v of activeDocs(state.vouchers)) {
      const d = DOCS[v.type]
      for (const l of v.lines) if (l.itemId === it.id) out.push({ id: v.id + l.itemId, vid: v.id, date: v.date, type: d.label, number: v.number, party: partyName(state, v.partyId), qty: l.qty, sign: d.stock, price: l.price })
    }
    for (const a of it.adjustments || []) out.push({ id: a.date + a.qty + Math.random(), date: a.date, type: 'Stock Adjustment', number: '-', party: a.note || '-', qty: Math.abs(a.qty), sign: Math.sign(a.qty), price: 0 })
    return out.sort((a, b) => b.date.localeCompare(a.date))
  }, [state, it])
  const byParty = useMemo(() => {
    const m = {}
    for (const r of moves) {
      if (!r.vid) continue
      m[r.party] = m[r.party] || { party: r.party, qty: 0, amount: 0, type: r.type }
      m[r.party].qty += Number(r.qty)
      m[r.party].amount += r.qty * r.price
    }
    return Object.values(m)
  }, [moves])

  if (!it) return <div className="page"><Empty icon="box" title="No items yet" action={<Btn onClick={() => go('items')}>Go to Items</Btn>} /></div>
  const stock = stockOf(state, it.id)

  return (
    <div className="page">
      <PageHead title={it.name} back={() => back('items')} sub={`${it.category || 'Uncategorised'} · ${it.type === 'service' ? 'Service' : 'Product'}`}>
        {it.type === 'product' && <Btn variant="outline" icon="box" onClick={() => setAdjusting(true)}>Adjust Stock</Btn>}
        <Btn variant="outline" icon="edit" onClick={() => setEditing(true)}>Edit</Btn>
        <Btn icon="file" onClick={() => go('voucher-edit', { type: 'sales_invoice', itemId: it.id })}>Create Invoice</Btn>
      </PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'details', label: 'Item Details' }, ...(it.type === 'product' ? [{ key: 'stock', label: 'Stock Details' }] : []), { key: 'party', label: 'Party Wise Report' }]} />
      {tab === 'details' && (
        <div className="card">
          <dl className="dl-grid">
            <dt>Sales Price</dt><dd>{money(it.salesPrice)} <span className="muted small">without tax</span></dd>
            <dt>Purchase Price</dt><dd>{money(it.purchasePrice)}</dd>
            <dt>MRP</dt><dd>{it.mrp ? money(it.mrp) : '-'}</dd>
            <dt>Wholesale Price</dt><dd>{it.wholesalePrice ? money(it.wholesalePrice) : '-'}</dd>
            <dt>GST Rate</dt><dd>{it.gstRate}%</dd>
            <dt>{it.type === 'service' ? 'SAC' : 'HSN'} Code</dt><dd>{it.hsn || '-'}</dd>
            <dt>Item Code</dt><dd>{it.code || '-'}</dd>
            <dt>Unit</dt><dd>{it.unit}</dd>
            {it.type === 'product' && <>
              <dt>Current Stock</dt><dd className={it.lowStock && stock <= it.lowStock ? 'bad-text' : ''}>{num(stock)} {it.unit}</dd>
              <dt>Stock Value</dt><dd>{money(stock * it.purchasePrice)}</dd>
              <dt>Low Stock Level</dt><dd>{it.lowStock || '-'}</dd>
            </>}
            <dt>Description</dt><dd>{it.description || '-'}</dd>
          </dl>
        </div>
      )}
      {tab === 'stock' && (
        <div className="card flush"><div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Date</th><th>Transaction Type</th><th>Number</th><th>Party / Remark</th><th className="num">Quantity</th></tr></thead>
            <tbody>
              {moves.map((r) => (
                <tr key={r.id} className={r.vid ? 'clickable' : ''} onClick={() => r.vid && go('voucher-view', { id: r.vid })}>
                  <td>{fmtDate(r.date)}</td><td>{r.type}</td><td>{r.number}</td><td>{r.party}</td>
                  <td className={`num ${r.sign > 0 ? 'ok-text' : r.sign < 0 ? 'bad-text' : ''}`}>{r.sign > 0 ? '+' : r.sign < 0 ? '−' : ''}{r.qty} {it.unit}</td>
                </tr>
              ))}
              <tr className="sub-row"><td colSpan={4}>Opening stock</td><td className="num">{it.opening} {it.unit}</td></tr>
            </tbody>
          </table>
        </div></div>
      )}
      {tab === 'party' && (
        <div className="card flush"><div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Party</th><th>Via</th><th className="num">Quantity</th><th className="num">Amount (excl. tax)</th></tr></thead>
            <tbody>{byParty.map((r) => <tr key={r.party}><td>{r.party}</td><td>{r.type}</td><td className="num">{r.qty}</td><td className="num">{money(r.amount)}</td></tr>)}</tbody>
          </table>
          {byParty.length === 0 && <Empty title="This item hasn't been billed yet" />}
        </div></div>
      )}
      {editing && <ItemForm item={it} onClose={() => setEditing(false)} />}
      {adjusting && <StockAdjust item={it} onClose={() => setAdjusting(false)} />}
    </div>
  )
}

// Godowns are stored in settings.godowns; per-godown stock is tracked as transfers out of the main store.
export function Godown() {
  const { state, dispatch } = useData()
  const toast = useToast()
  const s = state.settings
  const godowns = s.godowns || [{ id: 'g1', name: 'Main Store', address: state.business.city || '' }]
  const transfers = s.godownStock || {} // { [godownId]: { [itemId]: qty } } for non-main godowns
  const [active, setActive] = useState(godowns[0].id)
  const [modal, setModal] = useState(null)
  const products = state.items.filter((i) => i.type === 'product')
  const main = godowns[0].id
  const qtyIn = (itemId, gid) => {
    if (gid !== main) return transfers[gid]?.[itemId] || 0
    const moved = Object.values(transfers).reduce((a, g) => a + (g[itemId] || 0), 0)
    return stockOf(state, itemId) - moved
  }
  const save = (patch) => dispatch({ type: 'settings/update', patch })

  if (!s.godownEnabled) {
    return (
      <div className="page">
        <PageHead title="Godown Management" />
        <div className="card center-card">
          <Icon name="warehouse" size={64} stroke={1.1} />
          <h2>Start managing multiple godowns</h2>
          <p className="muted">Track stock across godowns and store locations, and move stock between them in one entry.</p>
          <Btn onClick={() => save({ godownEnabled: true, godowns })}>Enable Godown</Btn>
        </div>
      </div>
    )
  }
  return (
    <div className="page">
      <PageHead title="Godown Management">
        <Btn variant="outline" icon="truck" disabled={godowns.length < 2} onClick={() => setModal('transfer')}>Transfer Stock</Btn>
        <Btn icon="plus" onClick={() => setModal('new')}>Add Godown</Btn>
      </PageHead>
      <div className="godown-grid">
        <div className="card flush">
          {godowns.map((g) => (
            <button key={g.id} type="button" className={`master-item ${active === g.id ? 'active' : ''}`} onClick={() => setActive(g.id)}>
              <span><strong>{g.name}</strong><span className="muted small">{g.address}</span></span>
              <span className="muted small">{products.filter((p) => qtyIn(p.id, g.id) > 0).length} items</span>
            </button>
          ))}
        </div>
        <div className="card flush"><div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Item</th><th className="num">Stock in godown</th><th className="num">Value</th></tr></thead>
            <tbody>{products.map((p) => {
              const n = qtyIn(p.id, active)
              return <tr key={p.id}><td>{p.name}</td><td className="num">{n} {p.unit}</td><td className="num">{money(n * p.purchasePrice)}</td></tr>
            })}</tbody>
          </table>
        </div></div>
      </div>
      {modal === 'new' && <GodownForm onClose={() => setModal(null)} onSave={(g) => { save({ godowns: [...godowns, { ...g, id: uid('g') }] }); toast('Godown added') }} />}
      {modal === 'transfer' && (
        <TransferForm godowns={godowns} products={products} qtyIn={qtyIn} onClose={() => setModal(null)}
          onSave={(from, to, itemId, n) => {
            const next = JSON.parse(JSON.stringify(transfers))
            if (from !== main) { next[from] = next[from] || {}; next[from][itemId] = (next[from][itemId] || 0) - n }
            if (to !== main) { next[to] = next[to] || {}; next[to][itemId] = (next[to][itemId] || 0) + n }
            save({ godownStock: next })
            toast('Stock transferred')
          }} />
      )}
    </div>
  )
}

function GodownForm({ onClose, onSave }) {
  const [f, setF] = useState({ name: '', address: '' })
  return (
    <Modal title="Add Godown" onClose={onClose} width={460} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={!f.name} onClick={() => { onSave(f); onClose() }}>Save</Btn>
    </>}>
      <Field label="Godown Name" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
      <Field label="Address"><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
    </Modal>
  )
}

function TransferForm({ godowns, products, qtyIn, onClose, onSave }) {
  const [from, setFrom] = useState(godowns[0].id)
  const [to, setTo] = useState(godowns[1].id)
  const [itemId, setItemId] = useState(products[0]?.id)
  const [qty, setQty] = useState('')
  const n = Number(qty) || 0
  const avail = itemId ? qtyIn(itemId, from) : 0
  const bad = from === to || n <= 0 || n > avail
  const opts = godowns.map((g) => ({ value: g.id, label: g.name }))
  return (
    <Modal title="Transfer Stock" onClose={onClose} width={520} footer={<>
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      <Btn disabled={bad} onClick={() => { onSave(from, to, itemId, n); onClose() }}>Transfer</Btn>
    </>}>
      <div className="grid-2">
        <Field label="From"><Select value={from} onChange={setFrom} options={opts} /></Field>
        <Field label="To"><Select value={to} onChange={setTo} options={opts} /></Field>
        <Field label="Item"><Select value={itemId} onChange={setItemId} options={products.map((p) => ({ value: p.id, label: p.name }))} /></Field>
        <Field label="Quantity" hint={`Available: ${avail}`}><input className="input" type="number" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
      </div>
      {from === to && <p className="bad-text small">Pick two different godowns.</p>}
    </Modal>
  )
}
