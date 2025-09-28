import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Edit, Save, Plus, ExternalLink } from 'lucide-react';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface OfficialProfileEditComponentProps {
  profile: any;
  editMode: boolean;
  setEditMode: (mode: boolean) => void;
  onProfileUpdate: () => void;
}

export const OfficialProfileEditComponent = ({ profile, editMode, setEditMode, onProfileUpdate }: OfficialProfileEditComponentProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  // Form fields
  const [displayName, setDisplayName] = useState('');
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  
  // Official links
  const [officialLinks, setOfficialLinks] = useState<any>({});
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  // Initialize form data
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || '');
      setNickname(profile.nickname || '');
      setBio(profile.bio || '');
      setWebsite(profile.website || '');
      setAvatarUrl(profile.avatar_url || '');
      setCoverImageUrl(profile.cover_image_url || '');
      
      // Parse social links as official links
      if (profile.social_links) {
        try {
          const links = typeof profile.social_links === 'string' 
            ? JSON.parse(profile.social_links) 
            : profile.social_links;
          setOfficialLinks(links);
        } catch (e) {
          console.error('Error parsing official links:', e);
        }
      }
    }
  }, [profile]);

  const addOfficialLink = () => {
    if (newLinkName.trim() && newLinkUrl.trim()) {
      setOfficialLinks({
        ...officialLinks,
        [newLinkName.toLowerCase().replace(/\s+/g, '_')]: {
          name: newLinkName,
          url: newLinkUrl
        }
      });
      setNewLinkName('');
      setNewLinkUrl('');
    }
  };

  const removeOfficialLink = (linkKey: string) => {
    const updated = { ...officialLinks };
    delete updated[linkKey];
    setOfficialLinks(updated);
  };

  const handleSave = async () => {
    if (!user) return;

    // Validation
    if (!displayName || !nickname) {
      toast.error('Nome ufficiale e handle sono obbligatori');
      return;
    }

    setSaving(true);
    try {
      const updateData = {
        display_name: displayName,
        nickname: nickname,
        bio: bio,
        website: website,
        avatar_url: avatarUrl,
        cover_image_url: coverImageUrl,
        social_links: JSON.stringify(officialLinks),
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Profilo ufficiale aggiornato con successo!');
      setEditMode(false);
      onProfileUpdate();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Errore nell\'aggiornamento del profilo');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileImageUpload = (imageUrl: string) => {
    setAvatarUrl(imageUrl);
  };

  const handleCoverImageUpload = (imageUrl: string) => {
    setCoverImageUrl(imageUrl);
  };

  const handleProfileImageError = (error: string) => {
    toast.error('Errore durante il caricamento dell\'immagine: ' + error);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          Profilo Ufficiale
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
            {/* Nome pagina ufficiale */}
            <div>
              <Label htmlFor="displayName">Nome pagina ufficiale *</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="Es. UniCircle Official"
              />
            </div>

            {/* Handle */}
            <div>
              <Label htmlFor="nickname">Handle (@username) *</Label>
              <Input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="es. unicircle"
              />
            </div>

            {/* Sito web */}
            <div>
              <Label htmlFor="website">Sito Web Ufficiale</Label>
              <Input
                id="website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="https://www.unicircle.it"
              />
            </div>
          </div>

          <div className="space-y-4">
            {/* Logo */}
            <div>
              <Label>Logo *</Label>
              <div className="mt-2">
                {editMode ? (
                  <ProfileImageUpload
                    currentImageUrl={avatarUrl}
                    onUploadComplete={handleProfileImageUpload}
                    onUploadError={handleProfileImageError}
                    disabled={saving}
                    size="md"
                    showProgress={true}
                  />
                ) : (
                  avatarUrl && (
                    <img
                      src={avatarUrl}
                      alt="Logo"
                      className="w-16 h-16 rounded object-cover border-2 border-primary/20"
                    />
                  )
                )}
              </div>
            </div>

            {/* Cover Image */}
            <div>
              <Label>Cover (opzionale)</Label>
              <div className="mt-2">
                {editMode ? (
                  <ProfileImageUpload
                    currentImageUrl={coverImageUrl}
                    onUploadComplete={handleCoverImageUpload}
                    onUploadError={handleProfileImageError}
                    disabled={saving}
                    size="lg"
                    showProgress={true}
                  />
                ) : (
                  coverImageUrl && (
                    <img
                      src={coverImageUrl}
                      alt="Cover"
                      className="w-full h-24 rounded object-cover border-2 border-primary/20"
                    />
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bio/descrizione */}
        <div>
          <Label htmlFor="bio">Bio/descrizione</Label>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            disabled={!editMode}
            className={!editMode ? "bg-muted" : ""}
            placeholder="Descrivi il profilo ufficiale..."
            rows={4}
          />
        </div>

        {/* Link ufficiali */}
        <div>
          <Label>Link ufficiali (sito, social, contatti)</Label>
          {editMode && (
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="Nome link (es. Instagram)"
                value={newLinkName}
                onChange={(e) => setNewLinkName(e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="URL completo"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                className="flex-1"
              />
              <Button type="button" onClick={addOfficialLink} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>
          )}
          
          {Object.entries(officialLinks).length > 0 && (
            <div className="space-y-2 mt-3">
              {Object.entries(officialLinks).map(([key, link]: [string, any]) => (
                <div key={key} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-primary" />
                    <div>
                      <div className="font-medium text-sm">{link.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-md">
                        {link.url}
                      </div>
                    </div>
                  </div>
                  {editMode && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeOfficialLink(key)}
                      className="text-destructive hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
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
  );
};