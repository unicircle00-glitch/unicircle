import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Users, MapPin } from "lucide-react";
import Navigation from "@/components/ui/navigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProfiles } from "@/hooks/useProfiles";
import { useAuth } from "@/hooks/useAuth";
import { useContacts } from "@/hooks/useContacts";
import { toast } from "sonner";

const FindFriends = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profiles, loading } = useProfiles();
  const { } = useContacts();
  const [searchQuery, setSearchQuery] = useState("");
  const [universityFilter, setUniversityFilter] = useState("all");

  const studentProfiles = profiles.filter(profile => 
    profile.user_type === 'student' && profile.id !== user?.id
  );

  const filteredProfiles = studentProfiles.filter(profile => {
    const matchesSearch = 
      profile.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.nickname?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesUniversity = 
      universityFilter === "all" || profile.university === universityFilter;

    return matchesSearch && matchesUniversity;
  });

  const universities = [...new Set(studentProfiles.map(p => p.university).filter(Boolean))];

  const handleAddContact = async (profileId: string, displayName: string) => {
    toast.success(`${displayName} aggiunto ai contatti!`);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getDisplayName = (profile: any) => {
    return profile.display_name || profile.nickname || "Utente";
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">Trova Amici</h1>
            <p className="text-muted-foreground text-lg">
              Connettiti con altri studenti della tua università
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome, nickname o cognome..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={universityFilter} onValueChange={setUniversityFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Università" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tutte le università</SelectItem>
                {universities.map((university) => (
                  <SelectItem key={university} value={university!}>
                    {university}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Caricamento profili...</p>
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nessun amico trovato</h3>
              <p className="text-muted-foreground">
                {searchQuery || universityFilter !== "all"
                  ? "Prova a modificare i filtri di ricerca" 
                  : "Non ci sono altri studenti registrati al momento"
                }
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6 text-sm text-muted-foreground">
                {filteredProfiles.length} studenti trovati
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProfiles.map((profile) => (
                  <Card key={profile.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={profile.avatar_url || undefined} />
                          <AvatarFallback>
                            {getInitials(getDisplayName(profile))}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg truncate">
                            {getDisplayName(profile)}
                          </CardTitle>
                          {profile.nickname && profile.display_name !== profile.nickname && (
                            <CardDescription className="truncate">
                              @{profile.nickname}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        {profile.university && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                            <span className="truncate">{profile.university}</span>
                          </div>
                        )}
                        {profile.course && (
                          <Badge variant="secondary" className="text-xs">
                            {profile.course}
                          </Badge>
                        )}
                        {profile.bio && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {profile.bio}
                          </p>
                        )}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            onClick={() => handleAddContact(profile.id, getDisplayName(profile))}
                            className="flex-1"
                          >
                            <UserPlus className="w-4 h-4 mr-1" />
                            Aggiungi
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/profilo-utente/${profile.id}`)}
                            className="flex-1"
                          >
                            Profilo
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default FindFriends;