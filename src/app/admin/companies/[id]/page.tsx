"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { CreditTopUpForm } from "@/components/admin/credit-top-up-form";
import { LinkMemberForm } from "@/components/admin/link-member-form";
import { LinkedMembersList } from "@/components/admin/linked-members-list";
import { RecentCorporateBookings } from "@/components/admin/recent-corporate-bookings";

export default function CompanyDetailsPage() {
  const params = useParams();
  const id = parseInt(params.id as string, 10);

  const { data: company, isLoading, refetch } = trpc.adminCompanies.getById.useQuery({ id });
  const [showTopUpForm, setShowTopUpForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);

  const activeMutation = trpc.adminCompanies.updateActive.useMutation({
    onSuccess: () => refetch(),
  });

  const unlinkMutation = trpc.adminCompanies.unlinkMember.useMutation({
    onSuccess: () => refetch(),
  });

  if (isLoading) return <p className="muted">Loading...</p>;
  if (!company) return <p className="muted">Company not found</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{company.name}</h1>
          <p className="muted text-sm">{company.contactEmail}</p>
        </div>
        <Button
          variant={company.active ? "danger" : "default"}
          size="sm"
          onClick={() => activeMutation.mutate({ id, active: !company.active })}
          disabled={activeMutation.isPending}
        >
          {company.active ? "Deactivate" : "Activate"}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="panel p-4">
          <div className="muted text-xs uppercase tracking-wide mb-2">Credit Pool Balance</div>
          <div className="text-2xl font-semibold">{company.creditPoolBalance}</div>
          <Button size="sm" className="mt-3" onClick={() => setShowTopUpForm(!showTopUpForm)}>
            Top Up
          </Button>
        </div>

        <div className="panel p-4">
          <div className="muted text-xs uppercase tracking-wide mb-2">Linked Members</div>
          <div className="text-2xl font-semibold">{company.members.length}</div>
          <Button size="sm" className="mt-3" onClick={() => setShowMemberForm(!showMemberForm)}>
            Add Member
          </Button>
        </div>
      </div>

      {showTopUpForm && (
        <CreditTopUpForm
          companyId={id}
          onSuccess={() => {
            setShowTopUpForm(false);
            refetch();
          }}
          onCancel={() => setShowTopUpForm(false)}
        />
      )}

      {showMemberForm && (
        <LinkMemberForm
          companyId={id}
          existingMemberIds={company.members.map((m) => m.id)}
          onLinked={() => {
            setShowMemberForm(false);
            refetch();
          }}
          onDone={() => setShowMemberForm(false)}
        />
      )}

      <LinkedMembersList
        members={company.members}
        onUnlink={(companyMemberId) => unlinkMutation.mutate({ companyMemberId })}
        isUnlinking={unlinkMutation.isPending}
      />

      <RecentCorporateBookings bookings={company.recentBookings} />
    </div>
  );
}
