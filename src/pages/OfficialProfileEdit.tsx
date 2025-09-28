import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ArrowLeft, Edit, Save, X, Upload, Trash2, Plus, ExternalLink, Megaphone } from 'lucide-react';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import { Helmet } from 'react-helmet';
import { useManageOfficialAnnouncements, useMyOfficialAnnouncements } from '@/hooks/useOfficialAnnouncements';
import type { CreateAnnouncementData, UpdateAnnouncementData } from '@/hooks/useOfficialAnnouncements';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { useContentModeration } from '@/hooks/useContentModeration';

const OfficialProfileEdit = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Announcement management state
  const [showAnnouncementDialog, setShowAnnouncementDialog] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [announcementForm, setAnnouncementForm] = useState<CreateAnnouncementData>({
    title: '',
    message: '',
    announcement_type: 'general',
    image_url: '',
    link_url: '',
    link_title: '',
  });

  const { data: announcements, refetch: refetchAnnouncements } = useMyOfficialAnnouncements();
  const { createAnnouncement, updateAnnouncement, deleteAnnouncement, isCreating, isUpdating, isDeleting } = useManageOfficialAnnouncements();
  const { moderateMultipleTexts, moderateImage, moderating } = useContentModeration();

  // Load profile data
  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error loading profile:', error);
          toast.error('Errore nel caricamento del profilo');
          return;
        }

        if (!data.is_official || data.user_type !== 'official') {
          toast.error('Accesso negato. Solo i profili ufficiali possono accedere a questa pagina.');
          navigate('/profilo');
          return;
        }

        setProfile(data);
      } catch (error) {
        console.error('Error:', error);
        toast.error('Errore nel caricamento del profilo');
      } finally {
        setProfileLoading(false);
      }
    };

    if (!loading) {
      loadProfile();
    }
  }, [user, loading, navigate]);

  const handleSave = async () => {
    if (!profile || !user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: profile.display_name,
          nickname: profile.nickname,
          bio: profile.bio,
          avatar_url: profile.avatar_url,
          website: profile.website,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Profilo aggiornato con successo');
      setEditMode(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Errore durante il salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileImageUpload = (imageUrl: string) => {
    console.log('Profile image uploaded:', imageUrl);
    setProfile({ ...profile, avatar_url: imageUrl });
  };

  const handleProfileImageError = (error: string) => {
    console.error('Profile image upload error:', error);
    toast.error('Errore durante il caricamento dell\'immagine: ' + error);
  };

  const handleCreateAnnouncement = async () => {
    try {
      // Content moderation before creating announcement
      console.log('🛡️ Moderating official announcement content');
      
      const textsToModerate = [
        { content: announcementForm.title, context: 'official_announcement_title' },
        { content: announcementForm.message, context: 'official_announcement_message' }
      ];

      const moderationPassed = await moderateMultipleTexts(textsToModerate);
      if (!moderationPassed) {
        return; // Toast is shown by moderateMultipleTexts
      }

      // Moderate image if provided
      if (announcementForm.image_url?.trim()) {
        const imageApproved = await moderateImage(announcementForm.image_url, 'official_announcement_image');
        if (!imageApproved) {
          return; // Toast is shown by moderateImage
        }
      }

      console.log('✅ Announcement content approved, creating...');
      
      await createAnnouncement(announcementForm);
      setShowAnnouncementDialog(false);
      setAnnouncementForm({
        title: '',
        message: '',
        announcement_type: 'general',
        image_url: '',
        link_url: '',
        link_title: '',
      });
      refetchAnnouncements();
    } catch (error) {
      console.error('Error creating announcement:', error);
    }
  };

  const handleUpdateAnnouncement = async () => {
    if (!editingAnnouncement) return;

    try {
      // Content moderation before updating announcement
      console.log('🛡️ Moderating updated announcement content');
      
      const textsToModerate = [
        { content: announcementForm.title, context: 'official_announcement_title' },
        { content: announcementForm.message, context: 'official_announcement_message' }
      ];

      const moderationPassed = await moderateMultipleTexts(textsToModerate);
      if (!moderationPassed) {
        return; // Toast is shown by moderateMultipleTexts
      }

      // Moderate image if provided
      if (announcementForm.image_url?.trim()) {
        const imageApproved = await moderateImage(announcementForm.image_url, 'official_announcement_image');
        if (!imageApproved) {
          return; // Toast is shown by moderateImage
        }
      }

      console.log('✅ Updated announcement content approved, saving...');
      
      await updateAnnouncement({
        id: editingAnnouncement.id,
        ...announcementForm,
      });
      setShowAnnouncementDialog(false);
      setEditingAnnouncement(null);
      setAnnouncementForm({
        title: '',
        message: '',
        announcement_type: 'general',
        image_url: '',
        link_url: '',
        link_title: '',
      });
      refetchAnnouncements();
    } catch (error) {
      console.error('Error updating announcement:', error);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    try {
      await deleteAnnouncement(announcementId);
      refetchAnnouncements();
    } catch (error) {
      console.error('Error deleting announcement:', error);
    }
  };

  const openAnnouncementDialog = (announcement?: any) => {
    if (announcement) {
      setEditingAnnouncement(announcement);
      setAnnouncementForm({
        title: announcement.title,
        message: announcement.message,
        announcement_type: announcement.announcement_type,
        image_url: announcement.image_url || '',
        link_url: announcement.link_url || '',
        link_title: announcement.link_title || '',
      });
    } else {
      setEditingAnnouncement(null);
      setAnnouncementForm({
        title: '',
        message: '',
        announcement_type: 'general',
        image_url: '',
        link_url: '',
        link_title: '',
      });
    }
    setShowAnnouncementDialog(true);
  };

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-6" />
          <div className="space-y-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Profilo non trovato</h1>
            <Button onClick={() => navigate('/profilo')}>
              Torna al profilo
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Modifica Profilo Ufficiale - UniCircle</title>
        <meta name="description" content="Modifica il tuo profilo ufficiale e gestisci le comunicazioni su UniCircle" />
      </Helmet>

      <Navigation />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <BackButton />
        </div>

        <div className="space-y-8">
          {/* Profile Information */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Informazioni Profilo Ufficiale
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  Ufficiale ✅
                </Badge>
              </CardTitle>
              <Button
                variant={editMode ? "outline" : "default"}
                onClick={editMode ? () => setEditMode(false) : () => setEditMode(true)}
                className="flex items-center gap-2"
              >
                {editMode ? <X className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
                {editMode ? 'Annulla' : 'Modifica'}
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="display_name">Nome Ufficiale</Label>
                    <Input
                      id="display_name"
                      value={profile.display_name || ''}
                      onChange={(e) => setProfile({...profile, display_name: e.target.value})}
                      disabled={!editMode}
                      className={!editMode ? "bg-muted" : ""}
                    />
                  </div>

                  <div>
                    <Label htmlFor="nickname">Handle (@username)</Label>
                    <Input
                      id="nickname"
                      value={profile.nickname || ''}
                      onChange={(e) => setProfile({...profile, nickname: e.target.value})}
                      disabled={!editMode}
                      className={!editMode ? "bg-muted" : ""}
                      placeholder="es. unicircle"
                    />
                  </div>

                  <div>
                    <Label htmlFor="website">Sito Web</Label>
                    <Input
                      id="website"
                      type="url"
                      value={profile.website || ''}
                      onChange={(e) => setProfile({...profile, website: e.target.value})}
                      disabled={!editMode}
                      className={!editMode ? "bg-muted" : ""}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Logo/Avatar</Label>
                    <div className="mt-2">
                      {editMode ? (
                        <ProfileImageUpload
                          currentImageUrl={profile.avatar_url}
                          onUploadComplete={handleProfileImageUpload}
                          onUploadError={handleProfileImageError}
                          disabled={saving}
                          size="md"
                          showProgress={true}
                        />
                      ) : (
                        profile.avatar_url && (
                          <img
                            src={profile.avatar_url}
                            alt="Avatar"
                            className="w-16 h-16 rounded-full object-cover border-2 border-primary/20"
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="bio">Bio Ufficiale</Label>
                <Textarea
                  id="bio"
                  value={profile.bio || ''}
                  onChange={(e) => setProfile({...profile, bio: e.target.value})}
                  disabled={!editMode}
                  className={!editMode ? "bg-muted" : ""}
                  placeholder="Descrivi il tuo profilo ufficiale..."
                  rows={4}
                />
              </div>

              {editMode && (
                <div className="flex gap-2 pt-4">
                  <Button 
                    onClick={handleSave} 
                    disabled={saving}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Salvando...' : 'Salva Modifiche'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Announcements Management */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-primary" />
                Gestione Comunicazioni Ufficiali
              </CardTitle>
              <Button onClick={() => openAnnouncementDialog()} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Nuova Comunicazione
              </Button>
            </CardHeader>
            <CardContent>
              {announcements && announcements.length > 0 ? (
                <div className="space-y-4">
                  {announcements.map((announcement) => (
                    <div key={announcement.id} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground mb-1">
                            {announcement.title}
                          </h3>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {announcement.message}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Badge variant="outline" className="bg-primary/10 text-primary">
                            Ufficiale
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAnnouncementDialog(announcement)}
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Elimina Comunicazione</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Sei sicuro di voler eliminare questa comunicazione? Questa azione non può essere annullata.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annulla</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteAnnouncement(announcement.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Elimina
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Megaphone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Non hai ancora creato comunicazioni ufficiali</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => openAnnouncementDialog()}
                  >
                    Crea la prima comunicazione
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Announcement Dialog */}
        <Dialog open={showAnnouncementDialog} onOpenChange={setShowAnnouncementDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingAnnouncement ? 'Modifica Comunicazione' : 'Nuova Comunicazione Ufficiale'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="announcement-title">Titolo</Label>
                <Input
                  id="announcement-title"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({...announcementForm, title: e.target.value})}
                  placeholder="Inserisci il titolo della comunicazione"
                />
              </div>

              <div>
                <Label htmlFor="announcement-message">Messaggio</Label>
                <Textarea
                  id="announcement-message"
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm({...announcementForm, message: e.target.value})}
                  placeholder="Scrivi il contenuto della comunicazione..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="announcement-link">Link (opzionale)</Label>
                <Input
                  id="announcement-link"
                  type="url"
                  value={announcementForm.link_url}
                  onChange={(e) => setAnnouncementForm({...announcementForm, link_url: e.target.value})}
                  placeholder="https://..."
                />
              </div>

              <div>
                <Label htmlFor="announcement-link-title">Testo del Link (opzionale)</Label>
                <Input
                  id="announcement-link-title"
                  value={announcementForm.link_title}
                  onChange={(e) => setAnnouncementForm({...announcementForm, link_title: e.target.value})}
                  placeholder="es. Leggi di più"
                />
              </div>

              <div>
                <Label htmlFor="announcement-image">URL Immagine (opzionale)</Label>
                <Input
                  id="announcement-image"
                  type="url"
                  value={announcementForm.image_url}
                  onChange={(e) => setAnnouncementForm({...announcementForm, image_url: e.target.value})}
                  placeholder="https://..."
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={editingAnnouncement ? handleUpdateAnnouncement : handleCreateAnnouncement}
                  disabled={isCreating || isUpdating || moderating || !announcementForm.title || !announcementForm.message}
                  className="flex-1"
                >
                  {moderating ? 'Verifica contenuto...' : isCreating || isUpdating ? 'Salvando...' : (editingAnnouncement ? 'Aggiorna' : 'Pubblica')}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowAnnouncementDialog(false)}
                >
                  Annulla
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default OfficialProfileEdit;