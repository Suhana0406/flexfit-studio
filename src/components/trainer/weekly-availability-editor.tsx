"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** "HH:MM" (24h) time inputs are valid only when start is strictly before
 * end - covers both a reversed range (4:00 PM - 3:00 PM) and a zero-length
 * range (8:00 AM - 8:00 AM). */
function isValidTimeRange(start: string, end: string) {
  return start < end;
}

/** Lets a trainer view and edit their recurring weekly availability. */
export function WeeklyAvailabilityEditor() {
  const utils = trpc.useUtils();
  const { data: availability, isLoading } = trpc.trainers.availability.useQuery();

  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const setAvailability = trpc.trainers.setAvailability.useMutation({
    onSuccess: async () => {
      await utils.trainers.availability.invalidate();
      setEditingDay(null);
      setStartTime("");
      setEndTime("");
      setValidationError(null);
    },
  });

  const removeAvailability = trpc.trainers.removeAvailability.useMutation({
    onSuccess: async () => {
      await utils.trainers.availability.invalidate();
    },
  });

  const handleEditDay = (day: number) => {
    const existing = availability?.find((a) => a.dayOfWeek === day);
    setEditingDay(day);
    setStartTime(existing?.startTime || "");
    setEndTime(existing?.endTime || "");
    setValidationError(null);
  };

  const handleSave = () => {
    if (editingDay === null || !startTime || !endTime) return;
    if (!isValidTimeRange(startTime, endTime)) {
      setValidationError("The values inserted are invalid");
      return;
    }
    setValidationError(null);
    setAvailability.mutate({ dayOfWeek: editingDay, startTime, endTime });
  };

  const handleRemove = (day: number) => {
    removeAvailability.mutate({ dayOfWeek: day });
  };

  if (isLoading) {
    return (
      <section className="space-y-3">
        <h2 className="font-medium">Weekly Availability</h2>
        <p className="muted text-sm">Loading...</p>
      </section>
    );
  }

  const availabilityMap = new Map(availability?.map((a) => [a.dayOfWeek, a]) || []);

  return (
    <section className="space-y-3">
      <h2 className="font-medium">Weekly Availability</h2>

      {(validationError || setAvailability.error) && (
        <p className="panel p-3 text-sm" style={{ color: "#f87171" }}>
          {validationError ?? setAvailability.error?.message}
        </p>
      )}

      <div className="space-y-2">
        {DAYS.map((day, idx) => {
          const avail = availabilityMap.get(idx);
          const isEditing = editingDay === idx;

          return (
            <div key={idx} className="panel p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-medium">{day}</div>
                  {avail && !isEditing && (
                    <div className="muted mt-1 text-sm">
                      {avail.startTime} - {avail.endTime}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="ml-4 flex gap-2">
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => {
                        setStartTime(e.target.value);
                        setValidationError(null);
                      }}
                      className="input w-auto"
                    />
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => {
                        setEndTime(e.target.value);
                        setValidationError(null);
                      }}
                      className="input w-auto"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleSave}
                      disabled={setAvailability.isPending || !startTime || !endTime}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingDay(null);
                        setValidationError(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="ml-4 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleEditDay(idx)}>
                      {avail ? "Edit" : "Add"}
                    </Button>
                    {avail && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemove(idx)}
                        disabled={removeAvailability.isPending}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
