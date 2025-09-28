import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navigation from "@/components/ui/navigation";
import BackButton from "@/components/BackButton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building, Search, Users } from "lucide-react";
import { useAuth } from '@/hooks/useAuth';
import { useAdvancedActivityFilters } from '@/hooks/useAdvancedActivityFilters';
import LoginPrompt from '@/components/LoginPrompt';
import ActivitiesFilters from '@/components/ActivitiesFilters';
import FilterChips from '@/components/FilterChips';
import ActivityCard from '@/components/ActivityCard';
import MobileFiltersSheet from '@/components/MobileFiltersSheet';
import { useIsMobile } from '@/hooks/use-mobile';
const Activities = () => {
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const isMobile = useIsMobile();
  const {
    activities,
    loading,
    filters,
    categoryOptions,
    cityOptions,
    activeFiltersCount,
    updateSearch,
    toggleCategory,
    toggleCity,
    toggleActivityType,
    toggleFollowedOnly,
    clearAllFilters,
    updateActivityFollowStatus
  } = useAdvancedActivityFilters();
  return <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Guest User Prompt */}
          {!user && <div className="mb-8">
              <LoginPrompt title="Scopri le Attività Partner" description="Puoi vedere tutte le attività disponibili, ma per seguirle, contattarle o vedere i dettagli completi devi effettuare l'accesso." actionText="Accedi per interagire con le attività" />
            </div>}
          
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Scopri le Attività Partner
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Bar, ristoranti, palestre e molto altro. Trova i locali perfetti per i tuoi eventi e connettiti con la community studentesca.
              {!user}
            </p>
          </div>

          {/* Mobile Search + Filters */}
          {isMobile && <div className="mb-6">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input placeholder="Cerca attività..." value={filters.search} onChange={e => updateSearch(e.target.value)} className="pl-10" />
                </div>
                <MobileFiltersSheet filters={filters} categoryOptions={categoryOptions} cityOptions={cityOptions} activeFiltersCount={activeFiltersCount} onSearchChange={updateSearch} onToggleCategory={toggleCategory} onToggleCity={toggleCity} onToggleActivityType={toggleActivityType} onToggleFollowedOnly={toggleFollowedOnly} onClearAll={clearAllFilters} />
              </div>
            </div>}

          {/* Desktop Layout */}
          <div className={`${isMobile ? 'block' : 'flex gap-8'}`}>
            {/* Desktop Filters Sidebar */}
            {!isMobile && <div className="w-80 flex-shrink-0">
                <ActivitiesFilters filters={filters} categoryOptions={categoryOptions} cityOptions={cityOptions} activeFiltersCount={activeFiltersCount} onSearchChange={updateSearch} onToggleCategory={toggleCategory} onToggleCity={toggleCity} onToggleActivityType={toggleActivityType} onToggleFollowedOnly={toggleFollowedOnly} onClearAll={clearAllFilters} />
              </div>}

            {/* Main Content */}
            <div className="flex-1">
              {/* Filter Chips */}
              <div className="mb-6">
                <FilterChips filters={filters} categoryOptions={categoryOptions} onRemoveSearch={() => updateSearch('')} onRemoveCategory={toggleCategory} onRemoveCity={toggleCity} onRemoveActivityType={toggleActivityType} onRemoveFollowedOnly={toggleFollowedOnly} onClearAll={clearAllFilters} />
              </div>

              {/* Loading State */}
              {loading && <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({
                length: 6
              }).map((_, i) => <Card key={i} className="animate-pulse">
                      <CardContent className="p-6">
                        <div className="h-4 bg-muted rounded mb-4" />
                        <div className="h-3 bg-muted rounded mb-2" />
                        <div className="h-3 bg-muted rounded w-3/4" />
                      </CardContent>
                    </Card>)}
                </div>}

              {/* Empty State */}
              {!loading && activities.length === 0 && <Card>
                  <CardContent className="text-center py-12">
                    <Building className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Nessuna attività trovata</h3>
                    <p className="text-muted-foreground">
                      Non ci sono ancora attività registrate sulla piattaforma.
                    </p>
                  </CardContent>
                </Card>}

              {/* No Search Results */}
              {!loading && activities.length > 0 && activities.length === 0 && <Card>
                  <CardContent className="text-center py-8">
                    <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">
                      Nessuna attività corrisponde ai filtri selezionati
                    </p>
                  </CardContent>
                </Card>}

              {/* Activities Grid */}
              {!loading && activities.length > 0 && <>
                  <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-2 xl:grid-cols-2'}`}>
                    {activities.map(activity => <ActivityCard key={activity.id} activity={activity} onFollowStatusChange={updateActivityFollowStatus} />)}
                  </div>

                  {/* Activity Count */}
                  <div className="mt-12 text-center">
                    <p className="text-muted-foreground">
                      {activities.length} attività{activities.length !== 1 ? '' : ''} trovate
                      {activeFiltersCount > 0 && <Button variant="link" size="sm" onClick={clearAllFilters} className="ml-2 p-0 h-auto text-muted-foreground hover:text-foreground">
                          • Mostra tutte
                        </Button>}
                    </p>
                  </div>
                </>}
            </div>
          </div>
        </div>
      </main>
    </div>;
};
export default Activities;