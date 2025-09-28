import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Filter } from 'lucide-react';
import ActivitiesFilters from './ActivitiesFilters';
import { ActivityFilters, CategoryOption, CityOption } from '@/hooks/useAdvancedActivityFilters';

interface MobileFiltersSheetProps {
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
}

const MobileFiltersSheet: React.FC<MobileFiltersSheetProps> = ({
  filters,
  categoryOptions,
  cityOptions,
  activeFiltersCount,
  onSearchChange,
  onToggleCategory,
  onToggleCity,
  onToggleActivityType,
  onToggleFollowedOnly,
  onClearAll
}) => {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative">
          <Filter className="w-4 h-4 mr-2" />
          Filtri
          {activeFiltersCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent side="left" className="w-full sm:max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filtri Attività</SheetTitle>
        </SheetHeader>
        
        <div className="mt-6">
          <ActivitiesFilters
            filters={filters}
            categoryOptions={categoryOptions}
            cityOptions={cityOptions}
            activeFiltersCount={activeFiltersCount}
            onSearchChange={onSearchChange}
            onToggleCategory={onToggleCategory}
            onToggleCity={onToggleCity}
            onToggleActivityType={onToggleActivityType}
            onToggleFollowedOnly={onToggleFollowedOnly}
            onClearAll={onClearAll}
            className="border-none shadow-none"
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MobileFiltersSheet;