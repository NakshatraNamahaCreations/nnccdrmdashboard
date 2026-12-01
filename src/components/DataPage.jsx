import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Download } from 'lucide-react'
import { PageHeader, Card, Table, SearchInput, EmptyRow, Modal, Field } from './ui'
import { useStore } from '../store/StoreContext'
import { exportCSV } from '../utils/export'

/**
 * Generic, fully-working CRUD list page.
 *
 * props:
 *  - title, subtitle, newLabel
 *  - collection: store key (e.g. 'quotations')
 *  - searchKeys: [fieldNames] to match against
 *  - filter: { key, options: [...] }  (optional status tabs; 'All' added automatically)
 *  - summary: (rows) => [{ label, value, tone }]
 *  - columns: [{ key, label, align, render?(row) }]  (actions column auto-appended)
 *  - fields: [{ name, label, type, options?, required?, full?, placeholder? }]
 *  - defaults: object | () => object   (values for a new record)
 */
export default function DataPage({
  title,
  subtitle,
  newLabel = 'Add New',
  collection,
  searchKeys = ['id'],
  filter,
  summary,
  columns,
  fields = [],
  defaults = {},
}) {
  const { state, add, update, remove } = useStore()
  const rows = state[collection]

  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('All')
  const [editing, setEditing] = useState(null) // row being edited, or {} for new
  const [confirm, setConfirm] = useState(null) // row pending delete

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const hay = searchKeys.map((k) => String(r[k] ?? '')).join(' ').toLowerCase()
      const matchQuery = hay.includes(query.toLowerCase())
      const matchFilter = !filter || tab === 'All' || r[filter.key] === tab
      return matchQuery && matchFilter
    })
  }, [rows, query, tab, filter, searchKeys])

  const summaryCards = summary ? summary(rows) : []
  const toneClass = {
    green: 'text-emerald-600', red: 'text-rose-600', amber: 'text-amber-600',
    brand: 'text-brand-600', violet: 'text-violet-600', slate: 'text-slate-900',
  }

  const allColumns = [...columns, { key: '__actions', label: '', align: 'right' }]

  const openNew = () => setEditing({ ...(typeof defaults === 'function' ? defaults(state) : defaults) })
  const openEdit = (row) => setEditing({ ...row })

  const save = () => {
    const payload = normalize(editing, fields)
    if (editing.id && rows.some((r) => r.id === editing.id)) {
      update(collection, editing.id, payload)
    } else {
      add(collection, payload)
    }
    setEditing(null)
  }

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCSV(`${collection}.csv`, filtered)}><Download size={16} /> Export</button>
            <button className="btn-primary" onClick={openNew}><Plus size={16} /> {newLabel}</button>
          </>
        }
      />

      {summaryCards.length > 0 && (
        <div className={`mb-5 grid grid-cols-1 gap-4 ${
          { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' }[Math.min(summaryCards.length, 4)]
        }`}>
          {summaryCards.map((c) => (
            <Card key={c.label} bodyClass="p-5">
              <p className="text-sm text-slate-500">{c.label}</p>
              <p className={`mt-1 text-xl font-bold ${toneClass[c.tone] || 'text-slate-900'}`}>{c.value}</p>
            </Card>
          ))}
        </div>
      )}

      <Card bodyClass="p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full max-w-xs">
            <SearchInput value={query} onChange={setQuery} placeholder={`Search ${title.toLowerCase()}…`} />
          </div>
          {filter && (
            <div className="flex flex-wrap gap-1">
              {['All', ...filter.options].map((f) => (
                <button
                  key={f}
                  onClick={() => setTab(f)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    tab === f ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>

        <Table columns={allColumns}>
          {filtered.length === 0 && <EmptyRow colSpan={allColumns.length} />}
          {filtered.map((row) => (
            <tr key={row.id} className="group hover:bg-slate-50/70">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-5 py-3.5 ${col.align === 'right' ? 'text-right' : ''} ${col.cellClass || 'text-slate-700'}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
              <td className="px-5 py-3.5">
                <div className="flex justify-end gap-1 text-slate-400">
                  <button onClick={() => openEdit(row)} className="rounded p-1.5 hover:bg-slate-100 hover:text-slate-700" title="Edit">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => setConfirm(row)} className="rounded p-1.5 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      {/* Add / Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id && rows.some((r) => r.id === editing.id) ? `Edit ${title.replace(/s$/, '')}` : `New ${title.replace(/s$/, '')}`}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" onClick={save}>Save</button>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            {fields.map((f, idx) => {
              // Section divider spanning the full width.
              if (f.type === 'section') {
                return (
                  <div key={`sec-${idx}`} className={`sm:col-span-2 ${idx === 0 ? '' : 'mt-2'} border-b border-slate-100 pb-1.5`}>
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-600">{f.label}</p>
                  </div>
                )
              }

              // Toggle / boolean field.
              if (f.type === 'checkbox') {
                const on = !!editing[f.name]
                return (
                  <div key={f.name} className={`flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 ${f.full ? 'sm:col-span-2' : ''}`}>
                    <span className="text-sm font-medium text-slate-700">{f.label}</span>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, [f.name]: !on })}
                      className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-brand-600' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </div>
                )
              }

              const opts = typeof f.options === 'function' ? f.options(state) : f.options
              return (
                <Field key={f.name} label={f.label} className={f.full ? 'sm:col-span-2' : ''}>
                  {f.type === 'select' ? (
                    <select
                      className="input"
                      value={editing[f.name] ?? ''}
                      onChange={(e) => setEditing({ ...editing, [f.name]: e.target.value })}
                    >
                      <option value="">Select…</option>
                      {opts.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      className="input"
                      rows={2}
                      placeholder={f.placeholder}
                      value={editing[f.name] ?? ''}
                      onChange={(e) => setEditing({ ...editing, [f.name]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="input"
                      type={f.type || 'text'}
                      placeholder={f.placeholder}
                      value={editing[f.name] ?? ''}
                      onChange={(e) => setEditing({ ...editing, [f.name]: e.target.value })}
                    />
                  )}
                </Field>
              )
            })}
          </div>
        )}
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete record"
        size="sm"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => { remove(collection, confirm.id); setConfirm(null) }}>Delete</button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <span className="font-semibold text-slate-900">{confirm?.id}</span>? This cannot be undone.
        </p>
      </Modal>
    </div>
  )
}

function normalize(obj, fields) {
  const out = { ...obj }
  fields.forEach((f) => {
    if (!f.name) return
    if (f.type === 'number') out[f.name] = Number(out[f.name]) || 0
    if (f.type === 'checkbox') out[f.name] = !!out[f.name]
  })
  return out
}
