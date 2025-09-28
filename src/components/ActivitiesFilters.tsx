import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  Filter, 
  X, 
  MapPin, 
  Building, 
  Monitor, 
  Smartphone,
  Heart,
  Users
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { CategoryOption, CityOption, ActivityFilters } from '@/hooks/useAdvancedActivityFilters';

interface ActivitiesFiltersProps {
  filters: ActivityFilters;
  categoryOptions: CategoryOption[];
  cityOptions: CityOption[];
  activeFiltersCount: number;
  onSearchChange: (search: string) => void;
  onToggleCategory: (category: string) => void;
  onToggleCity: (city: string) => void;
  onToggleActivityType: (type: 'physical' | 'online') => void;
  onToggleFollowedOnly: () => void;
  onClearAll: () => void;
  className?: string;
}

const ActivitiesFilters: React.FC<ActivitiesFiltersProps> = ({
  filters,
  categoryOptions,
  cityOptions,
  activeFiltersCount,
  onSearchChange,
  onToggleCategory,
  onToggleCity,
  onToggleActivityType,
  onToggleFollowedOnly,
  onClearAll,
  className = ''
}) => {
  const { user } = useAuth();

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtri
          </CardTitle>
          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4 mr-1" />
              Azzera ({activeFiltersCount})
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Search */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Ricerca</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Nome, categoria, città..."
              value={filters.search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Separator />

        {/* Activity Type */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Monitor className="w-4 h-4" />
            Tipo Attività
          </Label>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="physical"
                checked={filters.activityTypes.includes('physical')}
                onCheckedChange={() => onToggleActivityType('physical')}
              />
              <Label 
                htmlFor="physical" 
                className="text-sm font-normal cursor-pointer flex items-center gap-1"
              >
                <Building className="w-3 h-3" />
                Attività Fisica
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="online"
                checked={filters.activityTypes.includes('online')}
                onCheckedChange={() => onToggleActivityType('online')}
              />
              <Label 
                htmlFor="online" 
                className="text-sm font-normal cursor-pointer flex items-center gap-1"
              >
                <Smartphone className="w-3 h-3" />
                Attività Online
              </Label>
            </div>
          </div>
        </div>

        <Separator />

        {/* Categories */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Building className="w-4 h-4" />
            Categorie
          </Label>
          <ScrollArea className="h-48">
            <div className="space-y-2">
              {categoryOptions.map((category) => (
                <div key={category.value} className="flex items-center justify-between space-x-2">
                  <div className="flex items-center space-x-2 flex-1">
                    <Checkbox
                      id={`category-${category.value}`}
                      checked={filters.categories.includes(category.value)}
                      onCheckedChange={() => onToggleCategory(category.value)}
                    />
                    <Label 
                      htmlFor={`category-${category.value}`} 
                      className="text-sm font-normal cursor-pointer flex-1"
                    >
                      {category.label}
                    </Label>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {category.count}
                  </Badge>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        <Separator />

        {/* Cities */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Città
          </Label>
          <ScrollArea className="h-48">
            <div className="space-y-2">
              {cityOptions.map((city) => (
                <div key={city.value} className="flex items-center justify-between space-x-2">
                  <div className="flex items-center space-x-2 flex-1">
                    <Checkbox
                      id={`city-${city.value}`}
                      checked={filters.cities.includes(city.value)}
                      onCheckedChange={() => onToggleCity(city.value)}
                    />
                    <Label 
                      htmlFor={`city-${city.value}`} 
                      className="text-sm font-normal cursor-pointer flex-1"
                    >
                      {city.label}
                    </Label>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {city.count}
                  </Badge>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Followed Only - Only show if user is logged in */}
        {user && (
          <>
            <Separator />
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Le Mie Attività
              </Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="followed-only"
                  checked={filters.followedOnly}
                  onCheckedChange={onToggleFollowedOnly}
                />
                <Label 
                  htmlFor="followed-only" 
                  className="text-sm font-normal cursor-pointer flex items-center gap-1"
                >
                  <Users className="w-3 h-3" />
                  Solo attività seguite
                </Label>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivitiesFilters;