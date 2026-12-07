import type { Job } from "@/lib/utils";

export const CITY_OPTIONS = [
  "Bengaluru",
  "Gurugram",
  "Hyderabad",
  "Mumbai",
  "New Delhi",
  "Pune",
  "Remote",
] as const;

export const EXPERIENCE_BUCKETS = [
  {
    id: "intern",
    label: "Internship",
    chipLabel: "Intern",
    fresher: true,
    match: (exp: string) => exp.toLowerCase().includes("intern"),
  },
  {
    id: "0-1",
    label: "Fresher, 0-1 yr",
    chipLabel: "0-1 yr",
    fresher: true,
    match: (exp: string) => {
      const lower = exp.toLowerCase();
      return (
        lower === "fresher" ||
        lower === "freshers welcome" ||
        lower === "0-1 years" ||
        lower === "0 to 1 year"
      );
    },
  },
  {
    id: "0-2",
    label: "0-2 yrs",
    chipLabel: "0-2 yrs",
    fresher: true,
    match: (exp: string) => exp.toLowerCase() === "0-2 yrs",
  },
  {
    id: "1-3",
    label: "1-3 yrs",
    chipLabel: "1-3 yrs",
    fresher: true,
    match: (exp: string) => exp.toLowerCase() === "1-3 years",
  },
  {
    id: "2+",
    label: "2+ yrs",
    chipLabel: "2+ yrs",
    fresher: false,
    match: (exp: string) => {
      const lower = exp.toLowerCase();
      return lower === "2+ years" || lower === "3-5 years" || lower === "5+ years";
    },
  },
] as const;

export type ExperienceBucketId = (typeof EXPERIENCE_BUCKETS)[number]["id"];

export type FilterState = {
  cities: string[];
  experiences: ExperienceBucketId[];
  companies: string[];
};

export function matchesExperience(job: Job, selected: ExperienceBucketId[]): boolean {
  if (selected.length === 0) return true;
  return selected.some((id) => {
    const bucket = EXPERIENCE_BUCKETS.find((b) => b.id === id);
    return bucket ? bucket.match(job.experience) : false;
  });
}

export function applyFacetFilters(jobs: Job[], filters: FilterState): Job[] {
  return jobs.filter((job) => {
    if (filters.cities.length > 0 && !filters.cities.includes(job.city)) {
      return false;
    }
    if (!matchesExperience(job, filters.experiences)) {
      return false;
    }
    if (filters.companies.length > 0 && !filters.companies.includes(job.company)) {
      return false;
    }
    return true;
  });
}

export function experienceChipLabel(id: ExperienceBucketId): string {
  return EXPERIENCE_BUCKETS.find((b) => b.id === id)?.chipLabel ?? id;
}
