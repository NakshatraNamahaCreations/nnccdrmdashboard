// Sample business used on first run (and by "Reset sample data").
// Dates are relative to today so the dashboard always has recent activity.
import { today, addDays } from '../lib/format'

const L = (itemId, qty, price, discount) => ({ itemId, qty, price, discount, discountType: 'pct' })

function V(id, type, number, date, partyId, lines, o = {}) {
  return {
    id, type, number, date, partyId, lines,
    dueDate: o.due ? addDays(date, o.due) : null,
    charges: [], discount: { type: 'pct', value: 0 }, tcs: false, tcsRate: 0.1, autoRound: true, notes: '',
    status: o.status || 'active', linkedId: o.linked || null, originalNo: o.original || '',
  }
}
function P(id, type, number, date, partyId, amount, mode, accountId, settle) {
  return { id, type, number, date, partyId, amount, discount: 0, mode, accountId, notes: '', settlements: settle.map(([voucherId, amt]) => ({ voucherId, amount: amt })) }
}

// Copy item name/HSN/unit/GST rate onto each voucher line.
export function enrichLines(state) {
  const byId = Object.fromEntries(state.items.map((i) => [i.id, i]))
  state.vouchers = state.vouchers.map((v) => ({
    ...v,
    lines: v.lines.map((l) => {
      const it = byId[l.itemId] || {}
      return { name: it.name, hsn: it.hsn, unit: it.unit, gstRate: it.gstRate, ...l }
    }),
  }))
  return state
}

