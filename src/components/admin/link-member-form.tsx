"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

interface LinkMemberFormProps {
  companyId: number;
  existingMemberIds: number[];
  onLinked: () => void;
  onDone: () => void;
}

/** Search-and-link form for adding a member to a company. Used from the company detail page. */
export function LinkMemberForm({ companyId, existingMemberIds, onLinked, onDone }: LinkMemberFormProps) {
  const [query, setQuery] = useState("");

  const { data: results } = trpc.members.search.useQuery(
    { q: query },
    { enabled: query.length > 2 },
  );

  const link = trpc.adminCompanies.linkMember.useMutation({
    onSuccess: () => {
      setQuery("");
      onLinked();
    },
  });

  const candidates = (results ?? []).filter((user) => !existingMemberIds.includes(user.id));

  return (
    <div className="panel p-4 space-y-3">
      <div>
        <label className="block text-sm font-medium mb-2">Search Members</label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input"
          placeholder="Search by name or email (3+ chars)"
          disabled={link.isPending}
        />
      </div>

      {candidates.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {candidates.map((user) => (
            <div key={user.id} className="flex items-center justify-between p-2 border rounded border-border">
              <div className="flex-1">
                <div className="font-medium text-sm">{user.name}</div>
                <div className="text-xs muted">{user.email}</div>
              </div>
              <Button
                size="sm"
                onClick={() => link.mutate({ companyId, userId: user.id })}
                disabled={link.isPending}
              >
                Add
              </Button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setQuery("");
          onDone();
        }}
        disabled={link.isPending}
      >
        Done
      </Button>
    </div>
  );
}
