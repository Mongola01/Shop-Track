import { useEffect, useState, type ElementType } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, AlertTriangle, ShoppingCart, ArrowRight, RefreshCw } from 'lucide-react';
import { salesApi } from '../lib/api/sales';
import { productsApi } from '../lib/api/products';
import { type Sale, type SalesSummary, type Product } from '../types';
import { formatCurrency, formatDate, formatTime, generateReceiptId, extractItems } from '../lib/utils';
import { config } from '../lib/config';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

function KpiCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string;
  icon: ElementType; color: string;
}) {
  return (
    <div className="card-panel p-4 flex flex-col justify-between relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-transparent to-[var(--bg-subtle)] opacity-50" />
      <div className="relative flex items-center justify-between">
        <span className="text-[11px] font-mono text-muted font-semibold uppercase tracking-wider">{label}</span>
        <span className={`p-1.5 rounded-md ${color}`}><Icon size={14} /></span>
      </div>
      <div className="relative mt-3">
        <p className="text-xl font-bold font-mono text-heading">{value}</p>
        {sub && <p className="text-xs text-muted mt-1 font-medium">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      salesApi.getSummary(),
      salesApi.getAll(),
      productsApi.getLowStock(config.lowStockThreshold),
    ]).then(([sumRes, salesRes, stockRes]) => {
      setSummary(sumRes.data);
      const salesItems = extractItems<Sale>(salesRes);
      setSales(salesItems.slice(0, 5));
      setLowStock(extractItems<Product>(stockRes));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <AppLayout>
      <TopBar title="Daily Overview" subtitle={formatDate(new Date())} />
      <div className="flex items-center justify-center h-64">
        <Spinner size={32} className="text-blue-600 dark:text-blue-400" />
      </div>
    </AppLayout>
  );

  const revenue = summary ? parseFloat(String(summary.totalRevenue)) : 0;
  const profit  = summary ? parseFloat(String(summary.grossProfit))  : 0;

  return (
    <AppLayout>
      <TopBar
        title="Daily Overview"
        subtitle={formatDate(new Date())}
        rightElement={
          <Link to="/sales">
            <Button size="sm">
              <ShoppingCart size={15} /> Record Sale
            </Button>
          </Link>
        }
      />

      <div className="px-4 py-4 flex flex-col gap-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard
            label="Gross Revenue"
            value={formatCurrency(revenue)}
            icon={TrendingUp}
            color="bg-blue-500/10 text-blue-600 dark:text-blue-400"
          />
          <KpiCard
            label="Net Profit"
            value={formatCurrency(profit)}
            sub={profit >= 0 ? 'This period' : 'Net loss'}
            icon={profit >= 0 ? TrendingUp : TrendingDown}
            color={profit >= 0 ? 'bg-green-500/10 text-green-600 dark:text-green-400' : 'bg-red-500/10 text-red-600 dark:text-red-400'}
          />
        </div>

        {/* Low Stock Alert */}
        {lowStock.length > 0 && (
          <Link to="/products">
            <div className="rounded-md p-3.5 flex items-center gap-4 cursor-pointer bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] transition-colors hover:opacity-90">
              <span className="p-2 rounded-md bg-red-500/20 text-red-600 dark:text-red-400 shrink-0">
                <AlertTriangle size={16} />
              </span>
              <div className="flex-1">
                <p className="font-semibold text-[var(--status-danger-text)] text-xs tracking-wide uppercase font-mono">LOW STOCK WARNING</p>
                <p className="text-xs text-muted mt-0.5">
                  {lowStock.length} item{lowStock.length !== 1 ? 's' : ''} require immediate reorder
                </p>
              </div>
              <ArrowRight size={14} className="text-red-600 dark:text-red-400" />
            </div>
          </Link>
        )}

        {/* Recent Sales */}
        <div className="card-panel overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-app)]">
            <h2 className="font-bold text-xs uppercase tracking-widest font-mono text-heading">Recent Transactions</h2>
            <Link to="/sales" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
              View All <ArrowRight size={12} />
            </Link>
          </div>
          {sales.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              description="Sales will appear here once you start ringing up purchases. Ready to make your first sale?"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-black/5 dark:bg-white/5 text-muted font-mono text-[11px] uppercase tracking-wider border-b border-[var(--border-app)]">
                    {['Time', 'Receipt', 'Product', 'Staff', 'Total'].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors border-b border-[var(--border-app)] last:border-b-0">
                      <td className="px-4 py-2.5 text-muted font-mono">{formatTime(sale.createdAt)}</td>
                      <td className="px-4 py-2.5 text-heading font-mono">{generateReceiptId(sale.id)}</td>
                      <td className="px-4 py-2.5 text-body font-medium max-w-[120px] truncate">
                        {sale.product?.name ?? `#${sale.productId}`}
                      </td>
                      <td className="px-4 py-2.5 text-muted font-mono">
                        {sale.soldBy?.name ?? `User #${sale.soldById}`}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--status-success-text)] font-mono font-bold">
                        {formatCurrency(sale.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Needs Attention */}
        {lowStock.length > 0 && (
          <div className="card-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-app)]">
              <h2 className="font-bold text-xs uppercase tracking-widest font-mono text-heading">Needs Attention</h2>
            </div>
            {lowStock.slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-app)] last:border-b-0">
                <div>
                  <p className="text-xs text-heading font-semibold">{p.name}</p>
                  <p className="text-[11px] text-muted mt-0.5">{p.category ?? 'Uncategorized'}</p>
                </div>
                <Badge variant={p.quantity === 0 ? 'danger' : 'warning'} className={p.quantity > 0 && p.quantity <= 5 ? 'badge-pulse' : ''}>
                  {p.quantity === 0 ? 'Out of stock' : `${p.quantity} left`}
                </Badge>
              </div>
            ))}
            <div className="px-4 py-3 bg-black/5 dark:bg-white/5 border-t border-[var(--border-app)]">
              <Link to="/restocks" className="text-xs text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1.5 hover:underline">
                <RefreshCw size={12} /> Review Reorder List
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions (when no low stock) */}
        {lowStock.length === 0 && (
          <div className="card-panel p-4">
            <p className="text-xs text-muted text-center">
              All inventory levels are healthy. Keep up the good work.
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
