import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navigation from "@/components/ui/navigation";
import BackButton from "@/components/BackButton";
import { useAuth } from "@/hooks/useAuth";
import { useMyEvents } from "@/hooks/useMyEvents";
import { CreatedEventsTab } from "@/components/MyEvents/CreatedEventsTab";
import { ParticipatingEventsTab } from "@/components/MyEvents/ParticipatingEventsTab";
import { HostingRequestsTab } from "@/components/MyEvents/HostingRequestsTab";
import { ArchivedEventsTab } from "@/components/MyEvents/ArchivedEventsTab";
import { CalendarDays, Users, Building, Crown, History, GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const MyEvents = () => {
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  
  const {
    loading,
    createdEvents,
    participatingEvents,
    tutorEvents,
    activityEvents,
    hostingRequests,
    officialEvents,
    archivedEvents,
    refetch
  } = useMyEvents();

  // Fetch user profile to determine user type
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_type, roles, is_official, can_send_global_notifications, is_tutor_active')
          .eq('user_id', user.id)
          .single();

        if (error) throw error;
        setUserProfile(data);
      } catch (error) {
        console.error('Error fetching user profile:', error);
      } finally {
        setProfileLoading(false);
      }
    };

    fetchUserProfile();
  }, [user]);

  if (!user || profileLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isStudent = userProfile?.user_type === 'student';
  const isTutor = userProfile?.is_tutor_active === true || userProfile?.roles?.includes('tutor');
  const isActivity = userProfile?.user_type === 'activity';
  const isOfficial = userProfile?.is_official === true && userProfile?.user_type === 'official';

  // Determine available tabs based on user type
  const getTabs = () => {
    const tabs = [];

    // All users can create events and participate
            tabs.push(
              {
                id: 'created',
                label: 'Eventi Attivi',
                icon: CalendarDays,
                count: createdEvents.filter(e => e.computed_status !== 'archived').length,
                component: <CreatedEventsTab />
              },
              {
                id: 'participating',
                label: 'Partecipazioni',
                icon: Users,
                count: participatingEvents.filter(e => e.computed_status !== 'archived').length,
                component: <ParticipatingEventsTab />
              }
            );

    // Tutors get additional tab for tutor events
    if (isTutor) {
      tabs.push({
        id: 'tutor',
        label: 'Come Tutor',
        icon: GraduationCap,
        count: tutorEvents.length,
        component: <div>Tutor events coming soon</div> // TODO: Implement TutorEventsTab
      });
    }

    // Activities get hosting requests
    if (isActivity) {
            tabs.push({
              id: 'hosting',
              label: 'Richieste Hosting',
              icon: Building,
              count: hostingRequests.filter(e => e.computed_status !== 'archived').length,
              component: <HostingRequestsTab />
            });
    }

    // Official profiles get official events management
    if (isOfficial) {
      tabs.push({
        id: 'official',
        label: 'Eventi Ufficiali',
        icon: Crown,
        count: officialEvents.length,
        component: <div>Official events coming soon</div> // TODO: Implement OfficialEventsTab
      });
    }

    // All users get history tab
    tabs.push({
      id: 'history',
      label: 'Storico',
      icon: History,
      count: archivedEvents.length,
      component: (
        <ArchivedEventsTab
          createdEvents={createdEvents}
          participatingEvents={participatingEvents}
          hostingRequests={hostingRequests}
          loading={loading}
          onRefetch={refetch}
        />
      )
    });

    return tabs;
  };

  const tabs = getTabs();
  const defaultTab = isActivity ? 'hosting' : 'created';

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Header */}
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold">
              I Miei Eventi
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Gestisci tutti i tuoi eventi e partecipazioni in un unico posto, con aggiornamenti in tempo reale.
            </p>
            
            {/* User Type Indicator */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {isStudent && (
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  👨‍🎓 Studente
                </Badge>
              )}
              {isTutor && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  🎓 Tutor
                </Badge>
              )}
              {isActivity && (
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  🏢 Attività
                </Badge>
              )}
              {isOfficial && (
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                  👑 Profilo Ufficiale
                </Badge>
              )}
            </div>
          </div>

          {/* Events Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4 text-center">
                <CalendarDays className="h-8 w-8 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">{createdEvents.length}</div>
                <div className="text-sm text-muted-foreground">Eventi Creati</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold">{participatingEvents.length}</div>
                <div className="text-sm text-muted-foreground">Partecipazioni</div>
              </CardContent>
            </Card>
            
            {isActivity && (
              <Card>
                <CardContent className="p-4 text-center">
                  <Building className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                  <div className="text-2xl font-bold">{hostingRequests.filter(e => e.hosting_request_status === 'pending').length}</div>
                  <div className="text-sm text-muted-foreground">Richieste Pending</div>
                </CardContent>
              </Card>
            )}
            
            {isOfficial && (
              <Card>
                <CardContent className="p-4 text-center">
                  <Crown className="h-8 w-8 mx-auto mb-2 text-yellow-600" />
                  <div className="text-2xl font-bold">{officialEvents.length}</div>
                  <div className="text-sm text-muted-foreground">Eventi Ufficiali</div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Tabs */}
          <Tabs defaultValue={defaultTab} className="w-full">
            <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
              {tabs.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
                  <tab.icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.count > 0 && (
                    <Badge variant="secondary" className="ml-1 text-xs">
                      {tab.count}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>

            {tabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="mt-8">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <tab.icon className="w-5 h-5" />
                      {tab.label}
                      {tab.count > 0 && (
                        <Badge variant="secondary">{tab.count}</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {tab.component}
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default MyEvents;