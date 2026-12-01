import { ListSkeleton } from "@/components/admin/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-40 animate-pulse rounded bg-surface-2" />
      <ListSkeleton />
    </div>
  );
}
