import { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SearchSelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
  badge?: string;
  badgeVariant?: 'default' | 'success' | 'warning' | 'danger';
}

interface SearchSelectProps {
  label?: string;
  options: SearchSelectOption[];
  value: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  id?: string;
}

export default function SearchSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Search and select product...',
  required = false,
  className = '',
  id,
}: SearchSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => String(o.value) === String(value));

  // Filter options based on query
  const filteredOptions = options.filter(
    (o) =>
      o.label.toLowerCase().includes(query.toLowerCase()) ||
      (o.subLabel && o.subLabel.toLowerCase().includes(query.toLowerCase()))
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string | number) => {
    onChange(val);
    setIsOpen(false);
    setQuery('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setQuery('');
  };

  return (
    <div className={cn('flex flex-col gap-1.5 relative', className)} ref={containerRef}>
      {label && (
        <label htmlFor={id} className="text-[11px] font-mono font-semibold text-muted uppercase tracking-widest">
          {label}
        </label>
      )}

      {/* Hidden native input for form validation */}
      {required && (
        <input
          tabIndex={-1}
          required={required}
          value={value ?? ''}
          onChange={() => {}}
          className="sr-only opacity-0 w-0 h-0 absolute pointer-events-none"
        />
      )}

      {/* Trigger Button / Input Box */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'w-full bg-[var(--bg-surface)] border border-[var(--border-app)] rounded-md px-3 py-2 text-sm cursor-pointer flex items-center justify-between min-h-[42px] transition-all',
          isOpen ? 'border-blue-600 ring-1 ring-blue-600' : 'hover:border-heading/20'
        )}
      >
        {selectedOption ? (
          <div className="flex items-center justify-between flex-1 min-w-0 pr-2">
            <span className="font-semibold text-heading truncate">{selectedOption.label}</span>
            {selectedOption.subLabel && (
              <span className="text-xs text-muted font-mono ml-2 shrink-0">{selectedOption.subLabel}</span>
            )}
          </div>
        ) : (
          <span className="text-muted text-xs font-mono">{placeholder}</span>
        )}

        <div className="flex items-center gap-1 shrink-0 text-muted">
          {selectedOption && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:text-heading rounded transition-colors"
              title="Clear selection"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={15} className={cn('transition-transform duration-200', isOpen && 'rotate-180')} />
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 card-panel shadow-xl overflow-hidden flex flex-col max-h-[260px]">
          {/* Filter Search Input */}
          <div className="p-2 border-b border-[var(--border-app)] bg-black/5 dark:bg-white/5 flex items-center gap-2">
            <Search size={14} className="text-muted shrink-0" />
            <input
              type="text"
              autoFocus
              placeholder="Type to filter..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent text-xs text-heading focus:outline-none font-mono"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="text-muted hover:text-heading">
                <X size={13} />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="overflow-y-auto py-1 max-h-[200px]">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-xs text-muted text-center font-mono">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={opt.value}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      'px-3.5 py-2.5 text-xs flex items-center justify-between cursor-pointer transition-colors border-b border-[var(--border-app)] last:border-b-0',
                      isSelected
                        ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'hover:bg-black/5 dark:hover:bg-white/5 text-heading'
                    )}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="truncate">{opt.label}</span>
                      {opt.subLabel && <span className="text-[11px] text-muted font-mono mt-0.5">{opt.subLabel}</span>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opt.badge && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/5 dark:bg-white/5 border border-[var(--border-app)] text-muted">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check size={14} className="text-blue-600 dark:text-blue-400" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
