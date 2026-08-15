"use client";

import { trpc } from "@/lib/trpc";
import { UpcomingClassesPanel } from "@/components/trainer/upcoming-classes-panel";
import { WeeklyAvailabilityEditor } from "@/components/trainer/weekly-availability-editor";

export default function TrainerSchedulePage() {
  const { data: user, isLoading } = trpc.auth.me.useQuery();

  if (isLoading) return <p className="muted">Loading...</p>;
  if (user?.role !== "trainer") {
    return <p className="muted">Access denied. Trainers only.</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Trainer Schedule</h1>
        <p className="muted mt-1 text-sm">Manage your availability and upcoming classes</p>
      </div>

      <UpcomingClassesPanel />
      <WeeklyAvailabilityEditor />
    </div>
  );
}
