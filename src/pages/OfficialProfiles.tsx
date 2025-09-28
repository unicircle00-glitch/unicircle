import { Helmet } from "react-helmet";
import Navigation from "@/components/ui/navigation";
import { useOfficialProfiles } from "@/hooks/useOfficialProfile";
import OfficialProfileCard from "@/components/OfficialProfileCard";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Users } from "lucide-react";

const OfficialProfiles = () => {
  const { data: officialProfiles, isLoading, error } = useOfficialProfiles();

  return (
    <>
      <Helmet>
        <title>Profili Ufficiali - UniCircle</title>
        <meta 
          name="description" 
          content="Scopri i profili ufficiali e verificati su UniCircle. Segui gli account ufficiali per rimanere aggiornato su news e comunicazioni importanti." 
        />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <header className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-hero rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">
                  Profili Ufficiali
                </h1>
                <p className="text-muted-foreground">
                  Account verificati e comunicazioni ufficiali
                </p>
              </div>
            </div>
          </header>

          <div className="space-y-6">
            {isLoading && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="w-16 h-16 bg-muted rounded-full animate-pulse" />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="h-5 bg-muted rounded animate-pulse" />
                          <div className="h-4 bg-muted rounded w-20 animate-pulse" />
                          <div className="h-4 bg-muted rounded animate-pulse" />
                          <div className="h-4 bg-muted rounded w-32 animate-pulse" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {error && (
              <Card className="border-destructive/20 bg-destructive/5">
                <CardContent className="p-6 text-center">
                  <p className="text-destructive">
                    Errore nel caricamento dei profili ufficiali. Riprova più tardi.
                  </p>
                </CardContent>
              </Card>
            )}

            {!isLoading && !error && officialProfiles && officialProfiles.length === 0 && (
              <Card className="border-muted">
                <CardContent className="p-12 text-center">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Nessun profilo ufficiale disponibile
                  </h3>
                  <p className="text-muted-foreground">
                    I profili ufficiali verranno mostrati qui quando saranno disponibili.
                  </p>
                </CardContent>
              </Card>
            )}

            {!isLoading && !error && officialProfiles && officialProfiles.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-muted-foreground">
                    {officialProfiles.length} profil{officialProfiles.length === 1 ? 'o' : 'i'} ufficiali
                  </p>
                </div>
                
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {officialProfiles.map((profile) => (
                    <OfficialProfileCard 
                      key={profile.user_id} 
                      profile={profile} 
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </>
  );
};

export default OfficialProfiles;