import { Suspense } from "react";

import JobFeed from "@/components/job-feed";
import { JobCardSkeleton } from "@/components/job-card";

function FeedFallback() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[760px] flex-col gap-2.5 px-4 pt-10 sm:px-6">
      {Array.from({ length: 5 }).map((_, i) => (
        <JobCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<FeedFallback />}>
      <JobFeed />
    </Suspense>
  );
}
