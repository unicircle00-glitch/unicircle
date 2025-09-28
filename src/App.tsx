import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { useEventApprovalNotifications } from '@/hooks/useEventApprovalNotifications';
import ErrorBoundary from "@/components/ErrorBoundary";
import { lazy, Suspense } from "react";

// Critical routes loaded immediately
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import PublicProfile from "./pages/PublicProfile";
import Footer from "@/components/Footer";

// Lazy load non-critical routes
const Events = lazy(() => import("./pages/Events"));
const EventDetails = lazy(() => import("./pages/EventDetails"));
const EditEvent = lazy(() => import("./pages/EditEvent"));
const Network = lazy(() => import("./pages/Network"));
const Activities = lazy(() => import("./pages/Activities"));
const Tutors = lazy(() => import("./pages/Tutors"));
const Profile = lazy(() => import("./pages/Profile"));
const CreateEvent = lazy(() => import("./pages/CreateEvent"));
const Bookings = lazy(() => import("./pages/Bookings"));
const Conversations = lazy(() => import("./pages/Conversations"));
const Chat = lazy(() => import("./pages/Chat"));
const GroupChat = lazy(() => import("./pages/GroupChat"));
const Contacts = lazy(() => import("./pages/Contacts"));
const FollowedActivities = lazy(() => import("./pages/FollowedActivities"));
const StudyGroups = lazy(() => import("./pages/StudyGroups"));
const FindFriends = lazy(() => import("./pages/FindFriends"));
const BusinessActivities = lazy(() => import("./pages/BusinessActivities"));
const Advertising = lazy(() => import("./pages/Advertising"));
const GuideActivities = lazy(() => import("./pages/GuideActivities"));
const FAQ = lazy(() => import("./pages/FAQ"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const ContactSupport = lazy(() => import("./pages/ContactSupport"));
const OrganizerDashboard = lazy(() => import("./pages/OrganizerDashboard"));
const MyEvents = lazy(() => import("./pages/MyEvents"));
const Friends = lazy(() => import("./pages/Friends"));
const TestMessaging = lazy(() => import("./pages/TestMessaging"));
const OfficialProfiles = lazy(() => import("./pages/OfficialProfiles"));
const OfficialProfileEdit = lazy(() => import("./pages/OfficialProfileEdit"));
const AnnouncementDetail = lazy(() => import("./pages/AnnouncementDetail"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Verify = lazy(() => import("./pages/Verify"));
const TestModeration = lazy(() => import("./pages/TestModeration"));
const Feedback = lazy(() => import("./pages/Feedback"));

const queryClient = new QueryClient();

// Component to handle notifications inside AuthProvider context
const NotificationHandler = () => {
  // Enable notifications globally
  useEventApprovalNotifications();
  return null;
};

const App = () => {
  console.log('🎯 App component rendering...');
  
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <NotificationHandler />
          <TooltipProvider>
            <Toaster />
            <Sonner />
          <BrowserRouter 
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true
            }}
          >
          <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/eventi" element={<Events />} />
              <Route path="/evento/:id" element={<EventDetails />} />
              <Route path="/evento/:id/modifica" element={<EditEvent />} />
              <Route path="/network" element={<Network />} />
              <Route path="/profilo-utente/:userId" element={<PublicProfile />} />
              <Route path="/attivita" element={<Activities />} />
              <Route path="/tutor" element={<Tutors />} />
              <Route path="/prenotazioni" element={<Bookings />} />
              <Route path="/conversazioni" element={<Conversations />} />
              <Route path="/chat/:conversationId" element={<Chat />} />
              <Route path="/chat/group/:conversationId" element={<GroupChat />} />
              <Route path="/contatti" element={<Contacts />} />
              <Route path="/attivita-seguite" element={<FollowedActivities />} />
              <Route path="/gruppi-studio" element={<StudyGroups />} />
              <Route path="/trova-amici" element={<FindFriends />} />
              <Route path="/attivita-partner" element={<BusinessActivities />} />
              <Route path="/pubblicita" element={<Advertising />} />
              <Route path="/guida-attivita" element={<GuideActivities />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/termini-servizio" element={<TermsOfService />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/contatti-supporto" element={<ContactSupport />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify" element={<Verify />} />
              
              <Route path="/profilo" element={<Profile />} />
              <Route path="/crea-evento" element={<CreateEvent />} />
              <Route path="/i-miei-eventi" element={<MyEvents />} />
              <Route path="/amici" element={<Friends />} />
              <Route path="/profili-ufficiali" element={<OfficialProfiles />} />
              <Route path="/profilo-ufficiale/modifica" element={<OfficialProfileEdit />} />
              <Route path="/profili-ufficiali/:profileId/comunicazioni/:announcementId" element={<AnnouncementDetail />} />
              <Route path="/test-messaging" element={<TestMessaging />} />
               <Route path="/test-moderation" element={<TestModeration />} />
               <Route path="/feedback" element={<Feedback />} />
               {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <Footer />
        </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ErrorBoundary>
  </QueryClientProvider>
  );
};

export default App;
