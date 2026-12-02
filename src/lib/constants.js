// Document types, navigation, tax tables and other static configuration.

export const DOCS = {
  sales_invoice: { label: 'Sales Invoice', plural: 'Sales Invoices', group: 'sales', partyType: 'customer', ledger: 1, stock: -1, payable: true, due: true, statusMode: 'payment', convertTo: ['sales_return', 'credit_note', 'delivery_challan'], stats: ['total', 'paid', 'unpaid', 'cancelled'], numberLabel: 'Invoice Number' },
  quotation: { label: 'Quotation', plural: 'Quotation / Estimate', group: 'sales', partyType: 'customer', ledger: 0, stock: 0, due: true, dueLabel: 'Valid Till', statusMode: 'open', convertTo: ['sales_invoice', 'proforma'], numberLabel: 'Quotation Number' },
  sales_return: { label: 'Sales Return', plural: 'Sales Return', group: 'sales', partyType: 'customer', ledger: -1, stock: 1, linkTo: 'sales_invoice', statusMode: 'none', numberLabel: 'Sales Return Number' },
  credit_note: { label: 'Credit Note', plural: 'Credit Note', group: 'sales', partyType: 'customer', ledger: -1, stock: 0, linkTo: 'sales_invoice', statusMode: 'none', numberLabel: 'Credit Note Number' },
  delivery_challan: { label: 'Delivery Challan', plural: 'Delivery Challan', group: 'sales', partyType: 'customer', ledger: 0, stock: 0, statusMode: 'open', convertTo: ['sales_invoice'], numberLabel: 'Delivery Challan Number' },
  proforma: { label: 'Proforma Invoice', plural: 'Proforma Invoice', group: 'sales', partyType: 'customer', ledger: 0, stock: 0, due: true, statusMode: 'open', convertTo: ['sales_invoice'], numberLabel: 'Proforma Invoice Number' },
  purchase_invoice: { label: 'Purchase Invoice', plural: 'Purchase Invoices', group: 'purchases', partyType: 'supplier', ledger: -1, stock: 1, payable: true, due: true, statusMode: 'payment', convertTo: ['purchase_return', 'debit_note'], stats: ['total', 'paid', 'unpaid'], numberLabel: 'Purchase Invoice Number', originalNo: true },
  purchase_return: { label: 'Purchase Return', plural: 'Purchase Return', group: 'purchases', partyType: 'supplier', ledger: 1, stock: -1, linkTo: 'purchase_invoice', statusMode: 'none', numberLabel: 'Purchase Return Number' },
  debit_note: { label: 'Debit Note', plural: 'Debit Note', group: 'purchases', partyType: 'supplier', ledger: 1, stock: 0, linkTo: 'purchase_invoice', statusMode: 'none', numberLabel: 'Debit Note Number' },
  purchase_order: { label: 'Purchase Order', plural: 'Purchase Orders', group: 'purchases', partyType: 'supplier', ledger: 0, stock: 0, due: true, dueLabel: 'Valid Till', statusMode: 'open', convertTo: ['purchase_invoice'], numberLabel: 'Purchase Order Number' },
}

export const PAYMENTS = {
  payment_in: { label: 'Payment In', group: 'sales', partyType: 'customer', ledger: -1, settles: 'sales_invoice', verb: 'Received' },
  payment_out: { label: 'Payment Out', group: 'purchases', partyType: 'supplier', ledger: 1, settles: 'purchase_invoice', verb: 'Paid' },
}

export const DOC_LABEL = {
  ...Object.fromEntries(Object.entries(DOCS).map(([k, d]) => [k, d.label])),
  ...Object.fromEntries(Object.entries(PAYMENTS).map(([k, d]) => [k, d.label])),
  expense: 'Expense',
}

export const SALES_TYPES = ['sales_invoice', 'quotation', 'payment_in', 'sales_return', 'credit_note', 'delivery_challan', 'proforma']
export const PURCHASE_TYPES = ['purchase_invoice', 'payment_out', 'purchase_return', 'debit_note', 'purchase_order']

// page slug <-> document type
export const typeFromPage = (p) => p.replace(/-/g, '_')
export const pageFromType = (t) => t.replace(/_/g, '-')

