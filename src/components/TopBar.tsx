import { useEffect, useRef, type ReactNode } from 'react';
import { Menu, Search, X } from 'lucide-react';

interface TopBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSearchSubmit: () => void;
  onOpenMenu: () => void;
  /** Right side of the bar, e.g. the account menu. */
  rightSlot?: ReactNode;
}

export function TopBar({ query, onQueryChange, onSearchSubmit, onOpenMenu, rightSlot }: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl + K focuses the search box.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#E5ECF0] h-16 px-4 lg:px-7 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 flex-1 max-w-[640px]">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-xl border border-[#E2EBF0] text-[#0E2431] hover:bg-[#F4F7F9]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <form
          role="search"
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
        >
          <Search className="w-4 h-4 text-[#6B808E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search medicine or active ingredient (English / عربي)"
            aria-label="Search medicines"
            className="w-full h-10 pl-10 pr-10 rounded-xl bg-[#F4F7F9] border border-[#E2EBF0] text-[13.5px] text-[#0E2431] placeholder:text-[#7E929F] focus:outline-none focus:bg-white focus:border-[#0B8D8B] focus:ring-2 focus:ring-[#0B8D8B]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#6B808E] hover:bg-[#E9F0F3]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>
    </header>
  );
}
