import { AlertTriangle } from 'lucide-react'
import DataPage from '../components/DataPage'
import { Badge } from '../components/ui'
import { formatINR } from '../data/mockData'

const LOW_STOCK = 10

export default function Items() {
  return (
    <DataPage
      title="Items & Stock"
      subtitle="Manage your product catalog and inventory."
      newLabel="Add Item"
      collection="items"
      searchKeys={['name', 'hsn', 'category']}
      filter={{ key: 'category', options: ['Electronics', 'Hardware', 'Stationery'] }}
      summary={(rows) => [
        { label: 'Total Items', value: rows.length, tone: 'slate' },
        { label: 'Stock Value', value: formatINR(rows.reduce((a, it) => a + it.stock * it.purchasePrice, 0)), tone: 'violet' },
        { label: 'Low Stock', value: `${rows.filter((it) => it.stock <= LOW_STOCK).length} items`, tone: 'red' },
      ]}
      columns={[
        { key: 'name', label: 'Item', cellClass: 'font-semibold text-slate-800' },
        { key: 'hsn', label: 'HSN', cellClass: 'font-mono text-xs text-slate-500' },
        { key: 'category', label: 'Category', render: (r) => <Badge tone="slate">{r.category}</Badge> },
        {
          key: 'stock', label: 'Stock', align: 'right', render: (r) => {
            const low = r.stock <= LOW_STOCK
            return (
              <span className={`inline-flex items-center gap-1 font-semibold ${low ? 'text-rose-600' : 'text-slate-800'}`}>
                {low && <AlertTriangle size={13} />}{r.stock} {r.unit}
              </span>
            )
          },
        },
        { key: 'purchasePrice', label: 'Purchase', align: 'right', cellClass: 'text-right text-slate-500', render: (r) => formatINR(r.purchasePrice) },
        { key: 'salePrice', label: 'Sale', align: 'right', cellClass: 'text-right font-semibold text-slate-800', render: (r) => formatINR(r.salePrice) },
        { key: 'gst', label: 'GST', render: (r) => <Badge tone="brand">{r.gst}%</Badge> },
      ]}
      fields={[
        { type: 'section', label: 'Item Details' },
        { name: 'name', label: 'Item Name', type: 'text', full: true },
        { name: 'sku', label: 'Item Code / SKU', type: 'text' },
        { name: 'barcode', label: 'Barcode', type: 'text' },
        { name: 'category', label: 'Category', type: 'select', options: ['Electronics', 'Hardware', 'Stationery', 'Services', 'Other'] },
        { name: 'brand', label: 'Brand', type: 'text' },
        { name: 'hsn', label: 'HSN / SAC', type: 'text' },
        { name: 'unit', label: 'Unit', type: 'select', options: ['PCS', 'SET', 'REAM', 'PACK', 'KG', 'BOX', 'LTR', 'MTR'] },
        { name: 'description', label: 'Description', type: 'textarea', full: true },

        { type: 'section', label: 'Pricing & Tax' },
        { name: 'purchasePrice', label: 'Purchase Price (₹)', type: 'number' },
        { name: 'salePrice', label: 'Sale Price (₹)', type: 'number' },
        { name: 'mrp', label: 'MRP (₹)', type: 'number' },
        { name: 'gst', label: 'GST %', type: 'number' },
        { name: 'taxType', label: 'Tax Type', type: 'select', options: ['Exclusive', 'Inclusive'] },
        { name: 'discount', label: 'Default Discount (%)', type: 'number' },

        { type: 'section', label: 'Inventory' },
        { name: 'stock', label: 'Current Stock', type: 'number' },
        { name: 'minStock', label: 'Low-stock Alert At', type: 'number' },
        { name: 'location', label: 'Storage Location', type: 'text' },
      ]}
      defaults={{ category: 'Electronics', unit: 'PCS', taxType: 'Exclusive', stock: 0, minStock: 10, purchasePrice: 0, salePrice: 0, mrp: 0, gst: 18, discount: 0 }}
    />
  )
}
