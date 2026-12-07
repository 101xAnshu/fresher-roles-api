import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export type Job = {
  id: string;
  title: string;
  company: string;
  city: string;
  experience: string;
  posted_on: string;
  url: string;
};

export const CITIES = [
  "All",
  "Bengaluru",
  "Gurugram",
  "Hyderabad",
  "Mumbai",
  "New Delhi",
  "Pune",
  "Remote",
] as const;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  day: "numeric",
});

export function formatPostedDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dateFormatter.format(parsed);
}

export function isFresherExperience(exp: string): boolean {
  const lower = exp.toLowerCase();
  if (lower.includes("fresher") || lower.includes("intern")) {
    return true;
  }
  const nums = exp.match(/\d+(?:\.\d+)?/g);
  if (!nums) {
    return false;
  }
  return Math.min(...nums.map(Number)) <= 1;
}
