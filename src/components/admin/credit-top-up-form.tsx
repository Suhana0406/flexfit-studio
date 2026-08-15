"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

interface CreditTopUpFormProps {
  companyId: number;
  onSuccess: () => void;
  onCancel: () => void;
}

/** Form for adding credits to a company's pool. Used from the company detail page. */
export function CreditTopUpForm({ companyId, onSuccess, onCancel }: CreditTopUpFormProps) {
  const [amount, setAmount] = useState("");

  const topUp = trpc.adminCompanies.topUp.useMutation({
    onSuccess: () => {
      setAmount("");
      onSuccess();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(amount, 10);
    if (parsed > 0) {
      topUp.mutate({ id: companyId, amount: parsed });
    }
  };

  return (
    <div className="panel p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium mb-2">Top Up Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
            placeholder="Number of credits"
            disabled={topUp.isPending}
            min="1"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={topUp.isPending || !amount}>
            {topUp.isPending ? "Processing..." : "Top Up"}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={topUp.isPending}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
