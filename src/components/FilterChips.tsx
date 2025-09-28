import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X, Search, Building, MapPin, Monitor, Smartphone, Heart } from 'lucide-react';
import { ActivityFilters } from '@/hooks/useAdvancedActivityFilters';

interface FilterChipsProps {
  filters: ActivityFilters;
  categoryOptions: { value: string; label: string; count: number }[];
  onRemoveSearch: () => void;
  onRemoveCategory: (category: string) => void;
  onRemoveCity: (city: string) => void;
  onRemoveActivityType: (type: 'physical' | 'online') => void;
  onRemoveFollowedOnly: () => void;
  onClearAll: () => void;
}

const FilterChips: React.FC<FilterChipsProps> = ({
  filters,
  categoryOptions,
  onRemoveSearch,
  onRemoveCategory,
  onRemoveCity,
  onRemoveActivityType,
  onRemoveFollowedOnly,
  onClearAll
}) => {
  const hasActiveFilters = 
    filters.search.trim() !== '' ||
    filters.categories.length > 0 ||
    filters.cities.length > 0 ||
    filters.activityTypes.length > 0 ||
    filters.followedOnly;

  if (!hasActiveFilters) {
    return null;
  }

  const getCategoryLabel = (categoryValue: string): string => {
    const category = categoryOptions.find(cat => cat.value === categoryValue);
    return category?.label || categoryValue;
  };

  const getActivityTypeLabel = (type: 'physical' | 'online'): string => {
    return type === 'physical' ? 'Attività Fisica' : 'Attività Online';
  };

  const getActivityTypeIcon = (type: 'physical' | 'online') => {
    return type === 'physical' ? 
      <Building className="w-3 h-3 mr-1" /> : 
      <Smartphone className="w-3 h-3 mr-1" />;
  };

  return (
    <div className="flex flex-wrap items-center gap-2 p-4 bg-muted/30 rounded-lg border">
      <span className="text-sm font-medium text-muted-foreground">Filtri attivi:</span>
      
      {/* Search chip */}
      {filters.search.trim() && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Search className="w-3 h-3" />
          "{filters.search}"
          <button
            onClick={onRemoveSearch}
            className="ml-1 hover:bg-muted-foreground/20 rounded p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}

      {/* Category chips */}
      {filters.categories.map((category) => (
        <Badge key={category} variant="secondary" className="flex items-center gap-1">
          <Building className="w-3 h-3" />
          {getCategoryLabel(category)}
          <button
            onClick={() => onRemoveCategory(category)}
            className="ml-1 hover:bg-muted-foreground/20 rounded p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {/* City chips */}
      {filters.cities.map((city) => (
        <Badge key={city} variant="secondary" className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {city}
          <button
            onClick={() => onRemoveCity(city)}
            className="ml-1 hover:bg-muted-foreground/20 rounded p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {/* Activity type chips */}
      {filters.activityTypes.map((type) => (
        <Badge key={type} variant="secondary" className="flex items-center gap-1">
          {getActivityTypeIcon(type)}
          {getActivityTypeLabel(type)}
          <button
            onClick={() => onRemoveActivityType(type)}
            className="ml-1 hover:bg-muted-foreground/20 rounded p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {/* Followed only chip */}
      {filters.followedOnly && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Heart className="w-3 h-3" />
          Solo seguite
          <button
            onClick={onRemoveFollowedOnly}
            className="ml-1 hover:bg-muted-foreground/20 rounded p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}

      {/* Clear all button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onClearAll}
        className="text-muted-foreground hover:text-foreground ml-2"
      >
        <X className="w-4 h-4 mr-1" />
        Azzera tutto
      </Button>
    </div>
  );
};

export default FilterChips;