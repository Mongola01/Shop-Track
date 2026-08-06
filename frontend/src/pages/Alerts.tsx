import { useEffect, useState, type ElementType } from 'react';
import { AlertTriangle, Package, Bell } from 'lucide-react';
import { productsApi } from '../lib/api/products';
import { type Product } from '../types';
import { formatCurrency, formatRelativeTime, extractItems } from '../lib/utils';
import { config } from '../lib/config';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

type AlertTab = 'All' | 'Low Stock' | 'Sales' | 'System';

interface AlertItem {
  id: string;
  type: 'low-stock' | 'system' | 'sale';
  title: string;
  description: string;
  time: string;
  icon: ElementType;
  color: string;
}

export default function Alerts() {
  const [tab, setTab] = useState<AlertTab>('All');
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productsApi.getLowStock(config.lowStockThreshold)
      .then((res) => {
        setLowStock(extractItems<Product>(res));
      })
      .finally(() => setLoading(false));
  }, []);

  // Build alert items from low-stock products
  const alerts: AlertItem[] = lowStock.map((p) => ({
    id: `ls-${p.id}`,
    type: 'low-stock',
    title: p.quantity === 0 ? 'Out of Stock' : 'Low Stock Alert',
    description: `${p.name} — only ${p.quantity} unit${p.quantity !== 1 ? 's' : ''} remaining. Reorder immediately.`,
    time: p.updatedAt,
    icon: p.quantity === 0 ? Package : AlertTriangle,
    color: p.quantity === 0
      ? 'text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20'
      : 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20',
  }));

  const filtered = tab === 'All' ? alerts
    : tab === 'Low Stock' ? alerts.filter((a) => a.type === 'low-stock')
    : [];

  const TABS: AlertTab[] = ['All', 'Low Stock', 'Sales', 'System'];

  return (
    <AppLayout>
      <TopBar title="Alerts" subtitle="Monitor inventory warnings and system notifications." />

      <div className="px-4 py-4 flex flex-col gap-4">
        {/* Tab Filter */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`shrink-0 px-3.5 py-1.5 rounded-md text-xs font-mono tracking-wide transition-colors ${
                tab === t
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'bg-black/5 dark:bg-white/5 text-muted hover:bg-black/10 dark:hover:bg-white/10 hover:text-heading border border-[var(--border-app)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Summary Banner */}
        {lowStock.length > 0 && (tab === 'All' || tab === 'Low Stock') && (
          <div className="rounded-md p-4 flex items-center gap-3 bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)]">
            <AlertTriangle size={18} className="text-[var(--status-warning-text)] shrink-0" />
            <div>
              <p className="text-xs font-bold font-mono text-[var(--status-warning-text)] uppercase tracking-wider">
                {lowStock.length} Product{lowStock.length !== 1 ? 's' : ''} Need Attention
              </p>
              <p className="text-xs text-muted mt-0.5">Review and restock before running out</p>
            </div>
          </div>
        )}

        {/* Alerts List */}
        <div className="card-panel overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-app)]">
            <h2 className="font-bold text-xs uppercase tracking-widest font-mono text-heading">Recent Notifications</h2>
            <Bell size={14} className="text-muted" />
          </div>

          {loading ? (
            <div className="flex justify-center py-8"><Spinner size={24} className="text-blue-600 dark:text-blue-400" /></div>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-muted text-center py-8">
              {tab === 'Sales' || tab === 'System' ? 'More alert types coming soon.' : 'All quiet on the inventory front. Nothing needs your attention right now.'}
            </p>
          ) : (
            filtered.map((alert) => {
              const Icon = alert.icon;
              return (
                <div
                  key={alert.id}
                  className="flex items-start gap-3 px-4 py-3.5 border-b border-[var(--border-app)] last:border-b-0 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <span className={`p-2 rounded-md shrink-0 mt-0.5 ${alert.color}`}>
                    <Icon size={14} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-heading">{alert.title}</p>
                    <p className="text-xs text-muted mt-0.5 leading-relaxed">{alert.description}</p>
                  </div>
                  <span className="text-[10px] font-mono text-muted shrink-0 mt-0.5">
                    {formatRelativeTime(alert.time)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Stock Details */}
        {lowStock.length > 0 && (
          <div className="card-panel overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-app)]">
              <h2 className="font-bold text-xs uppercase tracking-widest font-mono text-heading">Low Stock Inventory</h2>
              <span className="text-xs font-mono font-semibold text-red-600 dark:text-red-400">{lowStock.length} items</span>
            </div>
            {lowStock.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-app)] last:border-b-0 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-heading truncate">{p.name}</p>
                  <p className="text-[11px] font-mono text-muted mt-0.5">
                    {p.category ?? 'Uncategorized'} · Cost: {formatCurrency(p.unitCost)}
                  </p>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <Badge variant={p.quantity === 0 ? 'danger' : 'warning'} className={p.quantity > 0 && p.quantity <= 5 ? 'badge-pulse' : ''}>
                    {p.quantity === 0 ? 'Out of stock' : `${p.quantity} left`}
                  </Badge>
                  <p className="text-xs font-mono font-bold text-heading mt-1">{formatCurrency(p.price)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