export const NAV = [
  { section: 'General' },
  { label: 'Dashboard', icon: 'dashboard', page: 'dashboard' },
  { label: 'Parties', icon: 'users', children: [{ label: 'All Parties', page: 'parties' }, { label: 'SharedLedger', page: 'shared-ledger', tag: 'New' }] },
  { label: 'Items', icon: 'box', children: [{ label: 'Inventory', page: 'items' }, { label: 'Godown (Warehouse)', page: 'godown' }] },
  { label: 'Sales', icon: 'tag', children: [
    { label: 'Sales Invoices', page: 'sales-invoice' }, { label: 'Quotation / Estimate', page: 'quotation' },
    { label: 'Payment In', page: 'payment-in' }, { label: 'Sales Return', page: 'sales-return' },
    { label: 'Credit Note', page: 'credit-note' }, { label: 'Delivery Challan', page: 'delivery-challan' },
    { label: 'Proforma Invoice', page: 'proforma' },
  ] },
  { label: 'Purchases', icon: 'bag', children: [
    { label: 'Purchase Invoices', page: 'purchase-invoice' }, { label: 'Payment Out', page: 'payment-out' },
    { label: 'Purchase Return', page: 'purchase-return' }, { label: 'Debit Note', page: 'debit-note' },
    { label: 'Purchase Orders', page: 'purchase-order' },
  ] },
  { label: 'Reports', icon: 'chart', page: 'reports' },
  { section: 'Accounting Solutions' },
  { label: 'Cash & Bank', icon: 'bank', page: 'cash-bank' },
  { label: 'E-Invoicing', icon: 'receipt', page: 'e-invoicing' },
  { label: 'Automated Bills', icon: 'repeat', page: 'automated-bills' },
  { label: 'Expenses', icon: 'wallet', page: 'expenses' },
  { label: 'POS Billing', icon: 'monitor', page: 'pos' },
  { section: 'Business Tools' },
  { label: 'Staff Management', icon: 'calendar', children: [{ label: 'Attendance & Payroll', page: 'staff' }, { label: 'Activity', page: 'staff-activity', tag: 'New' }] },
  { label: 'Online Orders', icon: 'cart', page: 'online-orders' },
  { label: 'SMS Marketing', icon: 'message', page: 'sms-marketing' },
]

export const SETTINGS_NAV = [
  { label: 'Account', page: 'settings-account', icon: 'users' },
  { label: 'Manage Business', page: 'settings-business', icon: 'bank' },
  { label: 'Invoice Settings', page: 'settings-invoice', icon: 'file' },
  { label: 'Print Settings', page: 'settings-print', icon: 'printer' },
  { label: 'Manage Users', page: 'settings-users', icon: 'users' },
  { label: 'Reminders', page: 'settings-reminders', icon: 'zap' },
  { label: 'CA Reports Sharing', page: 'settings-ca', icon: 'share' },
  { label: 'Pricing', page: 'settings-pricing', icon: 'tag' },
  { label: 'Refer & Earn', page: 'settings-refer', icon: 'gift' },
  { label: 'Help And Support', page: 'settings-help', icon: 'help' },
]

export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40]
export const UNITS = ['PCS', 'NOS', 'BOX', 'KGS', 'GMS', 'LTR', 'MTR', 'SQF', 'HRS', 'DAY', 'MON', 'QTY', 'SET', 'PKT']
export const PAY_MODES = ['Cash', 'UPI', 'Card', 'Netbanking', 'Cheque']

export const STATE_CODES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
  '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim',
  12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram', 16: 'Tripura', 17: 'Meghalaya',
  18: 'Assam', 19: 'West Bengal', 20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh',
  24: 'Gujarat', 26: 'Dadra and Nagar Haveli and Daman and Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa',
  31: 'Lakshadweep', 32: 'Kerala', 33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman and Nicobar Islands',
  36: 'Telangana', 37: 'Andhra Pradesh', 38: 'Ladakh',
}
export const STATES = Object.values(STATE_CODES).sort()
export const stateFromGstin = (g) => (g && g.length >= 2 ? STATE_CODES[g.slice(0, 2)] || STATE_CODES[Number(g.slice(0, 2))] : null)
export const stateCode = (s) => {
  const e = Object.entries(STATE_CODES).find(([, v]) => v === s)
  return e ? String(e[0]).padStart(2, '0') : ''
}
export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

export const EXPENSE_CATEGORIES = ['Rent', 'Salary', 'Electricity Bill', 'Telephone & Internet', 'Transport & Travel', 'Printing & Stationery', 'Repair & Maintenance', 'Marketing', 'Bank Fees & Charges', 'Raw Material', 'Food & Refreshments', 'Miscellaneous']

export const INVOICE_THEMES = [
  { key: 'gst-classic', label: 'Advanced GST (Tally)', note: 'Bordered, HSN tax summary' },
  { key: 'modern', label: 'Modern', note: 'Colour header band' },
  { key: 'minimal', label: 'Simple', note: 'Light lines, lots of air' },
  { key: 'luxury', label: 'Luxury', note: 'Serif headings, framed' },
]
export const THEME_COLORS = ['#0e7c86', '#1f3a8a', '#7c2d12', '#166534', '#9d174d', '#1c1917']
export const THEME_STORE = ['Diwali', 'Pongal', 'Onam', 'Ugadi', 'Eid', 'Christmas', 'Navratri', 'Independence Day', 'Ganesh Chaturthi', 'Karnataka Rajyotsava', 'Bakery', 'Garment', 'Jewellery', 'Industrial']

export const DOC_TITLES = {
  sales_invoice: 'TAX INVOICE', quotation: 'QUOTATION', proforma: 'PROFORMA INVOICE', delivery_challan: 'DELIVERY CHALLAN',
  sales_return: 'CREDIT NOTE (SALES RETURN)', credit_note: 'CREDIT NOTE', purchase_invoice: 'PURCHASE INVOICE',
  purchase_return: 'DEBIT NOTE (PURCHASE RETURN)', debit_note: 'DEBIT NOTE', purchase_order: 'PURCHASE ORDER',
}
