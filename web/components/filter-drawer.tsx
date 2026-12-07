"use client";

import { Check, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Drawer } from "vaul";

import {
  CITY_OPTIONS,
  EXPERIENCE_BUCKETS,
  type ExperienceBucketId,
  type FilterState,
} from "@/lib/filters";
import { INSTANT, SWAP } from "@/lib/motion";
import { cn } from "@/lib/utils";

type FacetCounts = {
  cities: Record<string, number>;
  experiences: Record<string, number>;
  companies: Record<string, number>;
};

function CheckboxRow({
  label,
  count,
  checked,
  onToggle,
}: {
  label: string;
  count: number;
  checked: boolean;
  onToggle: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] py-2 text-left outline-none transition-colors duration-150 focus-visible:shadow-focus active:scale-[0.99]"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] transition-[background-color,box-shadow] duration-150",
            checked
              ? "bg-primary shadow-[inset_0_0_0_1.25px_var(--primary)]"
              : "bg-card shadow-[inset_0_0_0_1.25px_rgb(0_0_0_/_0.18)] group-hover:shadow-[inset_0_0_0_1.25px_rgb(0_0_0_/_0.34)]"
          )}
        >
          <motion.span
            initial={false}
            animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
            transition={reduced ? INSTANT : SWAP}
            className="grid place-items-center text-primary-foreground"
          >
            <Check className="size-3 stroke-[2.75]" />
          </motion.span>
        </span>
        <span className="truncate text-[14.5px] leading-[1.3] font-normal tracking-[-0.015em] text-foreground">
          {label}
        </span>
      </span>
      <span className="shrink-0 text-[13px] text-subtle tabular-nums">{count}</span>
    </button>
  );
}

export function FilterDrawer({
  open,
  onOpenChange,
  filters,
  fresherOnly,
  companies,
  counts,
  resultCount,
  onToggleCity,
  onToggleExperience,
  onToggleCompany,
  onClearAll,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: FilterState;
  fresherOnly: boolean;
  companies: string[];
  counts: FacetCounts;
  resultCount: number;
  onToggleCity: (city: string) => void;
  onToggleExperience: (id: ExperienceBucketId) => void;
  onToggleCompany: (company: string) => void;
  onClearAll: () => void;
}) {
  const visibleExperiences = EXPERIENCE_BUCKETS.filter(
    (bucket) => !fresherOnly || bucket.fresher
  );

  const hasFilters =
    filters.cities.length > 0 ||
    filters.experiences.length > 0 ||
    filters.companies.length > 0;

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/35" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[86dvh] w-full max-w-[540px] flex-col rounded-t-[20px] bg-card shadow-[0_-8px_32px_rgb(0_0_0_/_0.14)] outline-none"
        >
          <div className="mx-auto mt-2.5 mb-1 h-1 w-10 shrink-0 rounded-full bg-border" />

          <div className="flex items-center justify-between px-5 pt-2 pb-3">
            <Drawer.Title className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">
              Filters
            </Drawer.Title>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close filters"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-secondary hover:text-foreground focus-visible:shadow-focus active:scale-[0.95]"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-6">
            <section className="pt-1 pb-4">
              <h3 className="mb-1.5 text-[12.5px] font-medium tracking-[-0.01em] text-muted-foreground">
                Location
              </h3>
              <div className="flex flex-col">
                {CITY_OPTIONS.map((cityOption) => (
                  <CheckboxRow
                    key={cityOption}
                    label={cityOption}
                    count={counts.cities[cityOption] ?? 0}
                    checked={filters.cities.includes(cityOption)}
                    onToggle={() => onToggleCity(cityOption)}
                  />
                ))}
              </div>
            </section>

            <section className="border-t border-border/70 py-4">
              <h3 className="mb-1.5 text-[12.5px] font-medium tracking-[-0.01em] text-muted-foreground">
                Experience
              </h3>
              <div className="flex flex-col">
                {visibleExperiences.map((bucket) => (
                  <CheckboxRow
                    key={bucket.id}
                    label={bucket.label}
                    count={counts.experiences[bucket.id] ?? 0}
                    checked={filters.experiences.includes(bucket.id)}
                    onToggle={() => onToggleExperience(bucket.id)}
                  />
                ))}
              </div>
            </section>

            {companies.length > 0 && (
              <section className="border-t border-border/70 pt-4">
                <h3 className="mb-1.5 text-[12.5px] font-medium tracking-[-0.01em] text-muted-foreground">
                  Company
                </h3>
                <div className="flex flex-col">
                  {companies.map((company) => (
                    <CheckboxRow
                      key={company}
                      label={company}
                      count={counts.companies[company] ?? 0}
                      checked={filters.companies.includes(company)}
                      onToggle={() => onToggleCompany(company)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="flex items-center gap-2.5 border-t border-border/80 bg-card px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClearAll}
              disabled={!hasFilters}
              className="h-11 flex-[0.85] cursor-pointer rounded-[11px] bg-card text-[14px] font-medium tracking-[-0.015em] text-foreground shadow-control outline-none transition-[background-color,opacity,transform] duration-150 hover:bg-secondary focus-visible:shadow-focus active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-11 flex-[1.5] cursor-pointer rounded-[11px] bg-primary text-[14px] font-medium tracking-[-0.015em] text-primary-foreground shadow-[0_0_0_1px_var(--primary)] outline-none transition-[background-color,transform] duration-150 hover:bg-primary/90 focus-visible:shadow-focus active:scale-[0.97] tabular-nums"
            >
              Show {resultCount} {resultCount === 1 ? "result" : "results"}
            </button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
