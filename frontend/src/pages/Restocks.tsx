import { useEffect, useState } from 'react';
import { Plus, RefreshCw, PackagePlus } from 'lucide-react';
import { restocksApi } from '../lib/api/restocks';
import { productsApi } from '../lib/api/products';
import { type Restock, type Product } from '../types';
import { formatCurrency, formatDateTime, extractItems } from '../lib/utils';
import { config } from '../lib/config';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

export default function Restocks() {
  const toast = useToast();
  const [restocks, setRestocks] = useState<Restock[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ productId: '', quantity: '', unitCost: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.productId) next.productId = 'Select a product';
    if (!form.quantity || Number(form.quantity) < 1) next.quantity = 'Quantity must be at least 1';
    if (form.unitCost && Number(form.unitCost) < 0) next.unitCost = 'Unit cost cannot be negative';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  useEffect(() => {
    Promise.all([restocksApi.getAll(), productsApi.getAll({ limit: config.productLimit })])
      .then(([rRes, pRes]) => {
        setRestocks(extractItems<Restock>(rRes));
        setProducts(extractItems<Product>(pRes));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await restocksApi.create({
        productId: Number(form.productId),
        quantity: Number(form.quantity),
        unitCost: form.unitCost ? Number(form.unitCost) : undefined,
      });
      toast.success('Restock recorded');
      setModalOpen(false);
      setForm({ productId: '', quantity: '', unitCost: '' });
      restocksApi.getAll().then((r) => {
        setRestocks(extractItems<Restock>(r));
      });
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Restock failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <TopBar
        title="Restocks"
        subtitle="Track inventory replenishment and incoming stock costs."
        rightElement={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus size={14} /> Add Restock
          </Button>
        }
      />

      <div className="px-4 py-4 flex flex-col gap-3">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size={28} className="text-blue-600 dark:text-blue-400" /></div>
        ) : restocks.length === 0 ? (
          <EmptyState
            icon={<PackagePlus size={28} />}
            title="No restock records yet"
            description="Track inventory replenishment by recording your first restock entry."
            action={
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={14} /> Add Restock
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {restocks.map((r) => (
              <div
                key={r.id}
                className="card-panel p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-md bg-[var(--status-success-bg)] text-[var(--status-success-text)] border border-[var(--status-success-border)] shrink-0">
                    <RefreshCw size={14} />
                  </span>
                  <div>
                    <p className="font-semibold text-xs text-heading">
                      {r.product?.name ?? `Product #${r.productId}`}
                    </p>
                    <p className="text-[11px] font-mono text-muted mt-0.5">{formatDateTime(r.createdAt)}</p>
                    <p className="text-xs font-mono text-muted mt-1">
                      +{r.quantity} units · {formatCurrency(r.unitCost)} each
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold font-mono text-[var(--status-success-text)]">
                    +{r.quantity}
                  </p>
                  <p className="text-[11px] font-mono text-muted mt-1">
                    {formatCurrency(parseFloat(r.unitCost) * r.quantity)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Restock">
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-mono font-semibold text-muted uppercase tracking-widest">Product</label>
            <select
              value={form.productId}
              onChange={(e) => set('productId', e.target.value)}
              required
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-app)] rounded-md px-3.5 py-2 text-sm text-heading min-h-[40px] focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
            >
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (stock: {p.quantity})</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-mono font-semibold text-muted uppercase tracking-widest">Product</label>
            <select
              value={form.productId}
              onChange={(e) => set('productId', e.target.value)}
              required
              className={`w-full bg-[var(--bg-surface)] border rounded-md px-3.5 py-2 text-sm text-heading min-h-[40px] focus:outline-none focus:ring-1 transition-colors ${errors.productId ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-[var(--border-app)] focus:border-blue-600 focus:ring-blue-600'}`}
            >
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (stock: {p.quantity})</option>
              ))}
            </select>
            {errors.productId && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{errors.productId}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Quantity" id="restock-qty" type="number" min="1" value={form.quantity}
              onChange={(e) => set('quantity', e.target.value)} error={errors.quantity} required />
            <Input label={`Unit Cost (${config.currency})`} id="restock-cost" type="number" step="0.01" min="0"
              value={form.unitCost} onChange={(e) => set('unitCost', e.target.value)} placeholder="0.00" error={errors.unitCost} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" fullWidth onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" fullWidth loading={saving}>Record Restock</Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
