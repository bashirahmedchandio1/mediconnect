import { getDoctorEarnings } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import EarningsSummary from "@/components/dashboard/doctor/EarningsSummary";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Earnings | MediConnect",
  description: "Track your consultation revenue and payout history.",
};

export default async function DoctorEarningsPage() {
  const earningsData = await getDoctorEarnings();

  return (
    <div className="w-full h-full overflow-y-auto pb-20">
      <DashboardHeader 
        title="Revenue & Earnings"
        subtitle="Track your consultation income and manage your financial summary."
      />
      
      <div className="p-6 max-w-5xl mx-auto">
        <EarningsSummary data={earningsData} />
      </div>
    </div>
  );
}
