import CRMOverview from "@/components/dashboard/admin/crm/CRMOverview";
import { getCRMStats } from "@/app/dashboard/admin/_actions";

export const dynamic = "force-dynamic";

export default async function AdminCRMPage() {
  const stats = await getCRMStats();

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-2 text-blue-600">
        <h1 className="text-2xl font-bold text-gray-900">CRM & Sales</h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage prospective leads, track conversions, and monitor revenue pipeline.
        </p>
      </div>

      <CRMOverview initialStats={stats} />
    </div>
  );
}
