// Centralised mock data + formatting helpers for NNC Sales.
// Replace these with real API/data-layer calls when wiring the backend.

export const formatINR = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0)

export const formatINRDec = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0)

export const company = {
  name: 'NNC Enterprises',
  gstin: '29ABCDE1234F1Z5',
  phone: '+91 98765 43210',
  email: 'accounts@nncsales.in',
  address: '42, MG Road, Bengaluru, Karnataka 560001',
  state: 'Karnataka',
}

export const dashboardStats = {
  totalSales: 1248500,
  salesChange: 12.4,
  totalPurchase: 732400,
  purchaseChange: -3.2,
  receivable: 318200,
  receivableChange: 5.1,
  payable: 142900,
  payableChange: -8.6,
  stockValue: 894300,
  lowStockItems: 7,
  cashInHand: 205600,
}

export const salesTrend = [
  { month: 'Jun', sales: 82000, purchase: 54000 },
  { month: 'Jul', sales: 96000, purchase: 61000 },
  { month: 'Aug', sales: 112000, purchase: 72000 },
  { month: 'Sep', sales: 98000, purchase: 66000 },
  { month: 'Oct', sales: 134000, purchase: 81000 },
  { month: 'Nov', sales: 158000, purchase: 92000 },
  { month: 'Dec', sales: 176000, purchase: 104000 },
]

export const salesByCategory = [
  { name: 'Electronics', value: 42 },
  { name: 'Hardware', value: 23 },
  { name: 'Stationery', value: 18 },
  { name: 'Services', value: 17 },
]

export const parties = [
  { id: 'P-001', name: 'Sharma Traders', type: 'Customer', phone: '98450 11223', gstin: '29AAACS1234J1Z2', balance: 48200, balanceType: 'receivable' },
  { id: 'P-002', name: 'Metro Distributors', type: 'Supplier', phone: '99010 22556', gstin: '27AABCM7890K1Z8', balance: 31500, balanceType: 'payable' },
  { id: 'P-003', name: 'Krishna Electronics', type: 'Customer', phone: '90080 33441', gstin: '29AAJCK5678L1Z0', balance: 12750, balanceType: 'receivable' },
  { id: 'P-004', name: 'Global Supplies Co', type: 'Supplier', phone: '98112 55667', gstin: '07AAGCG4321M1Z4', balance: 0, balanceType: 'settled' },
  { id: 'P-005', name: 'Patel Hardware', type: 'Customer', phone: '94220 77889', gstin: '24AADCP9087N1Z6', balance: 92000, balanceType: 'receivable' },
  { id: 'P-006', name: 'Sunrise Stationers', type: 'Customer', phone: '97390 44220', gstin: '29AAECS1122P1Z3', balance: 5600, balanceType: 'receivable' },
  { id: 'P-007', name: 'Apex Wholesale', type: 'Supplier', phone: '90190 88776', gstin: '33AAFCA3344Q1Z9', balance: 47800, balanceType: 'payable' },
]

export const items = [
  { id: 'IT-001', name: 'Wireless Mouse', hsn: '8471', category: 'Electronics', stock: 148, unit: 'PCS', purchasePrice: 240, salePrice: 399, gst: 18 },
  { id: 'IT-002', name: 'USB-C Cable 1m', hsn: '8544', category: 'Electronics', stock: 6, unit: 'PCS', purchasePrice: 60, salePrice: 149, gst: 18 },
  { id: 'IT-003', name: 'A4 Copier Paper (500)', hsn: '4802', category: 'Stationery', stock: 320, unit: 'REAM', purchasePrice: 210, salePrice: 299, gst: 12 },
  { id: 'IT-004', name: 'LED Monitor 24"', hsn: '8528', category: 'Electronics', stock: 22, unit: 'PCS', purchasePrice: 7200, salePrice: 9499, gst: 18 },
  { id: 'IT-005', name: 'Screwdriver Set', hsn: '8205', category: 'Hardware', stock: 4, unit: 'SET', purchasePrice: 320, salePrice: 549, gst: 18 },
  { id: 'IT-006', name: 'Gel Pen (Pack of 10)', hsn: '9608', category: 'Stationery', stock: 540, unit: 'PACK', purchasePrice: 45, salePrice: 90, gst: 12 },
  { id: 'IT-007', name: 'Mechanical Keyboard', hsn: '8471', category: 'Electronics', stock: 9, unit: 'PCS', purchasePrice: 2100, salePrice: 2999, gst: 18 },
  { id: 'IT-008', name: 'Cordless Drill', hsn: '8467', category: 'Hardware', stock: 17, unit: 'PCS', purchasePrice: 3400, salePrice: 4799, gst: 18 },
]

