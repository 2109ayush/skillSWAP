"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  Coins,
  FilterX,
  Search,
  Star,
  User,
  CalendarCheck,
  Ban,
} from "lucide-react";
import { useSkillSwap } from "@/context/SkillSwapContext";
import {
  filterAndSortOffers,
  getMemberName,
  getOfferAverageRating,
  getOpenSlotsCount,
  MarketplaceSort,
} from "@/lib/engine";
import { CATEGORIES, Category, SKILL_LEVELS, SkillLevel, SkillOffer } from "@/lib/types";
import { SlotBookingModal } from "./SlotBookingModal";

export function MarketplaceView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, nowMs, activeMember, pushToast } = useSkillSwap();

  const initialCategory = searchParams.get("category");
  const validInitialCategory: Category | "All" =
    initialCategory && CATEGORIES.includes(initialCategory as Category)
      ? (initialCategory as Category)
      : "All";

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [category, setCategory] = useState<Category | "All">(validInitialCategory);
  const [level, setLevel] = useState<SkillLevel | "All">("All");
  const [sortBy, setSortBy] = useState<MarketplaceSort>("rating_desc");
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const results: Array<{ label: string; kind: "Skill" | "Mentor" }> = [];
    for (const offer of state.offers) {
      if (offer.title.toLowerCase().includes(q) && !seen.has(offer.title)) {
        seen.add(offer.title);
        results.push({ label: offer.title, kind: "Skill" });
      }
    }
    for (const member of state.members) {
      if (member.name.toLowerCase().includes(q) && !seen.has(member.name)) {
        seen.add(member.name);
        results.push({ label: member.name, kind: "Mentor" });
      }
    }
    return results.slice(0, 6);
  }, [search, state.offers, state.members]);

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && CATEGORIES.includes(paramCat as Category)) {
      setCategory(paramCat as Category);
    }
  }, [searchParams]);

  const filteredOffers = useMemo(
    () =>
      filterAndSortOffers(
        state,
        {
          search,
          category,
          level,
          sortBy,
        },
        nowMs
      ),
    [state, search, category, level, sortBy, nowMs]
  );

  const hasActiveFilters =
    search.trim().length > 0 || category !== "All" || level !== "All" || sortBy !== "rating_desc";

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setLevel("All");
    setSortBy("rating_desc");
    if (searchParams.toString()) {
      router.replace("/marketplace");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Browse peer-taught sessions. Active learner:{" "}
            <span className="font-semibold text-[var(--fg)]">{activeMember.name}</span>.
          </p>
        </div>
        <p className="font-mono-tabular text-xs font-medium text-[var(--fg-muted)] sm:text-sm">
          Showing {filteredOffers.length} of {state.offers.length} offers
        </p>
      </div>

      {/* Search, Filters & Sort Controls */}
      <div className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <label htmlFor="market-search" className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
            Search by skill title or mentor
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
              aria-hidden="true"
            />
            <input
              id="market-search"
              type="search"
              role="combobox"
              aria-expanded={searchFocused && suggestions.length > 0}
              aria-controls="market-search-suggestions"
              aria-autocomplete="list"
              value={search}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setSearchFocused(false), 120);
              }}
              onChange={(e) => {
                setSearch(e.target.value);
                setActiveSuggestionIdx(-1);
                setSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (!suggestions.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveSuggestionIdx((prev) =>
                    prev < suggestions.length - 1 ? prev + 1 : 0
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveSuggestionIdx((prev) =>
                    prev > 0 ? prev - 1 : suggestions.length - 1
                  );
                } else if (e.key === "Enter" && activeSuggestionIdx >= 0) {
                  e.preventDefault();
                  setSearch(suggestions[activeSuggestionIdx].label);
                  setSearchFocused(false);
                } else if (e.key === "Escape") {
                  setSearchFocused(false);
                }
              }}
              placeholder="e.g. TypeScript, Priya, Guitar..."
              className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
            {searchFocused && suggestions.length > 0 && (
              <ul
                id="market-search-suggestions"
                role="listbox"
                className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1 shadow-xl"
              >
                {suggestions.map((item, idx) => (
                  <li key={`${item.kind}-${item.label}`} role="option" aria-selected={idx === activeSuggestionIdx}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearch(item.label);
                        setSearchFocused(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs ${
                        idx === activeSuggestionIdx
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      <span className="truncate font-medium">{item.label}</span>
                      <span className="shrink-0 rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="market-category" className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
            Category
          </label>
          <select
            id="market-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | "All")}
            className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="market-level" className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
            Level
          </label>
          <select
            id="market-level"
            value={level}
            onChange={(e) => setLevel(e.target.value as SkillLevel | "All")}
            className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <option value="All">All Levels</option>
            {SKILL_LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {lv}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="market-sort" className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
            Sort by
          </label>
          <div className="flex gap-2">
            <select
              id="market-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as MarketplaceSort)}
              className="h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <option value="rating_desc">Highest Rated</option>
              <option value="cost_asc">Cost: Low to High</option>
              <option value="cost_desc">Cost: High to Low</option>
              <option value="open_slots_desc">Most Open Slots</option>
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-muted)]"
              >
                <FilterX className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-10 text-center">
          <p className="font-display text-lg font-semibold text-[var(--fg)]">
            No matching skill offers found
          </p>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Try clearing your search or switching category and level filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const mentorName = getMemberName(state, offer.mentorId);
            const openSlots = getOpenSlotsCount(offer, nowMs);
            const isFullyBooked = openSlots === 0;
            const isOwnOffer = offer.mentorId === activeMember.id;
            const avgRating = getOfferAverageRating(offer);

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
                      {offer.category} · {offer.level}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isOwnOffer && (
                        <span className="rounded-md bg-[var(--warn-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--warn)]">
                          Your Offer
                        </span>
                      )}
                      {isFullyBooked && (
                        <span className="rounded-md bg-[var(--bad-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--bad)]">
                          Fully Booked
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="font-display mt-3 text-lg font-bold leading-snug text-[var(--fg)]">
                    {offer.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)]">
                      <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {mentorName}
                    </span>
                    <span className="font-mono-tabular inline-flex items-center gap-1 text-[var(--fg-muted)]">
                      <Star
                        className={`h-3.5 w-3.5 ${
                          offer.ratingCount > 0
                            ? "fill-[var(--accent)] text-[var(--accent)]"
                            : "text-[var(--fg-muted)]"
                        }`}
                        aria-hidden="true"
                      />
                      {offer.ratingCount > 0
                        ? `${avgRating.toFixed(1)} (${offer.ratingCount})`
                        : "Unrated"}
                    </span>
                  </div>

                  <div className="font-mono-tabular flex items-center justify-between text-xs text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {offer.duration} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--fg)]">
                      <Coins className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {offer.cost} credit{offer.cost === 1 ? "" : "s"}
                    </span>
                    <span
                      className={
                        isFullyBooked ? "font-semibold text-[var(--bad)]" : "font-semibold text-[var(--good)]"
                      }
                    >
                      {isFullyBooked
                        ? "0 open slots"
                        : `${openSlots} open slot${openSlots === 1 ? "" : "s"}`}
                    </span>
                  </div>

                  {isFullyBooked ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-[var(--bad)]/30 bg-[var(--bad-soft)] px-3 py-2 text-xs font-semibold text-[var(--bad)] opacity-85"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Fully Booked
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushToast(
                            "error",
                            "Fully Booked",
                            `"${offer.title}" has 0 open slots and cannot be booked.`
                          );
                          setSelectedOffer(offer);
                        }}
                        className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--bg-muted)]"
                      >
                        Inspect
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedOffer(offer)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
                        isOwnOffer
                          ? "border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--bg-muted)]"
                          : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                      }`}
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      {isOwnOffer ? "View Slots (Your Offer)" : "Select Slot & Book"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SlotBookingModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />
    </div>
  );
}
