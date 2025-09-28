import { useState, useEffect, useRef } from 'react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCitiesAutocomplete, type City } from '@/hooks/useCitiesAutocomplete';

interface CityAutocompleteProps {
  value?: string;
  onCitySelect: (city: City | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showRegion?: boolean;
}

export function CityAutocomplete({
  value = '',
  onCitySelect,
  placeholder = 'Seleziona una città...',
  disabled = false,
  className,
  showRegion = true
}: CityAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [displayValue, setDisplayValue] = useState(value);
  const { cities, loading, searchCities, getCityById } = useCitiesAutocomplete();
  
  const debounceRef = useRef<NodeJS.Timeout>();
  const [filteredCities, setFilteredCities] = useState<City[]>([]);

  // Update display value when prop changes
  useEffect(() => {
    if (value && value !== displayValue) {
      const city = getCityById(value);
      setDisplayValue(city?.name || value);
    } else if (!value) {
      setDisplayValue('');
    }
  }, [value, getCityById, displayValue]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      const results = searchCities(searchQuery);
      setFilteredCities(results);
    }, 200);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchQuery, searchCities]);

  // Initialize with all cities instead of limiting to 10
  useEffect(() => {
    if (cities.length > 0 && filteredCities.length === 0 && !searchQuery) {
      setFilteredCities(cities); // Mostra tutte le città
    }
  }, [cities, filteredCities.length, searchQuery]);

  const handleSelect = (city: City) => {
    setDisplayValue(city.name);
    setSearchQuery('');
    setOpen(false);
    onCitySelect(city);
  };

  const handleClear = () => {
    setDisplayValue('');
    setSearchQuery('');
    onCitySelect(null);
  };

  const selectedCity = value ? getCityById(value) : null;

  return (
    <div className={cn('relative', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'w-full justify-between font-normal',
              !selectedCity && 'text-muted-foreground'
            )}
            disabled={disabled}
          >
            <div className="flex items-center gap-2 truncate">
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {displayValue || placeholder}
              </span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        
        <PopoverContent className="w-full p-0" align="start">
          <Command shouldFilter={false}>
            <div className="flex items-center border-b px-3">
              <MapPin className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Input
                placeholder="Cerca città..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-0 px-0 focus-visible:ring-0"
              />
            </div>
            
            <CommandList className="max-h-80 overflow-y-auto">
              {loading ? (
                <div className="p-6 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  Caricamento tutte le città...
                </div>
              ) : (
                <>
                  {filteredCities.length === 0 && searchQuery && (
                    <CommandEmpty>
                      <div className="text-center py-4">
                        <MapPin className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p>Nessuna città trovata per "{searchQuery}"</p>
                      </div>
                    </CommandEmpty>
                  )}
                  
                  <CommandGroup>
                    {value && (
                      <CommandItem
                        value="clear"
                        onSelect={handleClear}
                        className="text-muted-foreground border-b"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Cancella selezione
                        </div>
                      </CommandItem>
                    )}
                    
                    {filteredCities.map((city) => (
                      <CommandItem
                        key={city.id}
                        value={city.id}
                        onSelect={() => handleSelect(city)}
                        className="flex items-center justify-between hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary/60" />
                          <div>
                            <div className="font-medium">{city.name}</div>
                            {showRegion && (
                              <div className="text-xs text-muted-foreground">
                                📍 {city.region}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {selectedCity?.id === city.id && (
                          <Check className="h-4 w-4 text-primary font-bold" />
                        )}
                      </CommandItem>
                    ))}
                    
                    {/* Mostra contatore città */}
                    {!searchQuery && (
                      <div className="px-3 py-2 text-xs text-muted-foreground border-t bg-muted/20">
                        📊 {filteredCities.length} città disponibili • Aggiornamento in tempo reale
                      </div>
                    )}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}