export const invoices = [
  { id: 'INV-1042', party: 'Sharma Traders', date: '2026-11-28', dueDate: '2026-12-13', amount: 48200, paid: 0, status: 'Unpaid' },
  { id: 'INV-1041', party: 'Krishna Electronics', date: '2026-11-26', dueDate: '2026-12-11', amount: 23750, paid: 11000, status: 'Partial' },
  { id: 'INV-1040', party: 'Patel Hardware', date: '2026-11-24', dueDate: '2026-12-09', amount: 92000, paid: 0, status: 'Overdue' },
  { id: 'INV-1039', party: 'Sunrise Stationers', date: '2026-11-22', dueDate: '2026-12-07', amount: 5600, paid: 5600, status: 'Paid' },
  { id: 'INV-1038', party: 'Sharma Traders', date: '2026-11-20', dueDate: '2026-12-05', amount: 34100, paid: 34100, status: 'Paid' },
  { id: 'INV-1037', party: 'Krishna Electronics', date: '2026-11-18', dueDate: '2026-12-03', amount: 18900, paid: 18900, status: 'Paid' },
  { id: 'INV-1036', party: 'Patel Hardware', date: '2026-11-15', dueDate: '2026-11-30', amount: 61200, paid: 30000, status: 'Partial' },
]

export const quotations = [
  { id: 'QTN-218', party: 'Sharma Traders', date: '2026-11-27', validTill: '2026-12-10', amount: 56000, status: 'Open' },
  { id: 'QTN-217', party: 'Apex Wholesale', date: '2026-11-25', validTill: '2026-12-08', amount: 124000, status: 'Accepted' },
  { id: 'QTN-216', party: 'Krishna Electronics', date: '2026-11-21', validTill: '2026-12-04', amount: 18500, status: 'Expired' },
  { id: 'QTN-215', party: 'Patel Hardware', date: '2026-11-19', validTill: '2026-12-02', amount: 73200, status: 'Open' },
]

export const purchases = [
  { id: 'PUR-508', party: 'Metro Distributors', date: '2026-11-27', amount: 31500, paid: 31500, status: 'Paid' },
  { id: 'PUR-507', party: 'Apex Wholesale', date: '2026-11-24', amount: 47800, paid: 0, status: 'Unpaid' },
  { id: 'PUR-506', party: 'Global Supplies Co', date: '2026-11-20', amount: 28400, paid: 28400, status: 'Paid' },
  { id: 'PUR-505', party: 'Metro Distributors', date: '2026-11-16', amount: 15200, paid: 8000, status: 'Partial' },
]

export const paymentsIn = [
  { id: 'RCPT-331', party: 'Sunrise Stationers', date: '2026-11-22', mode: 'UPI', amount: 5600, against: 'INV-1039' },
  { id: 'RCPT-330', party: 'Sharma Traders', date: '2026-11-20', mode: 'Bank Transfer', amount: 34100, against: 'INV-1038' },
  { id: 'RCPT-329', party: 'Krishna Electronics', date: '2026-11-19', mode: 'Cash', amount: 11000, against: 'INV-1041' },
  { id: 'RCPT-328', party: 'Krishna Electronics', date: '2026-11-18', mode: 'UPI', amount: 18900, against: 'INV-1037' },
]

export const paymentsOut = [
  { id: 'PAY-204', party: 'Metro Distributors', date: '2026-11-27', mode: 'Bank Transfer', amount: 31500, against: 'PUR-508' },
  { id: 'PAY-203', party: 'Global Supplies Co', date: '2026-11-20', mode: 'Cheque', amount: 28400, against: 'PUR-506' },
  { id: 'PAY-202', party: 'Metro Distributors', date: '2026-11-16', mode: 'UPI', amount: 8000, against: 'PUR-505' },
]

export const expenses = [
  { id: 'EXP-091', category: 'Rent', date: '2026-11-01', mode: 'Bank Transfer', amount: 45000, note: 'Shop rent — November' },
  { id: 'EXP-092', category: 'Electricity', date: '2026-11-08', mode: 'UPI', amount: 7800, note: 'BESCOM bill' },
  { id: 'EXP-093', category: 'Salaries', date: '2026-11-05', mode: 'Bank Transfer', amount: 128000, note: 'Staff salary' },
  { id: 'EXP-094', category: 'Transport', date: '2026-11-12', mode: 'Cash', amount: 3400, note: 'Delivery charges' },
  { id: 'EXP-095', category: 'Marketing', date: '2026-11-14', mode: 'UPI', amount: 12000, note: 'Local ads' },
]

