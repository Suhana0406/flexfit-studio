"use client";

import { Button } from "@/components/ui/button";
import type { RouterOutputs } from "@/lib/trpc";

type CompanyDetails = RouterOutputs["adminCompanies"]["getById"];
type CompanyMember = CompanyDetails["members"][number];

interface LinkedMembersListProps {
  members: CompanyMember[];
  onUnlink: (companyMemberId: number) => void;
  isUnlinking: boolean;
}

/** Read-only list of a company's linked members, each with a Remove action. */
export function LinkedMembersList({ members, onUnlink, isUnlinking }: LinkedMembersListProps) {
  return (
    <div className="space-y-3">
      <h2 className="font-medium">Linked Members ({members.length})</h2>
      {members.length > 0 ? (
        <div className="panel divide-y divide-border">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-4 p-3">
              <div className="flex-1">
                <div className="font-medium text-sm">{member.name}</div>
                <div className="text-xs muted">{member.email}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600"
                onClick={() => onUnlink(member.companyMemberId)}
                disabled={isUnlinking}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel p-4 text-center muted">No members linked yet</div>
      )}
    </div>
  );
}
