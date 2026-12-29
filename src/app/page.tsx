import HeroCarousel from "@/components/automotive/HeroCarousel";
import CompanyIntro from "@/components/automotive/CompanyIntro";
import VisionMission from "@/components/automotive/VisionMission";
import ServicesStack from "@/components/automotive/ServicesStack";
import WheelSection from "@/components/automotive/WheelSection";
import HorizontalGallery from "@/components/automotive/HorizontalGallery";
import ProcessSection from "@/components/automotive/ProcessSection";
import WhyEvay from "@/components/automotive/WhyEvay";
import ProfileCTA from "@/components/automotive/ProfileCTA";
import CarMatch from "@/components/automotive/CarMatch";
import Partners from "@/components/automotive/Partners";
import Testimonials from "@/components/automotive/Testimonials";
import FaqSection from "@/components/automotive/FaqSection";

export default function HomePage() {
  return (
    <>
      <HeroCarousel />
      <CompanyIntro />
      <VisionMission />
      <ServicesStack />
      <WheelSection />
      <HorizontalGallery />
      <ProcessSection />
      <WhyEvay />
      <CarMatch />
      <Partners />
      <Testimonials />
      <ProfileCTA />
      <FaqSection />
    </>
  );
}
