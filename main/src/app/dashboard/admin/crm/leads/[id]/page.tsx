"use client";

import { LeadDetail } from "@/components/dashboard/admin/crm/LeadDetail";
import { useRouter } from "next/navigation";
import { use } from "react";

export default function AdminCrmLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 pt-6 pb-20">
        <LeadDetail leadId={id} onClose={() => router.push("/dashboard/admin/crm/leads")} inline />
      </div>
    </div>
  );
}