export function sampleState() {
  const T = today()
  const K = (n) => addDays(T, -n)
  return enrichLines({
    business: {
      name: 'Nakshatra Namaha Creations', phone: '', email: '',
      address: '', city: 'Bengaluru', state: 'Karnataka', pincode: '',
      gstRegistered: true, gstin: '', pan: '', eInvoicing: false, tds: false, tcs: true,
      businessTypes: ['Services'], industry: 'Information Technology', regType: 'Private Limited Company',
      extra: [],
      bank: { accountNo: '', ifsc: '', bankName: '', holder: 'Nakshatra Namaha Creations' },
      upi: '', signature: true,
    },
    settings: {
      theme: 'gst-classic', themeColor: '#0e7c86', showPartyBalance: true, freeQty: false, showDescription: true,
      showAltUnit: false, showPhone: true, showTime: false, priceHistory: true,
      thermal: { theme: 'compact', paper: '3', logo: true },
      terms: '1. Goods once sold will not be taken back.\n2. Interest @18% p.a. charged on payments delayed beyond the due date.\n3. Subject to Bengaluru jurisdiction.',
      numbering: { sales_invoice: 1013, quotation: 104, sales_return: 3, credit_note: 2, delivery_challan: 6, proforma: 9, purchase_invoice: 208, purchase_return: 2, debit_note: 2, purchase_order: 12, payment_in: 21, payment_out: 9, expense: 7 },
      prefix: { sales_invoice: 'NNC/', quotation: 'QT-', proforma: 'PI-', purchase_order: 'PO-', delivery_challan: 'DC-' },
      reminders: { partyOnTxn: true, partyDue: true, selfWhatsApp: true, selfDaily: false },
      favReports: ['balance_sheet', 'gstr1', 'pnl', 'party_statement'],
      godownEnabled: false,
    },
    parties: [
      { id: 'p1', type: 'customer', name: 'Sharma Electronics', phone: '9880011223', email: 'sharma.elec@gmail.com', gstin: '29AAKPS4321K1Z2', pan: 'AAKPS4321K', category: 'Retail', address: '12, SP Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560002', opening: 0, creditDays: 30, creditLimit: 200000 },
      { id: 'p2', type: 'customer', name: 'Lakshmi Textiles', phone: '9845566778', email: '', gstin: '33AACFL7788M1Z9', pan: '', category: 'Wholesale', address: '88, Town Hall Rd', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641001', opening: 12500, creditDays: 45, creditLimit: 0 },
      { id: 'p3', type: 'customer', name: 'Rahul Menon', phone: '9900112233', email: 'rahul.m@outlook.com', gstin: '', pan: '', category: 'Walk-in', address: 'HSR Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560102', opening: 0, creditDays: 0, creditLimit: 0 },
      { id: 'p4', type: 'customer', name: 'Greenleaf Cafe LLP', phone: '9741200400', email: 'ops@greenleafcafe.in', gstin: '29AAJFG2233P1ZQ', pan: '', category: 'Corporate', address: '5th Main, Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', opening: 0, creditDays: 15, creditLimit: 100000 },
      { id: 'p5', type: 'customer', name: 'Deccan Hardware Mart', phone: '9620055667', email: '', gstin: '36AAFFD9988Q1Z1', pan: '', category: 'Wholesale', address: 'Begum Bazaar', city: 'Hyderabad', state: 'Telangana', pincode: '500012', opening: 0, creditDays: 30, creditLimit: 0 },
      { id: 'p6', type: 'customer', name: 'Priya Nair', phone: '9535098765', email: '', gstin: '', pan: '', category: 'Walk-in', address: 'Koramangala', city: 'Bengaluru', state: 'Karnataka', pincode: '560034', opening: 0, creditDays: 0, creditLimit: 0, birthday: '1992-12-14' },
      { id: 'p7', type: 'customer', name: 'Sunrise Hospital', phone: '8041234567', email: 'purchase@sunrisehosp.in', gstin: '29AABCS5566H1Z3', pan: '', category: 'Corporate', address: 'Bannerghatta Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560076', opening: 0, creditDays: 30, creditLimit: 500000 },
      { id: 's1', type: 'supplier', name: 'Vijay Distributors', phone: '9448012345', email: 'vijay.dist@gmail.com', gstin: '29AAGFV1122D1ZK', pan: '', category: 'Distributor', address: 'Chickpet', city: 'Bengaluru', state: 'Karnataka', pincode: '560053', opening: -8000, creditDays: 30, creditLimit: 0 },
      { id: 's2', type: 'supplier', name: 'Mumbai Cable Co.', phone: '9820098200', email: 'sales@mumbaicable.co', gstin: '27AAACM7766L1ZB', pan: '', category: 'Manufacturer', address: 'Lamington Road', city: 'Mumbai', state: 'Maharashtra', pincode: '400007', opening: 0, creditDays: 45, creditLimit: 0 },
      { id: 's3', type: 'supplier', name: 'Bharat Packaging', phone: '9341122334', email: '', gstin: '29AAEFB3344C1ZT', pan: '', category: 'Distributor', address: 'Peenya Industrial Area', city: 'Bengaluru', state: 'Karnataka', pincode: '560058', opening: 0, creditDays: 15, creditLimit: 0 },
    ],
    items: [
      { id: 'i1', type: 'product', name: 'LED Bulb 9W', code: 'LB9W', hsn: '8539', category: 'Lighting', unit: 'PCS', salesPrice: 120, purchasePrice: 72, mrp: 150, wholesalePrice: 105, gstRate: 18, opening: 400, lowStock: 50, description: 'Cool daylight, B22 base' },
      { id: 'i2', type: 'product', name: 'LED Tube Light 20W', code: 'LT20W', hsn: '8539', category: 'Lighting', unit: 'PCS', salesPrice: 340, purchasePrice: 210, mrp: 420, wholesalePrice: 300, gstRate: 18, opening: 120, lowStock: 20, description: '4 ft batten' },
      { id: 'i3', type: 'product', name: 'Copper Wire 1.5 sq mm (90m)', code: 'CW15', hsn: '8544', category: 'Wires & Cables', unit: 'BOX', salesPrice: 1850, purchasePrice: 1420, mrp: 2200, wholesalePrice: 1750, gstRate: 18, opening: 35, lowStock: 10, description: 'FR PVC insulated' },
      { id: 'i4', type: 'product', name: 'Modular Switch 6A', code: 'MS6A', hsn: '8536', category: 'Switches', unit: 'PCS', salesPrice: 45, purchasePrice: 26, mrp: 60, wholesalePrice: 40, gstRate: 18, opening: 600, lowStock: 100, description: '' },
      { id: 'i5', type: 'product', name: 'Ceiling Fan 1200mm', code: 'CF1200', hsn: '8414', category: 'Fans', unit: 'PCS', salesPrice: 2450, purchasePrice: 1780, mrp: 2990, wholesalePrice: 2300, gstRate: 18, opening: 18, lowStock: 5, description: 'BEE 5-star, 3 blades' },
      { id: 'i6', type: 'product', name: 'MCB 32A Double Pole', code: 'MCB32', hsn: '8536', category: 'Switchgear', unit: 'PCS', salesPrice: 520, purchasePrice: 360, mrp: 640, wholesalePrice: 480, gstRate: 18, opening: 30, lowStock: 10, description: '' },
      { id: 'i7', type: 'product', name: 'Extension Board 4-way', code: 'EB4', hsn: '8536', category: 'Accessories', unit: 'PCS', salesPrice: 399, purchasePrice: 240, mrp: 499, wholesalePrice: 350, gstRate: 18, opening: 75, lowStock: 15, description: 'With surge protection' },
      { id: 'i8', type: 'product', name: 'PVC Conduit Pipe 25mm', code: 'PVC25', hsn: '3917', category: 'Pipes', unit: 'MTR', salesPrice: 28, purchasePrice: 17, mrp: 35, wholesalePrice: 24, gstRate: 18, opening: 900, lowStock: 200, description: '' },
      { id: 'i9', type: 'product', name: 'Solar Inverter 1kVA', code: 'SI1K', hsn: '8504', category: 'Power', unit: 'PCS', salesPrice: 14500, purchasePrice: 11200, mrp: 16990, wholesalePrice: 13800, gstRate: 12, opening: 4, lowStock: 2, description: 'Pure sine wave' },
      { id: 'i10', type: 'product', name: 'Insulation Tape', code: 'IT01', hsn: '3919', category: 'Accessories', unit: 'PCS', salesPrice: 18, purchasePrice: 9, mrp: 25, wholesalePrice: 15, gstRate: 18, opening: 80, lowStock: 50, description: '' },
      { id: 'i11', type: 'service', name: 'Electrical Installation (per point)', code: 'SV-INST', hsn: '995461', category: 'Services', unit: 'NOS', salesPrice: 250, purchasePrice: 0, mrp: 0, wholesalePrice: 0, gstRate: 18, opening: 0, lowStock: 0, description: 'Wiring + fixture fitting' },
      { id: 'i12', type: 'service', name: 'Annual Maintenance Contract', code: 'SV-AMC', hsn: '998719', category: 'Services', unit: 'MON', salesPrice: 3500, purchasePrice: 0, mrp: 0, wholesalePrice: 0, gstRate: 18, opening: 0, lowStock: 0, description: 'Monthly preventive visit' },
    ],
    vouchers: [
      V('v1', 'sales_invoice', 'NNC/1001', K(58), 'p1', [L('i1', 100, 115, 0), L('i4', 200, 42, 0)], { due: 30 }),
      V('v2', 'sales_invoice', 'NNC/1002', K(51), 'p2', [L('i3', 10, 1800, 5), L('i8', 300, 26, 0)], { due: 45 }),
      V('v3', 'sales_invoice', 'NNC/1003', K(44), 'p4', [L('i11', 24, 250, 0), L('i2', 12, 340, 0)], { due: 15 }),
      V('v4', 'sales_invoice', 'NNC/1004', K(37), 'p3', [L('i5', 2, 2450, 0)]),
      V('v5', 'sales_invoice', 'NNC/1005', K(30), 'p7', [L('i9', 2, 14500, 0), L('i12', 3, 3500, 0)], { due: 30 }),
      V('v6', 'sales_invoice', 'NNC/1006', K(22), 'p5', [L('i6', 40, 500, 0), L('i7', 25, 380, 0)], { due: 30 }),
      V('v7', 'sales_invoice', 'NNC/1007', K(15), 'p1', [L('i2', 30, 330, 0), L('i10', 100, 16, 0)], { due: 30 }),
      V('v8', 'sales_invoice', 'NNC/1008', K(9), 'p6', [L('i7', 2, 399, 0), L('i1', 6, 120, 0)]),
      V('v9', 'sales_invoice', 'NNC/1009', K(6), 'p4', [L('i12', 1, 3500, 0)], { due: 15 }),
      V('v10', 'sales_invoice', 'NNC/1010', K(4), 'p3', [L('i4', 20, 45, 0), L('i8', 40, 28, 0)]),
      V('v11', 'sales_invoice', 'NNC/1011', K(2), 'p7', [L('i5', 6, 2400, 0), L('i11', 18, 250, 0)], { due: 30 }),
      V('v12', 'sales_invoice', 'NNC/1012', K(1), 'p1', [L('i1', 50, 118, 0)], { due: 30 }),
      V('v13', 'quotation', 'QT-101', K(20), 'p7', [L('i9', 4, 14200, 0)], { due: 15, status: 'closed' }),
      V('v14', 'quotation', 'QT-102', K(8), 'p4', [L('i5', 8, 2400, 0), L('i11', 30, 240, 0)], { due: 15 }),
      V('v15', 'quotation', 'QT-103', K(3), 'p5', [L('i3', 25, 1780, 0)], { due: 10 }),
      V('v16', 'proforma', 'PI-8', K(5), 'p2', [L('i3', 15, 1800, 0)], { due: 7 }),
      V('v17', 'delivery_challan', 'DC-5', K(12), 'p5', [L('i6', 40, 500, 0)], { status: 'closed' }),
      V('v18', 'sales_return', '1', K(27), 'p5', [L('i7', 2, 380, 0)], { linked: 'v6' }),
      V('v19', 'credit_note', '1', K(18), 'p2', [L('i3', 1, 300, 0)], { linked: 'v2' }),
      V('v20', 'purchase_invoice', '201', K(60), 's1', [L('i1', 300, 72, 0), L('i4', 500, 26, 0)], { due: 30, original: 'VD/2245' }),
      V('v21', 'purchase_invoice', '202', K(46), 's2', [L('i3', 40, 1420, 0), L('i8', 600, 17, 0)], { due: 45, original: 'MCC-9910' }),
      V('v22', 'purchase_invoice', '203', K(33), 's1', [L('i5', 10, 1780, 0), L('i9', 4, 11200, 0)], { due: 30, original: 'VD/2311' }),
      V('v23', 'purchase_invoice', '204', K(14), 's3', [L('i7', 30, 240, 0), L('i10', 50, 9, 0)], { due: 15, original: 'BP-554' }),
      V('v24', 'purchase_invoice', '205', K(5), 's1', [L('i2', 40, 210, 0), L('i6', 20, 360, 0)], { due: 30, original: 'VD/2390' }),
      V('v25', 'purchase_order', 'PO-11', K(2), 's2', [L('i3', 30, 1400, 0)], { due: 10 }),
      V('v26', 'purchase_return', '1', K(40), 's2', [L('i8', 50, 17, 0)], { linked: 'v21' }),
    ],
    payments: [
      P('pm1', 'payment_in', '1', K(50), 'p1', 18000, 'UPI', 'b1', [['v1', 18000]]),
      P('pm2', 'payment_in', '2', K(37), 'p3', 5782, 'Cash', 'cash', [['v4', 5782]]),
      P('pm3', 'payment_in', '3', K(25), 'p4', 11894, 'Netbanking', 'b1', [['v3', 11894]]),
      P('pm4', 'payment_in', '4', K(20), 'p7', 40000, 'Cheque', 'b2', [['v5', 40000]]),
      P('pm5', 'payment_in', '5', K(9), 'p6', 1791, 'Cash', 'cash', [['v8', 1791]]),
      P('pm6', 'payment_in', '6', K(4), 'p3', 2384, 'UPI', 'b1', [['v10', 2384]]),
      P('pm7', 'payment_in', '7', K(10), 'p2', 15000, 'Netbanking', 'b1', [['v2', 15000]]),
      P('pm8', 'payment_out', '1', K(40), 's1', 48828, 'Netbanking', 'b1', [['v20', 40828]]),
      P('pm9', 'payment_out', '2', K(20), 's2', 50000, 'Netbanking', 'b2', [['v21', 50000]]),
      P('pm10', 'payment_out', '3', K(14), 's3', 9027, 'UPI', 'b1', [['v23', 9027]]),
    ],
    expenses: [
      { id: 'e1', number: '1', date: K(55), category: 'Rent', gst: false, mode: 'Netbanking', accountId: 'b1', items: [{ name: 'Shop rent', qty: 1, rate: 35000 }], note: '' },
      { id: 'e2', number: '2', date: K(41), category: 'Electricity Bill', gst: false, mode: 'UPI', accountId: 'b1', items: [{ name: 'BESCOM', qty: 1, rate: 4860 }], note: '' },
      { id: 'e3', number: '3', date: K(28), category: 'Salary', gst: false, mode: 'Netbanking', accountId: 'b1', items: [{ name: 'Staff salary', qty: 1, rate: 42000 }], note: '' },
      { id: 'e4', number: '4', date: K(25), category: 'Rent', gst: false, mode: 'Netbanking', accountId: 'b1', items: [{ name: 'Shop rent', qty: 1, rate: 35000 }], note: '' },
      { id: 'e5', number: '5', date: K(11), category: 'Transport & Travel', gst: false, mode: 'Cash', accountId: 'cash', items: [{ name: 'Delivery tempo', qty: 3, rate: 650 }], note: '' },
      { id: 'e6', number: '6', date: K(3), category: 'Telephone & Internet', gst: true, mode: 'UPI', accountId: 'b1', items: [{ name: 'Broadband', qty: 1, rate: 1179 }], note: '' },
    ],
    accounts: [
      { id: 'cash', kind: 'cash', name: 'Cash in hand', opening: 15000 },
      { id: 'b1', kind: 'bank', name: 'HDFC Current A/c', accountNo: '50200012345678', ifsc: 'HDFC0001234', holder: 'Nakshatra Namaha Creations', upi: '', opening: 145000 },
      { id: 'b2', kind: 'bank', name: 'SBI Savings A/c', accountNo: '38812345678', ifsc: 'SBIN0004321', holder: 'Nakshatra Namaha Creations', upi: '', opening: 40000 },
    ],
    bankTxns: [{ id: 'bt1', date: K(30), type: 'transfer', from: 'b1', to: 'cash', amount: 10000, note: 'Petty cash' }],
    staff: [
      { id: 'st1', name: 'Manjunath K', phone: '9008811223', role: 'Sales', salary: 22000, salaryType: 'Monthly', attendance: {} },
      { id: 'st2', name: 'Asha R', phone: '9886677889', role: 'Accounts', salary: 26000, salaryType: 'Monthly', attendance: {} },
      { id: 'st3', name: 'Imran Pasha', phone: '9740033221', role: 'Technician', salary: 800, salaryType: 'Daily', attendance: {} },
    ],
    users: [
      { id: 'u1', name: 'Kiran Gowda', phone: '9845012345', role: 'Admin', status: 'Active' },
      { id: 'u2', name: 'Asha R', phone: '9886677889', role: 'Accountant', status: 'Active' },
      { id: 'u3', name: 'Manjunath K', phone: '9008811223', role: 'Salesman', status: 'Invitation Sent' },
    ],
    ca: null,
    autoBills: [{ id: 'ab1', partyId: 'p4', itemId: 'i12', qty: 1, price: 3500, frequency: 'Monthly', start: K(6), nextOn: addDays(K(6), 30), active: true, sendSms: true }],
    campaigns: [{ id: 'c1', name: 'Diwali lighting sale', template: 'festival', audience: 'All customers', sent: 6, date: K(40), message: 'Diwali offer at Nakshatra Namaha Creations! Flat 15% off on all LED lighting till Sunday.' }],
    onlineStore: { enabled: false, slug: 'nakshatra-namaha-creations' },
    activity: [
      { id: 'a1', at: K(1) + 'T11:20', user: 'Kiran Gowda', action: 'Created', doc: 'Sales Invoice NNC/1012' },
      { id: 'a2', at: K(2) + 'T16:05', user: 'Asha R', action: 'Created', doc: 'Sales Invoice NNC/1011' },
      { id: 'a3', at: K(4) + 'T10:12', user: 'Manjunath K', action: 'Created', doc: 'Payment In 6' },
    ],
    deleted: [],
    sms: { quota: 500 },
  })
}

// A blank business (used by "Start fresh"): keeps settings defaults and one cash account.
export function blankState() {
  const s = sampleState()
  return {
    ...s,
    business: { ...s.business, name: 'My Business', phone: '', email: '', address: '', city: '', pincode: '', gstin: '', pan: '', extra: [], bank: { accountNo: '', ifsc: '', bankName: '', holder: '' }, upi: '' },
    settings: { ...s.settings, numbering: Object.fromEntries(Object.keys(s.settings.numbering).map((k) => [k, 1])), prefix: {} },
    parties: [], items: [], vouchers: [], payments: [], expenses: [],
    accounts: [{ id: 'cash', kind: 'cash', name: 'Cash in hand', opening: 0 }],
    bankTxns: [], staff: [], users: [], autoBills: [], campaigns: [], activity: [], deleted: [],
    onlineStore: { enabled: false, slug: 'my-business' },
  }
}
