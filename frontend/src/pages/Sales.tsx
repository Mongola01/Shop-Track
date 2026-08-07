import { useEffect, useState, useMemo } from 'react';
import { Search, Minus, Plus, Trash2, ShoppingCart, X, ReceiptText, RotateCcw, User as UserIcon } from 'lucide-react';
import { productsApi } from '../lib/api/products';
import { salesApi } from '../lib/api/sales';
import { type Product, type Sale, type CartItem } from '../types';
import { formatCurrency, formatDateTime, generateReceiptId, extractItems } from '../lib/utils';
import { config } from '../lib/config';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

type Tab = 'new-sale' | 'history';

export default function Sales() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('new-sale');

  // New Sale state
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // History state
  const [sales, setSales] = useState<Sale[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);
  const [returnModal, setReturnModal] = useState<Sale | null>(null);
  const [returnReason, setReturnReason] = useState(''); // sent as 'reason' to backend
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    productsApi.getAll({ limit: config.productLimit }).then((res) => {
      const items = extractItems<Product>(res);
      setProducts(items.filter((p: Product) => p.isActive && p.quantity > 0));
    });
  }, []);

  useEffect(() => {
    if (tab !== 'history') return;
    setLoadingSales(true);
    salesApi.getAll().then((res) => {
      const items = extractItems<Sale>(res);
      setSales(items);
    }).finally(() => setLoadingSales(false));
  }, [tab]);

  const filtered = useMemo(() =>
    products.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.category ?? '').toLowerCase().includes(search.toLowerCase())
    ), [products, search]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) return prev;
        return prev.map((i) => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) => prev
      .map((i) => i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i)
      .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce((s, i) => s + parseFloat(i.product.price) * i.quantity, 0);
  const tax = subtotal * config.taxRate;
  const total = subtotal + tax;

  const handleRecordSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty — add items before recording a sale');
      return;
    }
    setSubmitting(true);
    try {
      for (const item of cart) {
        await salesApi.record(item.product.id, item.quantity);
      }
      toast.success('Sale recorded successfully!');
      setCart([]);
      setSearch('');
      productsApi.getAll({ limit: config.productLimit }).then((res) => {
        const items = extractItems<Product>(res);
        setProducts(items.filter((p: Product) => p.isActive && p.quantity > 0));
      });
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Sale failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async () => {
    if (!returnModal) return;
    setReturning(true);
    try {
      await salesApi.return(returnModal.id, returnReason || undefined); // maps to DTO field 'reason'
      toast.success('Return processed');
      setReturnModal(null);
      setReturnReason('');
      setSales((prev) => prev.filter((s) => s.id !== returnModal.id));
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Return failed');
    } finally {
      setReturning(false);
    }
  };

  return (
    <AppLayout>
      <TopBar title="Sales" subtitle="Record transactions and review your sales history." />

      {/* Tab Bar */}
      <div className="flex px-4 pt-3 gap-2">
        {(['new-sale', 'history'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-md text-xs font-mono font-semibold uppercase tracking-wider transition-colors ${
              tab === t
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-black/5 dark:bg-white/5 text-muted hover:bg-black/10 dark:hover:bg-white/10 hover:text-heading border border-[var(--border-app)]'
            }`}
          >
            {t === 'new-sale' ? 'New Sale' : 'Transaction History'}
          </button>
        ))}
      </div>

      {tab === 'new-sale' && (
        <div className="px-4 py-4 flex flex-col gap-4">
          {/* Product Search */}
          <Input
            id="sales-search"
            placeholder="Search products, SKUs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search size={15} />}
            rightElement={search ? <button onClick={() => setSearch('')} className="p-1 hover:text-heading"><X size={14} /></button> : undefined}
          />

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((p) => {
              const inCart = cart.find((i) => i.product.id === p.id);
              return (
                <div key={p.id} className="card-panel p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="w-full h-14 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)] flex items-center justify-center font-mono font-bold text-xl text-heading">
                    {p.name[0]}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-heading truncate">{p.name}</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-mono font-bold mt-0.5">{formatCurrency(p.price)}</p>
                    <p className="text-[10px] text-muted font-mono mt-0.5">{p.quantity} left in stock</p>
                  </div>
                  {inCart ? (
                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={() => updateQty(p.id, -1)}
                        className="w-7 h-7 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)] flex items-center justify-center text-muted hover:text-heading"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm font-mono font-bold text-heading">{inCart.quantity}</span>
                      <button
                        onClick={() => addToCart(p)}
                        disabled={inCart.quantity >= p.quantity}
                        className="w-7 h-7 rounded-md bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-40"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(p)}
                      className="w-full py-1.5 rounded-md text-xs font-semibold font-mono uppercase tracking-wider bg-black/5 dark:bg-white/5 hover:bg-blue-600 hover:text-white text-heading border border-[var(--border-app)] hover:border-blue-600 transition-colors"
                    >
                      + Add to Cart
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cart Summary */}
          {cart.length > 0 && (
            <div className="card-panel p-4 flex flex-col gap-3.5 mt-2">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-app)]">
                <div className="flex items-center gap-2">
                  <ShoppingCart size={16} className="text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-xs uppercase tracking-widest font-mono text-heading">Current Sale Cart</h3>
                </div>
                <button onClick={() => setCart([])} className="text-xs text-muted hover:text-red-600 flex items-center gap-1 font-mono">
                  <Trash2 size={13} /> Clear
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center justify-between py-1 border-b border-[var(--border-app)] last:border-b-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-heading truncate">{item.product.name}</p>
                      <p className="text-[11px] font-mono text-muted">{formatCurrency(item.product.price)} each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item.product.id, -1)}
                        className="w-6 h-6 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)] flex items-center justify-center text-muted hover:text-heading"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="text-xs font-mono font-bold text-heading w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => addToCart(item.product)}
                        className="w-6 h-6 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)] flex items-center justify-center text-muted hover:text-heading"
                      >
                        <Plus size={10} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-col gap-1.5 border-t border-[var(--border-app)]">
                <div className="flex justify-between text-xs text-muted font-mono">
                  <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted font-mono">
                  <span>Tax ({(config.taxRate * 100).toFixed(0)}%)</span><span>{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold font-mono text-heading mt-1">
                  <span>Total Amount</span><span className="text-[var(--status-success-text)]">{formatCurrency(total)}</span>
                </div>
              </div>

              <Button fullWidth size="lg" loading={submitting} onClick={handleRecordSale}>
                <ShoppingCart size={16} /> Complete & Record Sale
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="px-4 py-4 flex flex-col gap-3">
          {loadingSales ? (
            <div className="flex justify-center py-12"><Spinner size={28} className="text-blue-600 dark:text-blue-400" /></div>
          ) : sales.length === 0 ? (
            <EmptyState
              icon={<ReceiptText size={28} />}
              title="No transactions yet"
              description="Sales will appear here once you start ringing up purchases. Ready to make your first sale?"
              action={
                <Button size="sm" onClick={() => setTab('new-sale')}>
                  <ShoppingCart size={14} /> Record Sale
                </Button>
              }
            />
          ) : (
            sales.map((sale) => (
              <div
                key={sale.id}
                className="card-panel p-4 flex items-start justify-between gap-4"
                style={{ opacity: sale.returnedAt ? 0.6 : 1 }}
              >
                <div>
                  <p className="font-semibold text-xs text-heading">
                    {sale.product?.name ?? `Product #${sale.productId}`}
                  </p>
                  <p className="text-[11px] font-mono text-muted mt-0.5">{formatDateTime(sale.createdAt)}</p>
                  <p className="text-[11px] font-mono text-muted mt-0.5">
                    {generateReceiptId(sale.id)} · Qty: {sale.quantity}
                  </p>
                  {sale.soldBy && (
                    <p className="text-[11px] font-mono text-muted mt-0.5 flex items-center gap-1">
                      <UserIcon size={10} />
                      {sale.soldBy.name}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-bold font-mono text-[var(--status-success-text)]">{formatCurrency(sale.totalAmount)}</p>
                  {sale.returnedAt ? (
                    <Badge variant="danger" className="mt-1">Returned</Badge>
                  ) : (
                    <button
                      onClick={() => { setReturnModal(sale); setReturnReason(''); }}
                      className="mt-1 text-[11px] font-mono text-muted hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-1 ml-auto transition-colors"
                    >
                      <RotateCcw size={11} /> Return
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Return Modal */}
      <Modal open={!!returnModal} onClose={() => setReturnModal(null)} title="Process Return">
        {returnModal && (
          <div className="flex flex-col gap-4">
            <div className="p-3 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)]">
              <p className="text-xs font-semibold text-heading">{returnModal.product?.name}</p>
              <p className="text-xs font-mono text-muted mt-0.5">
                {generateReceiptId(returnModal.id)} · {formatCurrency(returnModal.totalAmount)}
              </p>
            </div>
            <Input
              label="Return Reason (optional)"
              id="return-reason"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="e.g. Defective item"
            />
            <div className="flex gap-3">
              <Button variant="secondary" fullWidth onClick={() => setReturnModal(null)}>Cancel</Button>
              <Button variant="danger" fullWidth loading={returning} onClick={handleReturn}>
                Confirm Return
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
