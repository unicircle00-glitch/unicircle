import Navigation from "@/components/ui/navigation";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Star, GraduationCap, MapPin, Euro, Users, MessageCircle, Calendar, Clock, Search, Filter } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useRealtimeTutors } from "@/hooks/useRealtimeTutors";
import { useState } from "react";
import InteractiveStartChatButton from "@/components/InteractiveStartChatButton";
import InteractiveButton from "@/components/InteractiveButton";
import LoginPrompt from "@/components/LoginPrompt";
import { useAuth } from "@/hooks/useAuth";
import { useCitiesAutocomplete, type City } from "@/hooks/useCitiesAutocomplete";
import { CityAutocomplete } from "@/components/CityAutocomplete";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
const mockTutors = [{
  id: 1,
  name: "Dr. Alessandro Bianchi",
  university: "Università di Bologna",
  faculty: "Matematica",
  subjects: ["Analisi 1", "Analisi 2", "Algebra Lineare"],
  city: "Bologna",
  rating: 4.9,
  reviews: 87,
  totalStudents: 156,
  pricePerHour: 25,
  experience: "5 anni",
  description: "Dottore di ricerca in Matematica con esperienza nell'insegnamento universitario. Specializzato in materie del primo e secondo anno di Ingegneria e Matematica.",
  avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
  availability: "Lun-Ven 14:00-18:00",
  type: "Individuale",
  isVerified: true,
  responseTime: "< 2 ore",
  languages: ["Italiano", "Inglese"]
}, {
  id: 2,
  name: "Sofia Martinelli",
  university: "Politecnico di Milano",
  faculty: "Ingegneria Informatica",
  subjects: ["Programmazione Java", "Algoritmi", "Basi di Dati"],
  city: "Milano",
  rating: 4.8,
  reviews: 124,
  totalStudents: 203,
  pricePerHour: 30,
  experience: "4 anni",
  description: "Laureata magistrale in Ingegneria Informatica, attualmente PhD student. Esperienza in tutoring per materie di programmazione e informatica teorica.",
  avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face",
  availability: "Mar-Sab 16:00-20:00",
  type: "Gruppo",
  isVerified: true,
  responseTime: "< 1 ora",
  languages: ["Italiano", "Inglese", "Francese"]
}, {
  id: 3,
  name: "Prof. Marco Romano",
  university: "Università La Sapienza",
  faculty: "Fisica",
  subjects: ["Fisica 1", "Fisica 2", "Meccanica Quantistica"],
  city: "Roma",
  rating: 4.7,
  reviews: 65,
  totalStudents: 98,
  pricePerHour: 35,
  experience: "8 anni",
  description: "Professore associato di Fisica con lunga esperienza nell'insegnamento. Offre supporto per tutte le materie di Fisica del corso di laurea.",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
  availability: "Lun-Mer-Ven 15:00-19:00",
  type: "Individuale",
  isVerified: true,
  responseTime: "< 4 ore",
  languages: ["Italiano"]
}, {
  id: 4,
  name: "Elena Rossi",
  university: "Università di Firenze",
  faculty: "Economia",
  subjects: ["Microeconomia", "Macroeconomia", "Statistica"],
  city: "Firenze",
  rating: 4.6,
  reviews: 78,
  totalStudents: 134,
  pricePerHour: 22,
  experience: "3 anni",
  description: "Laureata magistrale in Economics con esperienza internazionale. Specializzata nel supporto per materie economiche e statistiche.",
  avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face",
  availability: "Tutti i giorni 10:00-18:00",
  type: "Entrambi",
  isVerified: false,
  responseTime: "< 6 ore",
  languages: ["Italiano", "Inglese", "Spagnolo"]
}, {
  id: 5,
  name: "Luca Ferrari",
  university: "Università di Padova",
  faculty: "Chimica",
  subjects: ["Chimica Generale", "Chimica Organica", "Chimica Analitica"],
  city: "Padova",
  rating: 4.8,
  reviews: 92,
  totalStudents: 167,
  pricePerHour: 28,
  experience: "6 anni",
  description: "Dottorando in Chimica con passione per l'insegnamento. Metodo di studio personalizzato e supporto completo per gli esami di Chimica.",
  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face",
  availability: "Lun-Gio 14:00-20:00",
  type: "Gruppo",
  isVerified: true,
  responseTime: "< 3 ore",
  languages: ["Italiano", "Inglese"]
}];
const Tutors = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [selectedUniversity, setSelectedUniversity] = useState('all');
  const [selectedFaculty, setSelectedFaculty] = useState('all');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [availabilityDay, setAvailabilityDay] = useState('all');
  const [onlineOnly, setOnlineOnly] = useState(false);

  // Use realtime tutors hook with coordinated filters
  const { 
    tutors, 
    loading, 
    error, 
    totalCount, 
    filteredCount,
    getUniqueSubjects,
    getUniqueUniversities,
    getUniqueCities
  } = useRealtimeTutors({
    filters: {
      searchQuery: searchQuery,
      subject: selectedSubject === 'all' ? undefined : selectedSubject,
      city: selectedCity?.name,
      university: selectedUniversity === 'all' ? undefined : selectedUniversity,
      onlineOnly: onlineOnly,
      priceMin: priceMin ? parseInt(priceMin) : undefined,
      priceMax: priceMax ? parseInt(priceMax) : undefined
    }
  });

  // Debug logging
  console.log('Tutors page debug:', { 
    tutors: tutors.length, 
    totalCount, 
    filteredCount, 
    loading, 
    error, 
    filtersApplied: {
      searchQuery,
      subject: selectedSubject,
      city: selectedCity?.name || 'all',
      university: selectedUniversity,
      onlineOnly
    } 
  });
  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedSubject('all');
    setSelectedCity(null);
    setSelectedUniversity('all');
    setSelectedFaculty('all');
    setPriceMin('');
    setPriceMax('');
    setAvailabilityDay('all');
    setOnlineOnly(false);
  };
  const { user } = useAuth();
  
  return <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Guest User Prompt */}
          {!user && (
            <div className="mb-8">
              <LoginPrompt 
                title="Scopri i Migliori Tutor"
                description="Puoi navigare e vedere tutti i tutor disponibili, ma per contattarli o prenotare lezioni devi effettuare l'accesso."
                actionText="Accedi per contattare i tutor"
              />
            </div>
          )}
          
          {/* Header */}
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-4xl font-bold">
              Trova il Tuo Tutor
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Connettiti con tutor qualificati e docenti universitari. Ricevi supporto personalizzato per superare gli esami più difficili.
            </p>
          </div>

          {/* Stats */}
          

          {/* Enhanced Filters */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input placeholder="Cerca tutor per nome, materia o descrizione..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
                </div>

                {/* Filters Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Subject Filter */}
                  <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                    <SelectTrigger>
                      <SelectValue placeholder="Materia" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le materie</SelectItem>
                      {getUniqueSubjects().map(subject => <SelectItem key={subject} value={subject}>{subject}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* City Filter */}
                  <CityAutocomplete
                    value={selectedCity?.id}
                    onCitySelect={setSelectedCity}
                    placeholder="Seleziona città..."
                    showRegion={false}
                  />

                  <Select value={selectedUniversity} onValueChange={setSelectedUniversity}>
                    <SelectTrigger>
                      <SelectValue placeholder="Università" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le università</SelectItem>
                      {getUniqueUniversities().map(university => <SelectItem key={university} value={university}>{university}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* Faculty Filter */}
                  <Select value={selectedFaculty} onValueChange={setSelectedFaculty}>
                    <SelectTrigger>
                      <SelectValue placeholder="Facoltà" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le facoltà</SelectItem>
                      <SelectItem value="medicina">Medicina</SelectItem>
                      <SelectItem value="ingegneria">Ingegneria</SelectItem>
                      <SelectItem value="economia">Economia</SelectItem>
                      <SelectItem value="giurisprudenza">Giurisprudenza</SelectItem>
                      <SelectItem value="lettere">Lettere e Filosofia</SelectItem>
                      <SelectItem value="scienze">Scienze</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Price Min Filter */}
                  <div className="flex flex-col space-y-1">
                    <label className="text-sm font-medium">Prezzo min (€/h):</label>
                    <input type="number" placeholder="0" value={priceMin} onChange={e => setPriceMin(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
                  </div>

                  <div className="flex flex-col space-y-1">
                    <label className="text-sm font-medium">Prezzo max (€/h):</label>
                    <input type="number" placeholder="100" value={priceMax} onChange={e => setPriceMax(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
                  </div>

                  {/* Availability Filter */}
                  <Select value={availabilityDay} onValueChange={setAvailabilityDay}>
                    <SelectTrigger>
                      <SelectValue placeholder="Disponibilità" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti i giorni</SelectItem>
                      <SelectItem value="monday">Lunedì</SelectItem>
                      <SelectItem value="tuesday">Martedì</SelectItem>
                      <SelectItem value="wednesday">Mercoledì</SelectItem>
                      <SelectItem value="thursday">Giovedì</SelectItem>
                      <SelectItem value="friday">Venerdì</SelectItem>
                      <SelectItem value="saturday">Sabato</SelectItem>
                      <SelectItem value="sunday">Domenica</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Online Lessons Filter */}
                  <div className="flex items-center space-x-2 p-2 border border-border rounded-md bg-background">
                    <Checkbox
                      id="onlineOnly"
                      checked={onlineOnly}
                      onCheckedChange={(checked) => setOnlineOnly(!!checked)}
                    />
                    <Label htmlFor="onlineOnly" className="text-sm cursor-pointer">
                      Solo lezioni online
                    </Label>
                  </div>
                </div>

                {/* Results and Clear Filters */}
                <div className="flex justify-between items-center pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    {filteredCount} di {totalCount} tutor{filteredCount !== 1 ? 's' : ''} trovato{filteredCount !== 1 ? 'i' : ''}
                  </p>
                  <Button variant="outline" size="sm" onClick={handleClearFilters} className="flex items-center gap-2">
                    <Filter className="w-4 h-4" />
                    Rimuovi Filtri
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Loading State */}
          {loading && <div className="text-center py-12">
              <div className="text-lg">Caricamento tutor...</div>
            </div>}

          {/* Error State */}
          {error && <div className="text-center py-12">
              <div className="text-lg text-red-500">Errore nel caricamento dei tutor: {error}</div>
              <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                Riprova
              </Button>
            </div>}

          {/* Empty State */}
          {!loading && !error && tutors.length === 0 && <div className="text-center py-12">
              <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <div className="text-lg font-medium mb-2">Nessun tutor trovato</div>
              <div className="text-muted-foreground mb-4">
                Prova a modificare i filtri di ricerca o controlla più tardi
              </div>
              <Button variant="outline" onClick={handleClearFilters}>
                Azzera Filtri
              </Button>
            </div>}

          {/* Tutors Grid */}
          {!loading && !error && tutors.length > 0 && <div className="grid lg:grid-cols-2 gap-6">
              {tutors.map(tutor => {
            const displayName = tutor.display_name || 'Tutor';
            const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase();
            const pricing = tutor.tutor_hourly_rate ? `€${tutor.tutor_hourly_rate}/h` : tutor.price_range || 'Contatta per prezzo';
            return <Card key={tutor.user_id} className="group hover:shadow-card transition-all duration-300">
                    <CardHeader className="pb-4">
                      <div className={`flex items-start gap-4 rounded-lg p-2 -m-2 transition-colors ${user ? 'cursor-pointer hover:bg-muted/50' : ''}`} onClick={user ? () => navigate(`/profilo-utente/${tutor.user_id}`) : undefined}>
                        <div className="relative">
                          <Avatar className="w-16 h-16">
                            <AvatarImage src={tutor.avatar_url || undefined} />
                            <AvatarFallback>{initials}</AvatarFallback>
                          </Avatar>
                          <div className="absolute -top-1 -right-1 w-6 h-6 bg-success rounded-full flex items-center justify-center">
                            <BookOpen className="w-3 h-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                            {displayName}
                          </h3>
                          <p className="text-sm text-muted-foreground">{tutor.tutor_degree}</p>
                          <p className="text-xs text-muted-foreground">{tutor.tutor_university}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="default" className="text-xs">
                              Tutor Certificato
                            </Badge>
                            {tutor.offers_online_lessons && (
                              <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                📱 Disponibile Online
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-primary">{pricing.split('/')[0]}</p>
                          {pricing.includes('/') && <p className="text-xs text-muted-foreground">{pricing.split('/')[1]}</p>}
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      {tutor.tutor_bio && <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                          {tutor.tutor_bio}
                        </p>}

                      <div className="space-y-2 text-sm">
                        {tutor.address_city && <div className="flex items-center text-muted-foreground">
                            <MapPin className="w-4 h-4 mr-2" />
                            {tutor.address_city}
                          </div>}
                        {tutor.tutor_university && <div className="flex items-center text-muted-foreground">
                            <GraduationCap className="w-4 h-4 mr-2" />
                            {tutor.tutor_university}
                          </div>}
                        {tutor.offers_online_lessons && (
                          <div className="flex items-center text-blue-600">
                            <Clock className="w-4 h-4 mr-2" />
                            Disponibile anche online
                          </div>
                        )}
                      </div>

                      {tutor.subjects_taught && tutor.subjects_taught.length > 0 && <div>
                          <p className="text-sm font-medium mb-2">Materie:</p>
                          <div className="flex flex-wrap gap-1">
                            {tutor.subjects_taught.slice(0, 6).map((subject, index) => <Badge key={index} variant="outline" className="text-xs">
                                {subject}
                              </Badge>)}
                            {tutor.subjects_taught.length > 6 && <Badge variant="outline" className="text-xs">
                                +{tutor.subjects_taught.length - 6} altre
                              </Badge>}
                          </div>
                        </div>}
                      
                       <div className="flex gap-2 pt-2">
                         <InteractiveStartChatButton 
                           targetUserId={tutor.user_id} 
                           targetUserName={displayName} 
                           variant="default" 
                           size="default" 
                           className="flex-1 bg-gradient-hero hover:shadow-elegant"
                         >
                           <MessageCircle className="w-4 h-4 mr-1" />
                           Contatta Tutor
                         </InteractiveStartChatButton>
                          <InteractiveButton 
                            onClick={() => navigate(`/profilo-utente/${tutor.user_id}`)} 
                            variant="outline" 
                            loginPrompt="Accedi per visualizzare il profilo del tutor"
                          >
                            <Users className="w-4 h-4" />
                          </InteractiveButton>
                       </div>
                     </CardContent>
                  </Card>
          })}
            </div>}


          {/* CTA for Tutors - Only visible to non-authenticated users */}
          {!user && (
            <Card className="mt-16 bg-gradient-to-br from-secondary/10 to-primary/10 border-secondary/20">
              <CardContent className="text-center py-12">
                <BookOpen className="w-16 h-16 text-secondary mx-auto mb-6" />
                <h3 className="text-2xl font-bold mb-4">
                  Diventa Tutor
                </h3>
                <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto">
                  Condividi la tua conoscenza e aiuta altri studenti a raggiungere i loro obiettivi. 
                  Guadagna insegnando quello che ami.
                </p>
                <Button size="lg" className="bg-gradient-to-r from-secondary to-purple-500 hover:shadow-elegant" onClick={() => navigate('/auth?mode=register&type=tutor')}>
                  Inizia a Insegnare
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>;
};
export default Tutors;