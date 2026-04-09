import SmoothScrollProvider from "@/components/landing/SmoothScrollProvider";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import QuickActions from "@/components/landing/QuickActions";
import SmartScheduling from "@/components/landing/SmartScheduling";
import UserJourney from "@/components/landing/UserJourney";
import TrustSafety from "@/components/landing/TrustSafety";
import ForPatientsAndDoctors from "@/components/landing/ForPatientsAndDoctors";
import Features from "@/components/landing/Features";
import RealBenefits from "@/components/landing/RealBenefits";
import CarePrograms from "@/components/landing/CarePrograms";
import HowItWorks from "@/components/landing/HowItWorks";
import MobileExperience from "@/components/landing/MobileExperience";
import Stats from "@/components/landing/Stats";
import Testimonials from "@/components/landing/Testimonials";
import FAQ from "@/components/landing/FAQ";
import Pricing from "@/components/landing/Pricing";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/landing/Footer";

export default function HomePage() {
  return (
    <SmoothScrollProvider>
      <Navbar />
      <main>
        {/* 1. Hero */}
        <Hero />

        {/* 2. Quick Actions — immediate next steps */}
        <QuickActions />

        {/* 3. Smart Scheduling — key differentiator */}
        <SmartScheduling />

        {/* 4. User Journey — visual flow */}
        <UserJourney />

        {/* 5. Trust & Safety */}
        <TrustSafety />

        {/* 6. For Patients & Doctors */}
        <ForPatientsAndDoctors />

        {/* 7. Full Feature Set */}
        <Features />

        {/* 8. Real Benefits (not features) */}
        <RealBenefits />

        {/* 9. Care Programs */}
        <CarePrograms />

        {/* 10. How It Works */}
        <HowItWorks />

        {/* 11. Mobile Experience */}
        <MobileExperience />

        {/* 12. Stats / Social Proof */}
        <Stats />

        {/* 13. Testimonials */}
        <Testimonials />

        {/* 14. FAQ */}
        <FAQ />

        {/* 15. Pricing */}
        <Pricing />

        {/* 16. Final CTA */}
        <FinalCTA />
      </main>
      <Footer />
    </SmoothScrollProvider>
  );
}
