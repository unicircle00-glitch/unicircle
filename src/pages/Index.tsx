import Navigation from "@/components/ui/navigation";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import EventsPreview from "@/components/EventsPreview";
import UniCircleEventsSection from "@/components/UniCircleEventsSection";
import OfficialAnnouncementsSection from "@/components/OfficialAnnouncementsSection";
import UserTypesSection from "@/components/UserTypesSection";
import CTASection from "@/components/CTASection";
import CookieBanner from "@/components/CookieBanner";
import RealtimeStatusIndicator from "@/components/RealtimeStatusIndicator";
import { useEventApprovalNotifications } from "@/hooks/useEventApprovalNotifications";
import { useGlobalSync } from "@/hooks/useRealtimeSync";
const Index = () => {
  // Set up event approval notifications
  useEventApprovalNotifications();

  // Attiva sincronizzazione real-time globale per tutto il sito
  useGlobalSync();
  return <div className="min-h-screen">
      <Navigation />
      {/* Indicatore stato sincronizzazione - visibile solo in sviluppo */}
      
      <HeroSection />
      <FeaturesSection />
      <OfficialAnnouncementsSection 
        profileUserId="027cf820-5bff-4c0b-976f-1fc86013c379" 
        profileName="UniCircle" 
      />
      <UniCircleEventsSection />
      <EventsPreview />
      <UserTypesSection />
      <CTASection />
      <CookieBanner />
    </div>;
};
export default Index;