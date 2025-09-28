import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import { AccountDeletionModal } from '@/components/AccountDeletionModal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OfficialProfileHeader from '@/components/OfficialProfileHeader';
import OfficialAnnouncementsSection from '@/components/OfficialAnnouncementsSection';
import OfficialEventsSection from '@/components/OfficialEventsSection';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useContentModeration } from '@/hooks/useContentModeration';
import { ModerationDashboard } from '@/components/ModerationDashboard';
import { useRealtimeProfileUpdates } from '@/hooks/useRealtimeProfileUpdates';
import { StudentProfileEdit } from '@/components/profile/StudentProfileEdit';
import { ActivityProfileEdit } from '@/components/profile/ActivityProfileEditNew';
import { ActivityProfileView } from '@/components/profile/ActivityProfileViewNew';
import { TutorProfileEdit } from '@/components/profile/TutorProfileEdit';
import { OfficialProfileEditComponent } from '@/components/profile/OfficialProfileEditComponent';

import { Edit } from 'lucide-react';
const Profile = () => {
  const {
    user,
    loading,
    signOut
  } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const {
    events,
    loading: eventsLoading,
    fetchUserEvents
  } = useUserEvents();
  const {
    moderateText,
    moderateImage,
    moderating
  } = useContentModeration();

  // Setup realtime updates for privacy settings
  useRealtimeProfileUpdates(() => {
    fetchProfile(); // Refresh profile when privacy settings change
  });

  // Account deletion states
  const [showDeletionModal, setShowDeletionModal] = useState(false);
  const [deletionLoading, setDeletionLoading] = useState(false);
  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
      return;
    }
    if (user) {
      fetchProfile();
      fetchUserEvents(user.id);
    }
  }, [user, loading, navigate]);
  const fetchProfile = async () => {
    try {
      console.log('Fetching profile for user:', user?.id); // Debug log
      const {
        data,
        error
      } = await supabase.from('profiles').select('*').eq('user_id', user?.id).maybeSingle();
      if (error) throw error;
      
      console.log('Fetched profile data:', data); // Debug log
      console.log('Opening hours from DB:', data?.opening_hours); // Debug log
      
      if (!data) {
        // Create minimal profile if not exists
        const initialPrivacy = {
          show_full_name: true,
          show_university: true,
          show_faculty: true,
          show_enrollment_year: true,
          show_bio: true,
          show_interests: true,
          show_social_contact: false,
          show_city: true
        };
        const {
          error: insertError
        } = await supabase.from('profiles').insert({
          user_id: user?.id,
          user_type: 'student',
          display_name: (user?.user_metadata as any)?.display_name || user?.email || 'Utente',
          privacy_settings: initialPrivacy
        });
        if (insertError) {
          toast.error('Profilo non trovato. Completa la registrazione.');
          navigate('/auth?mode=register');
          setProfileLoading(false);
          return;
        }
        const {
          data: created,
          error: refetchError
        } = await supabase.from('profiles').select('*').eq('user_id', user?.id).maybeSingle();
        if (refetchError || !created) {
          toast.error('Profilo non trovato. Completa la registrazione.');
          navigate('/auth?mode=register');
          setProfileLoading(false);
          return;
        }

        // Use the newly created profile
        setProfile(created);
        setProfileLoading(false);
        return;
      }
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Errore nel caricamento del profilo');
    } finally {
      setProfileLoading(false);
    }
  };
  const handleDeleteAccount = async () => {
    try {
      setDeletionLoading(true);

      // First, ensure we have a valid session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.error('Session error:', sessionError);
        toast.error('⚠️ Sessione scaduta. Effettua nuovamente il login e riprova.');
        await signOut();
        navigate('/auth');
        return;
      }

      console.log('Attempting to delete account with session:', session.access_token ? 'token present' : 'no token');

      // Call the delete account edge function with proper headers
      const { data, error } = await supabase.functions.invoke('delete-account', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Delete response:', { data, error });

      if (error) {
        console.error('Function invocation error:', error);
        throw error;
      }

      // If we get here, deletion was successful
      await signOut();
      toast.success('✅ Account eliminato. Ci dispiace vederti andare.');
      navigate('/');
    } catch (error) {
      console.error('Error deleting account:', error);
      
      // More specific error messages
      if (error?.message?.includes('non-2xx status code')) {
        toast.error('⚠️ Errore di autenticazione. Effettua il login e riprova.');
      } else if (error?.message?.includes('Session not found')) {
        toast.error('⚠️ Sessione scaduta. Effettua nuovamente il login.');
        await signOut();
        navigate('/auth');
      } else {
        toast.error('⚠️ Non siamo riusciti a eliminare l\'account. Riprova o contatta il supporto.');
      }
    } finally {
      setDeletionLoading(false);
      setShowDeletionModal(false);
    }
  };
  if (loading || profileLoading) {
    return <div className="min-h-screen bg-gradient-subtle">
        <Navigation />
        <div className="pt-24 pb-12 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">Caricamento profilo...</div>
          </div>
        </div>
      </div>;
  }
  if (!profile) {
    return <div className="min-h-screen bg-gradient-subtle">
        <Navigation />
        <div className="pt-24 pb-12 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">Profilo non trovato</p>
              <Button onClick={() => navigate('/')}>
                Torna alla Home
              </Button>
            </div>
          </div>
        </div>
      </div>;
  }

  // Determine profile type
  const profileType = profile?.user_type;
  const isOfficialProfile = profile?.is_official && profileType === 'official';
  const isTutor = profile?.is_tutor_active || profileType === 'tutor';
  const isActivity = profileType === 'activity';
  const isStudent = profileType === 'student';

  // Official profile view
  if (isOfficialProfile && !editMode) {
    return <div className="min-h-screen bg-gradient-subtle">
        <Navigation />
        <div className="pt-24 pb-12 px-4">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Back Button */}
            <div className="mb-6">
              <BackButton showText />
            </div>

            {/* Edit Button */}
            <div className="flex justify-end">
              <Button onClick={() => navigate('/profilo-ufficiale/modifica')} className="bg-gradient-hero hover:shadow-elegant">
                <Edit className="w-4 h-4 mr-2" />
                Modifica Profilo Ufficiale
              </Button>
            </div>

            {/* Official Profile Header */}
            <OfficialProfileHeader profile={profile} />

            {/* Tabs */}
            <Tabs defaultValue="announcements" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="announcements">Comunicazioni</TabsTrigger>
                <TabsTrigger value="events">Eventi</TabsTrigger>
              </TabsList>

              <TabsContent value="announcements" className="space-y-4">
                <OfficialAnnouncementsSection profileUserId={profile.user_id} profileName={profile.display_name || profile.organization_name || 'Profilo Ufficiale'} />
              </TabsContent>

              <TabsContent value="events" className="space-y-4">
                <OfficialEventsSection events={events} loading={eventsLoading} profileName={profile.display_name || profile.organization_name || 'Profilo Ufficiale'} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>;
  } else if (isActivity && !editMode) {
    // Activity profile view with complete information
    return <div className="min-h-screen bg-gradient-subtle">
          <Navigation />
          <div className="pt-24 pb-12 px-4">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Back Button */}
              <div className="mb-6">
                <BackButton showText />
              </div>

              {/* Edit Button */}
              <div className="flex justify-end">
                <Button onClick={() => setEditMode(true)} className="bg-gradient-hero hover:shadow-elegant">
                  <Edit className="w-4 h-4 mr-2" />
                  Modifica Profilo Attività
                </Button>
              </div>

              {/* Complete Activity Profile View */}
              <ActivityProfileView profile={profile} isOwnProfile={true} />

            </div>
          </div>
        </div>;
  }

  // Render the appropriate profile edit component based on profile type
  const renderProfileEditComponent = () => {
    if (isOfficialProfile) {
      return <OfficialProfileEditComponent profile={profile} editMode={editMode} setEditMode={setEditMode} onProfileUpdate={fetchProfile} />;
    } else if (isActivity) {
      return <ActivityProfileEdit profile={profile} editMode={editMode} setEditMode={setEditMode} onProfileUpdate={fetchProfile} />;
    } else if (isTutor) {
      return <TutorProfileEdit profile={profile} editMode={editMode} setEditMode={setEditMode} onProfileUpdate={fetchProfile} />;
    } else {
      // Default to student profile
      return <StudentProfileEdit profile={profile} editMode={editMode} setEditMode={setEditMode} onProfileUpdate={fetchProfile} />;
    }
  };

  // Standard profile view - render appropriate edit component
  return <div className="min-h-screen bg-gradient-subtle">
      <Navigation />
      <div className="pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>

          {/* Profile Edit Component based on type */}
          {renderProfileEditComponent()}

          {/* Additional sections */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Moderation Dashboard for admins */}
            {profile?.can_send_global_notifications && <ModerationDashboard />}

            {/* Account Deletion */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h3 className="font-semibold text-red-900 mb-2">Zona Pericolosa</h3>
              <p className="text-sm text-red-700 mb-4">
                L'eliminazione dell'account è permanente e non può essere annullata.
              </p>
              <Button variant="destructive" size="sm" onClick={() => setShowDeletionModal(true)}>
                Elimina Account
              </Button>
            </div>
          </div>

          {/* Account Deletion Modal */}
          <AccountDeletionModal open={showDeletionModal} onClose={() => setShowDeletionModal(false)} onConfirm={handleDeleteAccount} loading={deletionLoading} />
        </div>
      </div>
    </div>;
};
export default Profile;