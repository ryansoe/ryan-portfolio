import HeroSection from "@/components/HeroSection";
import WorkSection from "@/components/WorkSection";
import ProjectSection from "@/components/ProjectSection";
import WritingsSection from "@/components/WritingsSection";
import Footer from "@/components/Footer";
import MarginClock from "@/components/MarginClock";

export default function Home() {
  return (
    <div className="max-w-[1920px] mx-auto">
      <HeroSection />
      <WorkSection />
      <ProjectSection />
      <WritingsSection />
      <Footer />
      <MarginClock />
    </div>
  );
}
