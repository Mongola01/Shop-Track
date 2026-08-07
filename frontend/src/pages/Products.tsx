import { useEffect, useState, useCallback, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2, PackageX, X } from 'lucide-react';
import { productsApi } from '../lib/api/products';
import { type Product } from '../types';
import { formatCurrency, getStockStatus, extractItems } from '../lib/utils';
import { config } from '../lib/config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

const STANDARD_CATEGORIES = ['Electronics', 'Groceries', 'Apparel', 'Office'];

function ProductForm({ initial, onSave, onClose, loading }: {
  initial?: Partial<Product>;
  onSave: (data: any) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const initialCategory = initial?.category ?? '';
  const isInitialCustom = initialCategory && !STANDARD_CATEGORIES.includes(initialCategory);

  const [form, setForm] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: initial?.price ?? '',
    unitCost: initial?.unitCost ?? '',
    quantity: initial?.quantity ?? 0,
    categorySelect: isInitialCustom ? 'Other' : (initialCategory || ''),
    customCategory: isInitialCustom ? initialCategory : '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Product name is required';
    if (form.price === '' || form.price === null || form.price === undefined) next.price = 'Price is required';
    else if (parseFloat(String(form.price)) < 0) next.price = 'Price cannot be negative';
    if (form.quantity === null || form.quantity === undefined || Number.isNaN(Number(form.quantity))) next.quantity = 'Quantity is required';
    else if (Number(form.quantity) < 0) next.quantity = 'Quantity cannot be negative';
    if (form.categorySelect === 'Other' && !form.customCategory.trim()) next.customCategory = 'Custom category is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const finalCategory = form.categorySelect === 'Other'
      ? (form.customCategory.trim() || 'Other')
      : form.categorySelect;

    onSave({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: parseFloat(String(form.price)),
      unitCost: form.unitCost ? parseFloat(String(form.unitCost)) : undefined,
      quantity: parseInt(String(form.quantity), 10) || 0,
      category: finalCategory || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Input
        label="Product Name"
        id="prod-name"
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
        error={errors.name}
        required
        placeholder="e.g. Wireless Mouse"
      />
      <div className="grid grid-cols-2 gap-3">
          <Input
            label={`Price (${config.currency})`}
            id="prod-price"
          type="number"
          step="0.01"
          min="0"
          value={form.price}
          onChange={(e) => set('price', e.target.value)}
          error={errors.price}
          required
        />
          <Input
            label={`Unit Cost (${config.currency})`}
            id="prod-cost"
          type="number"
          step="0.01"
          min="0"
          value={form.unitCost}
          onChange={(e) => set('unitCost', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Quantity"
          id="prod-qty"
          type="number"
          min="0"
          value={form.quantity}
          onChange={(e) => set('quantity', Number(e.target.value))}
          error={errors.quantity}
          required
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-mono font-semibold text-muted uppercase tracking-widest">
            Category
          </label>
          <select
            value={form.categorySelect}
            onChange={(e) => set('categorySelect', e.target.value)}
            className="w-full bg-[var(--bg-surface)] border border-[var(--border-app)] rounded-md px-3.5 py-2 text-sm text-heading min-h-[40px] focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
          >
            <option value="">Select...</option>
            {STANDARD_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Dynamic Input Field when "Other" is chosen */}
      {form.categorySelect === 'Other' && (
        <Input
          label="Specify Custom Category / Name"
          id="prod-custom-cat"
          value={form.customCategory}
          onChange={(e) => set('customCategory', e.target.value)}
          placeholder="e.g. Hardware, Books, Home Decor..."
          required
        />
      )}

      <Input
        label="Description"
        id="prod-desc"
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        placeholder="Optional details"
      />
      <div className="flex gap-3 pt-1">
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cancel</Button>
        <Button type="submit" fullWidth loading={loading}>
          {initial?.id ? 'Update' : 'Create'} Product
        </Button>
      </div>
    </form>
  );
}

export default function Products() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  // Custom Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    productsApi.getAll({ limit: config.productLimit })
      .then((res) => {
        const items = extractItems<Product>(res);
        setProducts(items);
      })
      .catch(() => {
        toast.error('Failed to load products');
      })
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory = categoryFilter === 'All' || p.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, categoryFilter, search]);

  const categoriesList = useMemo(() => {
    const set = new Set<string>(['All', ...STANDARD_CATEGORIES, 'Other']);
    products.forEach((p) => {
      if (p.category && !STANDARD_CATEGORIES.includes(p.category)) {
        set.add(p.category);
      }
    });
    return Array.from(set);
  }, [products]);

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (p: Product) => { setEditing(p); setModalOpen(true); };

  const handleSave = async (data: any) => {
    setSaving(true);
    try {
      if (editing) {
        await productsApi.update(editing.id, data);
        toast.success('Product updated');
      } else {
        await productsApi.create(data);
        toast.success('Product created successfully');
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Operation failed';
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productsApi.delete(deleteTarget.id);
      toast.success(`Product "${deleteTarget.name}" deleted successfully`);
      setDeleteTarget(null);
      fetchProducts();
    } catch {
      toast.error('Could not delete product');
    } finally {
      setDeleting(false);
    }
  };

  const stockVariant = (qty: number) => {
    const s = getStockStatus(qty);
    if (s === 'out-of-stock') return 'danger';
    if (s === 'low-stock') return 'warning';
    return 'success';
  };

  return (
    <AppLayout>
      <TopBar
        title="Products"
        subtitle="Manage your inventory, set prices, and monitor stock levels."
        rightElement={isAdmin ? (
          <Button size="sm" onClick={openCreate}>
            <Plus size={14} /> Add Product
          </Button>
        ) : undefined}
      />

      <div className="px-4 py-4 flex flex-col gap-4">
        {/* Search Input */}
        <Input
          id="product-search"
          placeholder="Search product name, category, or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={15} />}
          rightElement={search ? (
            <button onClick={() => setSearch('')} className="p-1 hover:text-heading">
              <X size={14} />
            </button>
          ) : undefined}
        />

        {/* Category Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categoriesList.map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-mono tracking-wide transition-colors ${
                categoryFilter === c
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'bg-black/5 dark:bg-white/5 text-muted hover:bg-black/10 dark:hover:bg-white/10 hover:text-heading border border-[var(--border-app)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Product Cards Grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size={28} className="text-blue-600 dark:text-blue-400" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={<PackageX size={28} />}
            title="No products found"
            description={
              search
                ? 'Try adjusting your search terms or clearing the filters.'
                : 'Your inventory is empty. Add your first product to get started.'
            }
            action={
              !search && isAdmin ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={14} /> Add Product
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="card-panel-hover p-4 flex items-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-md shrink-0 flex items-center justify-center text-heading font-mono font-bold text-sm bg-black/5 dark:bg-white/5 border border-[var(--border-app)]">
                  {p.name[0]?.toUpperCase() ?? 'P'}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs text-heading truncate tracking-wide">{p.name}</p>
                  <p className="text-[11px] font-mono text-muted mt-0.5">
                    {p.category ?? 'Uncategorized'} · <span className="text-heading font-bold">{formatCurrency(p.price)}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant={stockVariant(p.quantity)} className={p.quantity > 0 && p.quantity <= 5 ? 'badge-pulse' : ''}>
                      {p.quantity === 0 ? 'Out of stock' : p.quantity <= 5 ? 'Low stock' : `${p.quantity} in stock`}
                    </Badge>
                    {!p.isActive && <Badge variant="default">Inactive</Badge>}
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(p)}
                      title="Edit Product"
                      className="p-1.5 rounded-md border border-[var(--border-app)] hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      title="Delete Product"
                      className="p-1.5 rounded-md border border-[var(--border-app)] hover:bg-red-500/10 text-muted hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit/Create Form Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'New Product'}>
        <ProductForm initial={editing ?? undefined} onSave={handleSave} onClose={() => setModalOpen(false)} loading={saving} />
      </Modal>

      {/* Sleek Custom Confirm Delete Modal */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        confirmText="Delete Product"
        loading={deleting}
        description={
          <>
            Are you sure you want to delete <span className="font-bold text-heading font-mono">"{deleteTarget?.name}"</span>? This action cannot be undone.
          </>
        }
      />
    </AppLayout>
  );
}
