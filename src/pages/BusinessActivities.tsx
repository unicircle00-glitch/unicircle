import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Users, Filter } from "lucide-react";
import Navigation from "@/components/ui/navigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useRealtimeActivities } from "@/hooks/useRealtimeActivities";
import FollowButton from "@/components/FollowButton";

const BusinessActivities = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [showEventsOnly, setShowEventsOnly] = useState(false);

  // Use realtime activities hook with coordinated filters
  const { 
    activities: filteredActivities, 
    loading, 
    error,
    totalCount, 
    filteredCount,
    getUniqueCategories,
    getUniqueCities
  } = useRealtimeActivities({
    filters: {
      searchQuery: searchQuery,
      category: categoryFilter === "all" ? undefined : categoryFilter,
      city: cityFilter === "all" ? undefined : cityFilter,
      showEventsOnly: showEventsOnly
    }
  });

  // Get unique values for filters
  const categories = getUniqueCategories();
  const cities = getUniqueCities();

  const handleClearFilters = () => {
    console.log('Clearing all filters');
    setSearchQuery("");
    setCategoryFilter("all");
    setCityFilter("all");
    setShowEventsOnly(false);
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getDisplayName = (activity: any) => {
    return activity.display_name || activity.activity_name || "Attività";
  };

  // Debug logging
  console.log('Activities page debug:', { 
    activities: filteredActivities.length, 
    totalCount, 
    filteredCount, 
    loading, 
    error, 
    filtersApplied: {
      searchQuery,
      categoryFilter,
      cityFilter,
      showEventsOnly
    } 
  });

  const getCategoryBadgeColor = (category: string) => {
    const colors = {
      'ristorante': 'bg-orange-100 text-orange-800',
      'bar': 'bg-blue-100 text-blue-800',
      'pizzeria': 'bg-red-100 text-red-800',
      'pub': 'bg-amber-100 text-amber-800',
      'discoteca': 'bg-purple-100 text-purple-800',
      'altro': 'bg-gray-100 text-gray-800'
    };
    return colors[category as keyof typeof colors] || colors.altro;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">Attività Partner</h1>
            <p className="text-muted-foreground text-lg">
              Scopri ristoranti, bar e locali che collaborano con UniCircle
            </p>
          </div>

        {/* Enhanced Search and Filters */}
        <div className="space-y-6 mb-8">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              type="text"
              placeholder="Cerca per nome, materia o descrizione..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tutte le categorie</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category!}>
                    {category?.charAt(0).toUpperCase() + category?.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* City Filter */}
            <Select value={cityFilter} onValueChange={setCityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Città" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tutte le città</SelectItem>
                {cities.map((city) => (
                  <SelectItem key={city} value={city!}>
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Events Filter */}
            <div className="flex items-center space-x-2 p-2 border border-border rounded-md bg-background">
              <Checkbox
                id="events-filter"
                checked={showEventsOnly}
                onCheckedChange={(checked) => setShowEventsOnly(!!checked)}
              />
              <Label htmlFor="events-filter" className="text-sm cursor-pointer">
                Solo con eventi
              </Label>
            </div>

            {/* Clear Filters */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Rimuovi Filtri
            </Button>
          </div>
        </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Caricamento attività...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="text-lg text-red-500">Errore nel caricamento delle attività: {error}</div>
              <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                Riprova
              </Button>
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nessuna attività trovata</h3>
              <p className="text-muted-foreground">
                {searchQuery || categoryFilter !== "all"
                  ? "Prova a modificare i filtri di ricerca" 
                  : "Non ci sono attività registrate al momento"
                }
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6 text-sm text-muted-foreground">
                {filteredCount} di {totalCount} attività trovate
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredActivities.map((activity) => (
                  <Card key={activity.user_id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={activity.avatar_url || undefined} />
                            <AvatarFallback>
                              {getInitials(getDisplayName(activity))}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-lg truncate">
                              {getDisplayName(activity)}
                            </CardTitle>
                            {activity.activity_category && (
                              <Badge 
                                variant="secondary" 
                                className={`text-xs ${getCategoryBadgeColor(activity.activity_category)}`}
                              >
                                {activity.activity_category.charAt(0).toUpperCase() + activity.activity_category.slice(1)}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <FollowButton activityUserId={activity.user_id} />
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        {activity.address_city && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                            <span className="truncate">{activity.address_city}</span>
                          </div>
                        )}
                        {activity.bio && (
                          <p className="text-sm text-muted-foreground line-clamp-3">
                            {activity.bio}
                          </p>
                        )}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            onClick={() => navigate(`/profilo-utente/${activity.user_id}`)}
                            className="flex-1"
                          >
                            Visualizza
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

export default BusinessActivities;