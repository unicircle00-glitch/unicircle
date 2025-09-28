import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { Search, Filter, X, Sliders, Users, GraduationCap, MapPin, Globe, BookOpen, Building } from 'lucide-react';
import { useCitiesAutocomplete } from '@/hooks/useCitiesAutocomplete';
import { useRealtimeFilterValues } from '@/hooks/useRealtimeFilterValues';
import { SearchFilters } from '@/hooks/useAdvancedSearch';
interface NetworkFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filters: SearchFilters;
  onFilterChange: (key: keyof SearchFilters, value: any) => void;
  onClearFilters: () => void;
  totalCount: number;
  filteredCount: number;
  profiles?: {
    faculty?: string;
  }[]; // Add profiles prop for faculty options
}
const USER_TYPES = [{
  value: 'student',
  label: 'Studente',
  icon: GraduationCap
}, {
  value: 'tutor',
  label: 'Tutor',
  icon: BookOpen
}, {
  value: 'activity',
  label: 'Attività',
  icon: Building
}, {
  value: 'official',
  label: 'Ufficiale',
  icon: Users
}];
export function NetworkFilters({
  searchQuery,
  onSearchChange,
  filters,
  onFilterChange,
  onClearFilters,
  totalCount,
  filteredCount,
  profiles = []
}: NetworkFiltersProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const {
    cities
  } = useCitiesAutocomplete();
  const {
    universities,
    subjects,
    activityCategories
  } = useRealtimeFilterValues();
  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.userTypes.length > 0) count++;
    if (filters.city) count++;
    if (filters.university) count++;
    if (filters.faculty) count++;
    if (filters.onlineAvailable) count++;
    if (filters.subjects.length > 0) count++;
    if (filters.activityCategory) count++;
    if (filters.friendsOnly) count++;
    return count;
  };
  const activeFiltersCount = getActiveFiltersCount();
  const renderFilterChips = () => {
    const chips = [];
    if (filters.userTypes.length > 0) {
      chips.push(<Badge key="userTypes" variant="secondary" className="gap-1">
          <Users className="w-3 h-3" />
          {filters.userTypes.length} ruol{filters.userTypes.length === 1 ? 'o' : 'i'}
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground" onClick={() => onFilterChange('userTypes', [])}>
            <X className="w-3 h-3" />
          </Button>
        </Badge>);
    }
    if (filters.city) {
      chips.push(<Badge key="city" variant="secondary" className="gap-1">
          <MapPin className="w-3 h-3" />
          {filters.city}
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground" onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          console.log('Removing city filter');
          onFilterChange('city', '');
        }}>
            <X className="w-3 h-3" />
          </Button>
        </Badge>);
    }
    if (filters.university) {
      chips.push(<Badge key="university" variant="secondary" className="gap-1">
          <GraduationCap className="w-3 h-3" />
          {filters.university}
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground" onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          console.log('Removing university filter');
          onFilterChange('university', '');
        }}>
            <X className="w-3 h-3" />
          </Button>
        </Badge>);
    }
    if (filters.onlineAvailable) {
      chips.push(<Badge key="online" variant="secondary" className="gap-1">
          <Globe className="w-3 h-3" />
          Lezioni online
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground" onClick={() => onFilterChange('onlineAvailable', false)}>
            <X className="w-3 h-3" />
          </Button>
        </Badge>);
    }
    if (filters.subjects.length > 0) {
      chips.push(<Badge key="subjects" variant="secondary" className="gap-1">
          <BookOpen className="w-3 h-3" />
          {filters.subjects.length} materi{filters.subjects.length === 1 ? 'a' : 'e'}
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground" onClick={() => onFilterChange('subjects', [])}>
            <X className="w-3 h-3" />
          </Button>
        </Badge>);
    }
    return chips;
  };
  const FilterContent = () => <div className="space-y-6">
      {/* User Types */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Ruolo Utente</Label>
        <div className="space-y-2">
          {USER_TYPES.map(type => {
          const Icon = type.icon;
          return <div key={type.value} className="flex items-center space-x-2">
                <Checkbox id={`userType-${type.value}`} checked={filters.userTypes.includes(type.value)} onCheckedChange={checked => {
              console.log('User type filter changed:', type.value, checked);
              if (checked) {
                onFilterChange('userTypes', [...filters.userTypes, type.value]);
              } else {
                onFilterChange('userTypes', filters.userTypes.filter(t => t !== type.value));
              }
            }} />
                <Label htmlFor={`userType-${type.value}`} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Icon className="w-4 h-4" />
                  {type.label}
                </Label>
              </div>;
        })}
        </div>
      </div>

      {/* City Filter */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Città</Label>
        <Select value={filters.city || "all"} onValueChange={value => {
        console.log('City filter changed:', value);
        onFilterChange('city', value === "all" ? "" : value);
      }}>
          <SelectTrigger>
            <SelectValue placeholder="Seleziona città..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutte le città</SelectItem>
            {cities.map(city => <SelectItem key={city.id} value={city.name}>
                {city.name}
              </SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* University Filter */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Università</Label>
        <Select value={filters.university || "all"} onValueChange={value => {
        console.log('University filter changed:', value);
        onFilterChange('university', value === "all" ? "" : value);
      }}>
          <SelectTrigger>
            <SelectValue placeholder="Seleziona università..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutte le università</SelectItem>
            {universities.map(university => <SelectItem key={university} value={university}>
                {university}
              </SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Faculty Filter */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Facoltà</Label>
        <Select value={filters.faculty || "all"} onValueChange={value => {
        console.log('Faculty filter changed:', value);
        onFilterChange('faculty', value === "all" ? "" : value);
      }}>
          <SelectTrigger>
            <SelectValue placeholder="Seleziona facoltà..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutte le facoltà</SelectItem>
            {Array.from(new Set(profiles.filter(p => p.faculty).map(p => p.faculty).filter(Boolean))).sort().map(faculty => <SelectItem key={faculty} value={faculty}>
                {faculty}
              </SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Online Lessons Toggle */}
      <div className="flex items-center space-x-2">
        <Switch id="online-lessons" checked={filters.onlineAvailable} onCheckedChange={checked => onFilterChange('onlineAvailable', checked)} />
        <Label htmlFor="online-lessons" className="flex items-center gap-2">
          <Globe className="w-4 h-4" />
          Solo lezioni online
        </Label>
      </div>

      {/* Subjects (Multi-select) */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Materie (Tutor)</Label>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {subjects.slice(0, 10).map(subject => <div key={subject} className="flex items-center space-x-2">
              <Checkbox id={`subject-${subject}`} checked={filters.subjects.includes(subject)} onCheckedChange={checked => {
            if (checked) {
              onFilterChange('subjects', [...filters.subjects, subject]);
            } else {
              onFilterChange('subjects', filters.subjects.filter(s => s !== subject));
            }
          }} />
              <Label htmlFor={`subject-${subject}`} className="text-sm cursor-pointer">
                {subject}
              </Label>
            </div>)}
        </div>
      </div>

      {/* Activity Category */}
      <div>
        <Label className="text-sm font-medium mb-3 block">Categoria Attività</Label>
        <Select value={filters.activityCategory || "all"} onValueChange={value => onFilterChange('activityCategory', value === "all" ? "" : value)}>
          <SelectTrigger>
            <SelectValue placeholder="Seleziona categoria..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutte le categorie</SelectItem>
            {activityCategories.map(category => <SelectItem key={category} value={category}>
                {category}
              </SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Clear Filters */}
      {activeFiltersCount > 0 && <Button variant="outline" onClick={e => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Clear filters sidebar button clicked');
      onClearFilters();
    }} className="w-full">
          <X className="w-4 h-4 mr-2" />
          Azzera filtri ({activeFiltersCount})
        </Button>}
    </div>;
  return <div className="space-y-4">
      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input placeholder="Cerca utenti per nome, nickname..." value={searchQuery} onChange={e => onSearchChange(e.target.value)} className="pl-10" />
          </div>
        </CardContent>
      </Card>

      {/* Filter Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Desktop Filters Toggle */}
          <div className="hidden md:block">
            <span className="text-sm text-muted-foreground">
              {filteredCount} di {totalCount} utenti
            </span>
          </div>

          {/* Mobile Filters Button */}
          <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="md:hidden">
                <Filter className="w-4 h-4 mr-2" />
                Filtri
                {activeFiltersCount > 0 && <Badge variant="secondary" className="ml-2">
                    {activeFiltersCount}
                  </Badge>}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Sliders className="w-5 h-5" />
                  Filtri Ricerca
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                <FilterContent />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="text-sm text-muted-foreground md:hidden">
          {filteredCount} di {totalCount}
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFiltersCount > 0 && <div className="flex flex-wrap gap-2">
          {renderFilterChips()}
          <Button variant="ghost" size="sm" onClick={e => {
        e.preventDefault();
        e.stopPropagation();
        console.log('Clear all filters button clicked');
        onClearFilters();
      }} className="text-muted-foreground hover:text-destructive">
            <X className="w-4 h-4 mr-1" />
            Azzera tutto
          </Button>
        </div>}

      {/* Desktop Filters Sidebar */}
      <div className="hidden md:block">
        
      </div>
    </div>;
}