export const ewayBills = [
  { id: 'EWB-770012345678', invoice: 'INV-1042', party: 'Sharma Traders', date: '2026-11-28', value: 48200, distance: 42, status: 'Active' },
  { id: 'EWB-770012345612', invoice: 'INV-1040', party: 'Patel Hardware', date: '2026-11-24', value: 92000, distance: 310, status: 'Active' },
  { id: 'EWB-770012345599', invoice: 'INV-1036', party: 'Patel Hardware', date: '2026-11-15', value: 61200, distance: 310, status: 'Expired' },
]

export const recentActivity = [
  { type: 'invoice', text: 'Invoice INV-1042 created for Sharma Traders', amount: 48200, time: '2 hours ago' },
  { type: 'payment', text: 'Payment received from Sunrise Stationers', amount: 5600, time: '5 hours ago' },
  { type: 'purchase', text: 'Purchase PUR-508 recorded from Metro Distributors', amount: 31500, time: 'Yesterday' },
  { type: 'quotation', text: 'Quotation QTN-218 sent to Sharma Traders', amount: 56000, time: 'Yesterday' },
  { type: 'expense', text: 'Expense added — Marketing', amount: 12000, time: '2 days ago' },
]

export const creditNotes = [
  { id: 'CN-012', party: 'Krishna Electronics', date: '2026-11-25', against: 'INV-1037', amount: 2400, reason: 'Damaged item', status: 'Issued' },
  { id: 'CN-011', party: 'Sharma Traders', date: '2026-11-18', against: 'INV-1038', amount: 1200, reason: 'Price adjustment', status: 'Issued' },
]

export const debitNotes = [
  { id: 'DN-008', party: 'Metro Distributors', date: '2026-11-22', against: 'PUR-505', amount: 1800, reason: 'Short supply', status: 'Issued' },
  { id: 'DN-007', party: 'Apex Wholesale', date: '2026-11-14', against: 'PUR-507', amount: 950, reason: 'Defective goods', status: 'Issued' },
]

export const deliveryChallans = [
  { id: 'DC-045', party: 'Patel Hardware', date: '2026-11-27', amount: 73200, vehicle: 'KA01AB1234', status: 'Open' },
  { id: 'DC-044', party: 'Sharma Traders', date: '2026-11-24', amount: 48200, vehicle: 'KA05CD5678', status: 'Converted' },
]

export const proformas = [
  { id: 'PI-031', party: 'Apex Wholesale', date: '2026-11-26', validTill: '2026-12-10', amount: 124000, status: 'Open' },
  { id: 'PI-030', party: 'Krishna Electronics', date: '2026-11-20', validTill: '2026-12-04', amount: 18500, status: 'Converted' },
]

export const purchaseOrders = [
  { id: 'PO-114', party: 'Metro Distributors', date: '2026-11-28', expected: '2026-12-05', amount: 56000, status: 'Open' },
  { id: 'PO-113', party: 'Global Supplies Co', date: '2026-11-21', expected: '2026-11-30', amount: 28400, status: 'Received' },
  { id: 'PO-112', party: 'Apex Wholesale', date: '2026-11-15', expected: '2026-11-25', amount: 47800, status: 'Received' },
]

export const bankAccounts = [
  { id: 'BA-001', name: 'HDFC Current A/C', type: 'Bank', number: 'XXXX 4521', balance: 482600, status: 'Active' },
  { id: 'BA-002', name: 'ICICI Savings', type: 'Bank', number: 'XXXX 8890', balance: 156400, status: 'Active' },
  { id: 'BA-003', name: 'Cash in Hand', type: 'Cash', number: '—', balance: 205600, status: 'Active' },
  { id: 'BA-004', name: 'Paytm Wallet', type: 'Wallet', number: 'UPI', balance: 34200, status: 'Active' },
]

export const defaultSettings = {
  accent: 'teal',
  theme: 'light',
  company: { ...company },
  invoice: {
    prefix: 'INV-',
    next: 1043,
    dueDays: 15,
    defaultGst: 18,
    terms: 'Goods once sold will not be taken back. Payment due within 15 days.',
    eInvoicing: true,
    showBank: true,
  },
  notifications: {
    paymentReminders: true,
    lowStock: true,
    dailySummary: false,
    newOrders: true,
  },
}

export const statusTone = {
  Paid: 'green',
  Unpaid: 'red',
  Partial: 'amber',
  Overdue: 'red',
  Open: 'blue',
  Accepted: 'green',
  Expired: 'slate',
  Active: 'green',
  Issued: 'violet',
  Converted: 'green',
  Received: 'green',
  Pending: 'amber',
  Draft: 'slate',
}
