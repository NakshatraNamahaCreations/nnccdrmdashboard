// All state changes go through this reducer. DataContext diffs the result
// against the previous state and syncs the changed records to the backend.
import { DOCS, PAYMENTS, DOC_LABEL } from '../lib/constants'
import { uid } from '../lib/format'

let actor = 'Admin'
export const setActor = (name) => { actor = name || 'Admin' }

const nextNumber = (state, type) => {
  const n = state.settings.numbering[type] || 1
  return { number: `${state.settings.prefix[type] || ''}${n}`, numbering: { ...state.settings.numbering, [type]: n + 1 } }
}

const log = (state, action, doc) => [
  { id: uid('a'), at: new Date().toISOString().slice(0, 16), user: actor, action, doc },
  ...state.activity,
]

function upsert(list, rec) {
  const i = list.findIndex((x) => x.id === rec.id)
  if (i === -1) return [rec, ...list]
  const out = list.slice()
  out[i] = rec
  return out
}

export function reducer(state, a) {
  switch (a.type) {
    case 'party/save': {
      const isNew = !a.party.id
      const p = isNew ? { ...a.party, id: uid('p') } : a.party
      return { ...state, parties: upsert(state.parties, p), activity: log(state, isNew ? 'Created' : 'Edited', `Party ${p.name}`) }
    }
    case 'party/delete':
      return { ...state, parties: state.parties.filter((p) => p.id !== a.id) }

    case 'item/save': {
      const isNew = !a.item.id
      const it = isNew ? { ...a.item, id: uid('i') } : a.item
      return { ...state, items: upsert(state.items, it), activity: log(state, isNew ? 'Created' : 'Edited', `Item ${it.name}`) }
    }
    case 'item/delete':
      return { ...state, items: state.items.filter((i) => i.id !== a.id) }

    case 'voucher/save': {
      let s = { ...state }
      let v = a.voucher
      const isNew = !v.id
      if (isNew) {
        const { number, numbering } = v.number ? { number: v.number, numbering: s.settings.numbering } : nextNumber(s, v.type)
        v = { ...v, id: uid('v'), number, status: v.status || 'active' }
        s.settings = { ...s.settings, numbering }
      }
      s.vouchers = upsert(s.vouchers, v)
      // Converting a quotation/challan/PO closes the source document.
      if (isNew && v.sourceId) s.vouchers = s.vouchers.map((x) => (x.id === v.sourceId ? { ...x, status: 'closed' } : x))
      // Amount received/paid at billing time becomes a linked payment.
      const payType = Object.entries(PAYMENTS).find(([, p]) => p.settles === v.type)
      if (isNew && payType && Number(a.received) > 0) {
        const { number, numbering } = nextNumber(s, payType[0])
        s.settings = { ...s.settings, numbering }
        s.payments = [{
          id: uid('pm'), type: payType[0], number, date: v.date, partyId: v.partyId, amount: Number(a.received), discount: 0,
          mode: a.mode || 'Cash', accountId: a.accountId || 'cash', notes: `Against ${DOCS[v.type].label} ${v.number}`,
          settlements: [{ voucherId: v.id, amount: Number(a.received) }], auto: true,
        }, ...s.payments]
      }
      s.activity = log(s, isNew ? 'Created' : 'Edited', `${DOCS[v.type].label} ${v.number}`)
      s._last = v.id
      return s
    }
    case 'voucher/cancel': {
      const v = state.vouchers.find((x) => x.id === a.id)
      return { ...state, vouchers: state.vouchers.map((x) => (x.id === a.id ? { ...x, status: 'cancelled' } : x)), activity: log(state, 'Cancelled', `${DOC_LABEL[v?.type] || 'Voucher'} ${v?.number || ''}`) }
    }
    case 'voucher/delete': {
      const v = state.vouchers.find((x) => x.id === a.id)
      return {
        ...state,
        vouchers: state.vouchers.filter((x) => x.id !== a.id),
        payments: state.payments.map((p) => (p.settlements.some((s) => s.voucherId === a.id) ? { ...p, settlements: p.settlements.filter((s) => s.voucherId !== a.id) } : p)),
        deleted: [{ ...v, deletedAt: new Date().toISOString() }, ...state.deleted],
        activity: log(state, 'Deleted', `${DOC_LABEL[v.type]} ${v.number}`),
      }
    }
    case 'voucher/restore': {
      const { deletedAt, ...v } = state.deleted.find((x) => x.id === a.id)
      return { ...state, vouchers: [v, ...state.vouchers], deleted: state.deleted.filter((x) => x.id !== a.id), activity: log(state, 'Restored', `${DOC_LABEL[v.type]} ${v.number}`) }
    }

    case 'payment/save': {
      let s = { ...state }
      let p = a.payment
      const isNew = !p.id
      if (isNew) {
        const { number, numbering } = nextNumber(s, p.type)
        p = { ...p, id: uid('pm'), number }
        s.settings = { ...s.settings, numbering }
      }
      s.payments = upsert(s.payments, p)
      s.activity = log(s, isNew ? 'Created' : 'Edited', `${PAYMENTS[p.type].label} ${p.number}`)
      return s
    }
    case 'payment/delete':
      return { ...state, payments: state.payments.filter((p) => p.id !== a.id) }

    case 'expense/save': {
      let s = { ...state }
      let e = a.expense
      const isNew = !e.id
      if (isNew) {
        const { number, numbering } = nextNumber(s, 'expense')
        e = { ...e, id: uid('e'), number }
        s.settings = { ...s.settings, numbering }
      }
      s.expenses = upsert(s.expenses, e)
      s.activity = log(s, isNew ? 'Created' : 'Edited', `Expense ${e.number}`)
      return s
    }
    case 'expense/delete':
      return { ...state, expenses: state.expenses.filter((e) => e.id !== a.id) }

    case 'account/save':
      return { ...state, accounts: upsert(state.accounts, a.account.id ? a.account : { ...a.account, id: uid('b') }) }
    case 'account/delete':
      return { ...state, accounts: state.accounts.filter((x) => x.id !== a.id) }
    case 'banktxn/add':
      return { ...state, bankTxns: [{ ...a.txn, id: uid('bt') }, ...state.bankTxns] }

    case 'business/update':
      return { ...state, business: { ...state.business, ...a.patch }, activity: log(state, 'Edited', 'Business settings') }
    case 'settings/update':
      return { ...state, settings: { ...state.settings, ...a.patch } }

    case 'staff/save':
      return { ...state, staff: upsert(state.staff, a.staff.id ? a.staff : { ...a.staff, id: uid('st'), attendance: {} }) }
    case 'staff/mark':
      return { ...state, staff: state.staff.map((s) => (s.id === a.id ? { ...s, attendance: { ...s.attendance, [a.date]: a.value } } : s)) }

    case 'user/save':
      return { ...state, users: upsert(state.users, a.user.id ? a.user : { ...a.user, id: uid('u'), status: 'Invitation Sent' }) }
    case 'user/delete':
      return { ...state, users: state.users.filter((u) => u.id !== a.id) }

    case 'ca/save':
      return { ...state, ca: a.ca }

    case 'autobill/save':
      return { ...state, autoBills: upsert(state.autoBills, a.bill.id ? a.bill : { ...a.bill, id: uid('ab') }) }
    case 'autobill/toggle':
      return { ...state, autoBills: state.autoBills.map((b) => (b.id === a.id ? { ...b, active: !b.active } : b)) }

    case 'campaign/save':
      return { ...state, campaigns: [{ ...a.campaign, id: uid('c') }, ...state.campaigns], sms: { quota: state.sms.quota - a.campaign.sent } }

    case 'store/update':
      return { ...state, onlineStore: { ...state.onlineStore, ...a.patch } }

    case 'einvoice/generate':
      return {
        ...state,
        vouchers: state.vouchers.map((v) => (v.id === a.id ? { ...v, [a.kind]: a.value } : v)),
        activity: log(state, a.kind === 'irn' ? 'Generated e-Invoice' : 'Generated e-Way Bill', a.label),
      }

    case 'replace':
      return a.state

    default:
      return state
  }
}
