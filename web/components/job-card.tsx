"use client";

import { ArrowUpRight, Check, Copy } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { INSTANT, SWAP, SwapIcon } from "@/lib/motion";
import { cn, formatPostedDate, isFresherExperience, type Job } from "@/lib/utils";

const COPIED_MS = 1600;
const STAGGER_CAP = 10;

export function JobCard({
  job,
  index,
  showFresherDot,
}: {
  job: Job;
  index: number;
  showFresherDot: boolean;
}) {
  const reduced = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = () => {
    navigator.clipboard?.writeText(job.url).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  };

  const shouldAnimate = !reduced && index < STAGGER_CAP;
  const fresher = isFresherExperience(job.experience);

  return (
    <motion.article
      initial={shouldAnimate ? { opacity: 0, y: 4, filter: "blur(4px)" } : false}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={
        shouldAnimate
          ? { ...SWAP, delay: Math.min(index * 0.025, 0.2) }
          : INSTANT
      }
      className={cn(
        "group relative flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card",
        "transition-[box-shadow] duration-150 ease-[var(--ease-out-expo)] hover:shadow-card-hover"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block max-w-full rounded-sm text-[15px] leading-[1.35] font-semibold tracking-[-0.02em] text-foreground outline-none transition-colors duration-150 hover:text-foreground/75 focus-visible:shadow-focus"
          >
            {job.title}
          </a>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13.5px] leading-[1.35] tracking-[-0.015em]">
            <span className="font-medium text-foreground/80">{job.company}</span>
            <span aria-hidden className="text-subtle">
              ·
            </span>
            <span className="text-muted-foreground">{job.city}</span>
          </div>
        </div>

        <time
          dateTime={job.posted_on}
          title={`Posted ${job.posted_on}`}
          className="shrink-0 pt-0.5 font-mono text-[12px] leading-none text-subtle tabular-nums"
        >
          {formatPostedDate(job.posted_on)}
        </time>
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-secondary px-2.5 py-1 text-[12px] leading-none font-medium tracking-[-0.01em] text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0_/_0.05)]">
            {showFresherDot && fresher && (
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-success"
                title="Fresher eligible"
              />
            )}
            {job.experience}
          </span>
          <span className="hidden font-mono text-[11.5px] text-subtle/80 tabular-nums sm:inline">
            {job.id}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Link copied" : `Copy link for ${job.title}`}
            title={copied ? "Copied" : "Copy link"}
            className={cn(
              "flex size-8 cursor-pointer items-center justify-center rounded-[9px] text-muted-foreground outline-none",
              "transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-expo)]",
              "hover:bg-secondary hover:text-foreground focus-visible:shadow-focus active:scale-[0.96]",
              copied && "text-foreground"
            )}
          >
            <SwapIcon
              on={copied}
              off={<Copy className="size-3.5" />}
              onIcon={<Check className="size-3.5" />}
            />
          </button>

          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-[9px] bg-secondary px-3 text-[13px] font-medium tracking-[-0.015em] text-foreground shadow-ring outline-none",
              "transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out-expo)]",
              "hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_0_1px_var(--primary)]",
              "focus-visible:shadow-focus active:scale-[0.96]"
            )}
          >
            Apply
            <ArrowUpRight className="size-3.5 opacity-75" />
          </a>
        </div>
      </div>
    </motion.article>
  );
}

export function JobCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-[112px] flex-col justify-between rounded-2xl bg-card p-4 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-3.5 w-32 animate-pulse rounded-md bg-muted/80" />
        </div>
        <div className="h-3.5 w-12 animate-pulse rounded-md bg-muted/80" />
      </div>
      <div className="flex items-center justify-between">
        <div className="h-6 w-20 animate-pulse rounded-[8px] bg-muted/80" />
        <div className="h-8 w-16 animate-pulse rounded-[9px] bg-muted/80" />
      </div>
    </div>
  );
}
