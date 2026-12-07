"use client";

import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FilterDrawer } from "@/components/filter-drawer";
import { HorizontalFadeRail } from "@/components/horizontal-fade-rail";
import { JobCard, JobCardSkeleton } from "@/components/job-card";
import {
  CITY_OPTIONS,
  EXPERIENCE_BUCKETS,
  applyFacetFilters,
  experienceChipLabel,
  type ExperienceBucketId,
  type FilterState,
} from "@/lib/filters";
import { INSTANT, POP, SPIN, SWAP, itemVariants } from "@/lib/motion";
import { CITIES, cn, type Job } from "@/lib/utils";

const PAGE_SIZE = 24;
const DEBOUNCE_MS = 160;
const TAB_FADE = { duration: 0.18, ease: [0.23, 1, 0.32, 1] as const };

function apiJobsUrl(params: URLSearchParams): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  const endpoint = configured ? `${configured}/jobs` : "/api/jobs";
  const qs = params.toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}

function parseInitialCities(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => CITY_OPTIONS.find((c) => c.toLowerCase() === part.trim().toLowerCase()))
    .filter((value): value is (typeof CITY_OPTIONS)[number] => Boolean(value));
}

export default function JobFeed() {
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();

  const [selectedCities, setSelectedCities] = useState<string[]>(() =>
    parseInitialCities(searchParams.get("city"))
  );
  const [selectedExperiences, setSelectedExperiences] = useState<ExperienceBucketId[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [query, setQuery] = useState<string>(() => searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState<string>(() => searchParams.get("q") ?? "");
  const [fresherOnly, setFresherOnly] = useState<boolean>(
    () => searchParams.get("fresher_only") !== "false"
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [apiJobs, setApiJobs] = useState<Job[]>([]);
  const [facetBaseJobs, setFacetBaseJobs] = useState<Job[]>([]);
  const [facetBaseKey, setFacetBaseKey] = useState<string>("");
  const [booted, setBooted] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [scrolled, setScrolled] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [retrySpins, setRetrySpins] = useState<number>(0);
  const [fetchNonce, setFetchNonce] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const isFirstUrlSync = useRef(true);

  const singleCityParam = selectedCities.length === 1 ? selectedCities[0] : null;
  const queryScopeKey = `${debouncedQuery.trim()}|${fresherOnly}|${fetchNonce}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (fresherOnly) {
      setSelectedExperiences((prev) => prev.filter((id) => id !== "2+"));
    }
  }, [fresherOnly]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (isFirstUrlSync.current) {
      isFirstUrlSync.current = false;
      return;
    }
    const next = new URLSearchParams();
    if (selectedCities.length > 0) next.set("city", selectedCities.join(","));
    if (debouncedQuery.trim()) next.set("q", debouncedQuery.trim());
    if (!fresherOnly) next.set("fresher_only", "false");
    const qs = next.toString();
    const target = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", target);
  }, [selectedCities, debouncedQuery, fresherOnly]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (singleCityParam) params.set("city", singleCityParam);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    params.set("fresher_only", String(fresherOnly));

    setLoading(true);
    setError(null);

    fetch(apiJobsUrl(params), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        return (await res.json()) as Job[];
      })
      .then((data) => {
        setApiJobs(data);
        if (!singleCityParam) {
          setFacetBaseJobs(data);
          setFacetBaseKey(queryScopeKey);
        }
        setVisibleCount(PAGE_SIZE);
        setBooted(true);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError("Couldn't reach the job feed API. Check that the backend server is running.");
        setBooted(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [singleCityParam, debouncedQuery, fresherOnly, fetchNonce, queryScopeKey]);

  useEffect(() => {
    if (!drawerOpen || !singleCityParam || facetBaseKey === queryScopeKey) {
      return;
    }
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    params.set("fresher_only", String(fresherOnly));

    fetch(apiJobsUrl(params), { signal: controller.signal })
      .then(async (res) => (res.ok ? ((await res.json()) as Job[]) : null))
      .then((data) => {
        if (data) {
          setFacetBaseJobs(data);
          setFacetBaseKey(queryScopeKey);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [drawerOpen, singleCityParam, facetBaseKey, queryScopeKey, debouncedQuery, fresherOnly]);

  const filterState: FilterState = useMemo(
    () => ({
      cities: selectedCities,
      experiences: selectedExperiences,
      companies: selectedCompanies,
    }),
    [selectedCities, selectedExperiences, selectedCompanies]
  );

  const filteredJobs = useMemo(
    () => applyFacetFilters(apiJobs, filterState),
    [apiJobs, filterState]
  );

  const facetSource = facetBaseKey === queryScopeKey ? facetBaseJobs : apiJobs;

  const companyOptions = useMemo(() => {
    const names = new Set<string>();
    facetSource.forEach((job) => names.add(job.company));
    selectedCompanies.forEach((c) => names.add(c));
    return Array.from(names).sort();
  }, [facetSource, selectedCompanies]);

  const facetCounts = useMemo(() => {
    const forCities = applyFacetFilters(facetSource, {
      cities: [],
      experiences: selectedExperiences,
      companies: selectedCompanies,
    });
    const forExperiences = applyFacetFilters(facetSource, {
      cities: selectedCities,
      experiences: [],
      companies: selectedCompanies,
    });
    const forCompanies = applyFacetFilters(facetSource, {
      cities: selectedCities,
      experiences: selectedExperiences,
      companies: [],
    });

    const cities: Record<string, number> = {};
    for (const job of forCities) {
      cities[job.city] = (cities[job.city] ?? 0) + 1;
    }

    const experiences: Record<string, number> = {};
    for (const bucket of EXPERIENCE_BUCKETS) {
      experiences[bucket.id] = forExperiences.filter((job) => bucket.match(job.experience)).length;
    }

    const companies: Record<string, number> = {};
    for (const job of forCompanies) {
      companies[job.company] = (companies[job.company] ?? 0) + 1;
    }

    return { cities, experiences, companies };
  }, [facetSource, selectedCities, selectedExperiences, selectedCompanies]);

  const toggleCity = useCallback((cityName: string) => {
    setVisibleCount(PAGE_SIZE);
    setSelectedCities((prev) =>
      prev.includes(cityName) ? prev.filter((c) => c !== cityName) : [...prev, cityName]
    );
  }, []);

  const toggleExperience = useCallback((id: ExperienceBucketId) => {
    setVisibleCount(PAGE_SIZE);
    setSelectedExperiences((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const toggleCompany = useCallback((company: string) => {
    setVisibleCount(PAGE_SIZE);
    setSelectedCompanies((prev) =>
      prev.includes(company) ? prev.filter((item) => item !== company) : [...prev, company]
    );
  }, []);

  const clearFacetFilters = useCallback(() => {
    setSelectedCities([]);
    setSelectedExperiences([]);
    setSelectedCompanies([]);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const resetAllFilters = useCallback(() => {
    clearFacetFilters();
    setQuery("");
    setDebouncedQuery("");
  }, [clearFacetFilters]);

  const retry = () => {
    setRetrySpins((n) => n + 1);
    setFetchNonce((n) => n + 1);
  };

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    for (const c of selectedCities) {
      chips.push({ key: `city:${c}`, label: c, onRemove: () => toggleCity(c) });
    }
    for (const e of selectedExperiences) {
      chips.push({
        key: `exp:${e}`,
        label: experienceChipLabel(e),
        onRemove: () => toggleExperience(e),
      });
    }
    for (const comp of selectedCompanies) {
      chips.push({ key: `co:${comp}`, label: comp, onRemove: () => toggleCompany(comp) });
    }
    return chips;
  }, [
    selectedCities,
    selectedExperiences,
    selectedCompanies,
    toggleCity,
    toggleExperience,
    toggleCompany,
  ]);

  const nonCityChips = useMemo(
    () => activeChips.filter((chip) => !chip.key.startsWith("city:")),
    [activeChips]
  );

  const activeFilterCount = activeChips.length;
  const hasAnyFilter = activeFilterCount > 0 || debouncedQuery.trim().length > 0;
  const visibleJobs = filteredJobs.slice(0, visibleCount);
  const remaining = Math.max(0, filteredJobs.length - visibleJobs.length);

  const showInitialLoading = !booted && loading;
  const citySummary =
    selectedCities.length === 1
      ? ` in ${selectedCities[0]}`
      : selectedCities.length > 1
        ? ` in ${selectedCities.length} cities`
        : "";
  const summaryKey = `${showInitialLoading ? "loading" : error ? "error" : filteredJobs.length}-${selectedCities.join(",")}-${selectedExperiences.join(",")}-${selectedCompanies.join(",")}-${debouncedQuery.trim()}-${fresherOnly}`;
  const roleWord = filteredJobs.length === 1 ? "role" : "roles";
  const scopeLabel = fresherOnly ? "fresher" : "total";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[760px] flex-col px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-7 pb-5 sm:pt-10">
        <div>
          <h1 className="text-[22px] leading-[1.2] font-semibold tracking-[-0.03em] text-foreground">
            Job feed
          </h1>
          <div className="mt-1 h-[20px] overflow-hidden text-[13.5px] leading-[20px] tracking-[-0.015em] text-muted-foreground">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={summaryKey}
                initial={reduced ? false : { opacity: 0, y: 3, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduced ? undefined : { opacity: 0, y: -3, filter: "blur(3px)" }}
                transition={reduced ? INSTANT : SWAP}
                className="tabular-nums"
              >
                {showInitialLoading
                  ? "Loading roles..."
                  : error
                    ? "Feed offline"
                    : `${filteredJobs.length} ${scopeLabel} ${roleWord}${citySummary}${
                        debouncedQuery.trim() ? ` matching "${debouncedQuery.trim()}"` : ""
                      }`}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div
          role="group"
          aria-label="Experience scope"
          className="inline-flex rounded-[11px] bg-muted/90 p-[3px] shadow-[inset_0_0_0_1px_rgb(0_0_0_/_0.05)]"
        >
          {[
            { label: "Fresher", value: true },
            { label: "All roles", value: false },
          ].map((option) => {
            const active = fresherOnly === option.value;
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={active}
                onClick={() => setFresherOnly(option.value)}
                className={cn(
                  "relative h-[30px] cursor-pointer rounded-[8px] px-3 text-[13px] font-medium tracking-[-0.015em] outline-none select-none",
                  "transition-colors duration-150 focus-visible:shadow-focus active:scale-[0.97]",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
                )}
              >
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.span
                      key="active-scope"
                      initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                      transition={reduced ? INSTANT : TAB_FADE}
                      className="absolute inset-0 rounded-[8px] bg-card shadow-[0_1px_2px_rgb(0_0_0_/_0.08),0_0_0_1px_rgb(0_0_0_/_0.04)]"
                    />
                  )}
                </AnimatePresence>
                <span className="relative z-10">{option.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <section
        aria-label="Search and filter jobs"
        className={cn(
          "sticky top-0 z-20 -mx-4 bg-background/92 px-4 pt-2 pb-3 backdrop-blur-md transition-[box-shadow] duration-150 sm:-mx-6 sm:px-6",
          scrolled && "shadow-[0_var(--hairline)_0_rgb(0_0_0_/_0.07)]"
        )}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex flex-1 items-center rounded-[12px] bg-card shadow-control transition-[box-shadow] duration-150 focus-within:shadow-focus">
            <Search
              aria-hidden
              className="pointer-events-none ml-3.5 size-4 shrink-0 text-subtle"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  if (query) {
                    setQuery("");
                  } else {
                    inputRef.current?.blur();
                  }
                }
              }}
              placeholder="Search role title, e.g. analyst..."
              aria-label="Search by role title"
              className="h-11 w-full bg-transparent pr-10 pl-2.5 text-[16px] font-medium tracking-[-0.015em] text-foreground outline-none placeholder:font-normal placeholder:text-subtle sm:h-10 sm:text-[14px] [&::-webkit-search-cancel-button]:hidden"
            />

            <div className="absolute right-2 flex items-center">
              <AnimatePresence mode="wait" initial={false}>
                {query ? (
                  <motion.button
                    key="clear"
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    initial={reduced ? false : { scale: 0.5, opacity: 0, filter: "blur(3px)" }}
                    animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                    exit={reduced ? undefined : { scale: 0.5, opacity: 0, filter: "blur(3px)" }}
                    transition={reduced ? INSTANT : SWAP}
                    className="flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-secondary hover:text-foreground focus-visible:shadow-focus active:scale-[0.95]"
                  >
                    <X className="size-3.5" />
                  </motion.button>
                ) : (
                  <motion.kbd
                    key="shortcut"
                    aria-hidden
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduced ? undefined : { opacity: 0 }}
                    transition={reduced ? INSTANT : { duration: 0.15 }}
                    className="hidden h-6 min-w-6 items-center justify-center rounded-[6px] bg-secondary px-1.5 font-mono text-[11px] text-subtle shadow-ring sm:inline-flex"
                  >
                    /
                  </motion.kbd>
                )}
              </AnimatePresence>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={
              activeFilterCount > 0 ? `Open filters (${activeFilterCount} active)` : "Open filters"
            }
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-[12px] bg-card px-3.5 text-[14px] font-medium tracking-[-0.015em] text-foreground shadow-control outline-none select-none transition-[background-color,box-shadow,transform] duration-150 hover:bg-secondary focus-visible:shadow-focus active:scale-[0.96] sm:hidden"
          >
            <SlidersHorizontal className="size-4 text-foreground/80" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="text-[13.5px] font-medium text-muted-foreground tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <nav
          aria-label="Filter by city"
          className="mt-3 hidden flex-wrap items-center gap-1.5 sm:flex"
        >
          {CITIES.map((option) => {
            const active =
              option === "All"
                ? selectedCities.length === 0
                : selectedCities.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setVisibleCount(PAGE_SIZE);
                  setSelectedCities(option === "All" ? [] : [option]);
                }}
                className={cn(
                  "relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-[9px] px-3 text-[13px] font-medium tracking-[-0.015em] outline-none select-none",
                  "transition-[color,box-shadow,transform] duration-150 ease-[var(--ease-out-expo)] focus-visible:shadow-focus active:scale-[0.96]",
                  active
                    ? "text-primary-foreground"
                    : "bg-card text-muted-foreground shadow-ring hover:text-foreground hover:shadow-[0_0_0_1px_rgb(0_0_0_/_0.14)]"
                )}
              >
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.span
                      key="active-city"
                      initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                      transition={reduced ? INSTANT : TAB_FADE}
                      className="absolute inset-0 rounded-[9px] bg-primary shadow-[0_1px_2px_rgb(0_0_0_/_0.14)]"
                    />
                  )}
                </AnimatePresence>
                <span className="relative z-10">{option}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence initial={false}>
          {activeChips.length > 0 && (
            <motion.div
              key="mobile-active-filters"
              initial={reduced ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -3 }}
              transition={reduced ? INSTANT : TAB_FADE}
              className="mt-2.5 flex items-center gap-2 sm:hidden"
            >
              <span className="shrink-0 text-[13px] tracking-[-0.01em] text-muted-foreground tabular-nums">
                <strong className="font-semibold text-foreground">{filteredJobs.length}</strong>{" "}
                {roleWord}
              </span>

              <HorizontalFadeRail className="min-w-0 flex-1 gap-1.5 py-0.5">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Remove ${chip.label} filter`}
                    className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] bg-card pr-2 pl-2.5 text-[12.5px] font-medium tracking-[-0.01em] text-foreground shadow-ring outline-none transition-[background-color,box-shadow,transform] duration-150 hover:bg-secondary focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    <span>{chip.label}</span>
                    <X className="size-3 text-subtle" />
                  </button>
                ))}
              </HorizontalFadeRail>

              <button
                type="button"
                onClick={clearFacetFilters}
                className="shrink-0 cursor-pointer rounded-md px-1 py-1 text-[12.5px] font-medium text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:shadow-focus active:scale-[0.97]"
              >
                Clear all
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {nonCityChips.length > 0 && (
          <div className="mt-2.5 hidden items-center gap-2 sm:flex">
            <HorizontalFadeRail className="min-w-0 flex-1 gap-1.5 py-0.5">
              {nonCityChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label} filter`}
                  className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] bg-card pr-2 pl-2.5 text-[12.5px] font-medium tracking-[-0.01em] text-foreground shadow-ring outline-none transition-[background-color,box-shadow,transform] duration-150 hover:bg-secondary focus-visible:shadow-focus active:scale-[0.96]"
                >
                  <span>{chip.label}</span>
                  <X className="size-3 text-subtle" />
                </button>
              ))}
            </HorizontalFadeRail>
            <button
              type="button"
              onClick={() => {
                setSelectedExperiences([]);
                setSelectedCompanies([]);
              }}
              className="shrink-0 cursor-pointer rounded-md px-1 py-1 text-[12.5px] font-medium text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:shadow-focus active:scale-[0.97]"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <main className="mt-3 flex flex-1 flex-col gap-2.5" aria-live="polite" aria-busy={loading}>
        {loading && apiJobs.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => <JobCardSkeleton key={i} />)
        ) : error ? (
          <motion.div
            variants={itemVariants}
            initial={reduced ? false : "hidden"}
            animate="show"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-card px-6 py-12 text-center shadow-card"
          >
            <p className="max-w-sm text-[14px] leading-relaxed text-muted-foreground">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] bg-primary px-3.5 text-[13px] font-medium text-primary-foreground shadow-[0_0_0_1px_var(--primary)] outline-none transition-[background-color,transform] duration-150 hover:bg-primary/90 focus-visible:shadow-focus active:scale-[0.96]"
            >
              <motion.span
                key={retrySpins}
                className="grid place-items-center"
                initial={retrySpins && !reduced ? { rotate: 0 } : false}
                animate={{ rotate: -360 }}
                transition={SPIN}
              >
                <RotateCcw className="size-3.5" />
              </motion.span>
              Retry
            </button>
          </motion.div>
        ) : filteredJobs.length === 0 ? (
          <motion.div
            variants={itemVariants}
            initial={reduced ? false : "hidden"}
            animate="show"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/70 px-6 py-14 text-center"
          >
            <p className="text-[14.5px] font-medium tracking-[-0.015em] text-foreground">
              No matching roles found
            </p>
            <p className="max-w-sm text-[13.5px] text-muted-foreground">
              {debouncedQuery.trim()
                ? `Nothing matched "${debouncedQuery.trim()}"${citySummary}.`
                : `No ${scopeLabel} roles match the selected filters.`}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              {hasAnyFilter && (
                <motion.button
                  type="button"
                  onClick={resetAllFilters}
                  whileTap={reduced ? undefined : { scale: 0.96 }}
                  transition={POP}
                  className="inline-flex h-8 cursor-pointer items-center rounded-[9px] bg-primary px-3 text-[13px] font-medium text-primary-foreground outline-none transition-colors duration-150 hover:bg-primary/90 focus-visible:shadow-focus"
                >
                  Clear filters
                </motion.button>
              )}
              {fresherOnly && (
                <button
                  type="button"
                  onClick={() => setFresherOnly(false)}
                  className="inline-flex h-8 cursor-pointer items-center rounded-[9px] bg-card px-3 text-[13px] font-medium text-foreground shadow-control outline-none transition-[background-color,transform] duration-150 hover:bg-secondary focus-visible:shadow-focus active:scale-[0.96]"
                >
                  Search all experience levels
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <>
            <div
              className={cn(
                "flex flex-col gap-2.5 transition-opacity duration-150",
                loading && "opacity-60"
              )}
            >
              {visibleJobs.map((job, index) => (
                <JobCard
                  key={job.id}
                  job={job}
                  index={index}
                  showFresherDot={!fresherOnly}
                />
              ))}
            </div>

            {remaining > 0 && (
              <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 shadow-card sm:flex-row">
                <span className="text-[13px] text-muted-foreground tabular-nums">
                  Showing {visibleJobs.length} of {filteredJobs.length} roles
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-[9px] bg-primary px-3 text-[13px] font-medium text-primary-foreground outline-none transition-[background-color,transform] duration-150 hover:bg-primary/90 focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    Show {Math.min(PAGE_SIZE, remaining)} more
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredJobs.length)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-[9px] bg-secondary px-3 text-[13px] font-medium text-muted-foreground shadow-ring outline-none transition-[background-color,color,transform] duration-150 hover:text-foreground focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    Show all
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <FilterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        filters={filterState}
        fresherOnly={fresherOnly}
        companies={companyOptions}
        counts={facetCounts}
        resultCount={filteredJobs.length}
        onToggleCity={toggleCity}
        onToggleExperience={toggleExperience}
        onToggleCompany={toggleCompany}
        onClearAll={clearFacetFilters}
      />
    </div>
  );
}
