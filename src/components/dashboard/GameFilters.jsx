import { Search, X } from 'lucide-react';
import { CATEGORIES } from '../../data/games.js';

export default function GameFilters({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  resultCount,
  totalCount,
}) {
  const isFiltering = query.trim().length > 0 || category !== 'all';

  return (
    <div className="game-filters">
      <div className="search-field">
        <Search size={17} className="search-field__icon" aria-hidden="true" />
        <input
          type="search"
          className="search-field__input"
          placeholder="دوّر على لعبة بالاسم…"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label="ابحث عن لعبة"
        />
        {query ? (
          <button
            type="button"
            className="search-field__clear"
            onClick={() => onQueryChange('')}
            aria-label="امسح البحث"
          >
            <X size={15} />
          </button>
        ) : null}
      </div>

      <div className="filter-chips" role="group" aria-label="فلترة حسب النوع">
        {CATEGORIES.map((item) => {
          const Icon = item.icon;
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`chip ${active ? 'is-active' : ''}`.trim()}
              onClick={() => onCategoryChange(item.id)}
              aria-pressed={active}
            >
              <Icon size={14} aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      <p className="game-filters__count" aria-live="polite">
        {isFiltering
          ? `بيظهر ${resultCount} من ${totalCount} لعبة`
          : `${totalCount} ألعاب جاهزة للاختيار`}
      </p>
    </div>
  );
}
