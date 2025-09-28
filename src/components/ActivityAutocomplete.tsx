import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MapPin, Search, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export interface Activity {
  user_id: string;
  activity_name: string;
  activity_description: string;
  activity_category: string;
  address_city: string;
  avatar_url: string | null;
  display_name: string;
  full_address: string | null;
  address_coordinates: { lat: number; lng: number } | null;
}

interface ActivityAutocompleteProps {
  value?: Activity | null;
  onChange: (activity: Activity | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

const ActivityAutocomplete: React.FC<ActivityAutocompleteProps> = ({
  value,
  onChange,
  placeholder = "Cerca un'attività ospitante...",
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch activities based on search term
  const fetchActivities = async (search: string = '') => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('profiles')
        .select(`
          user_id,
          activity_name,
          activity_description,
          activity_category,
          address_city,
          avatar_url,
          display_name,
          full_address,
          address_coordinates
        `)
        .eq('user_type', 'activity')
        .not('activity_name', 'is', null);

      if (search.trim()) {
        query = query.or(`activity_name.ilike.%${search}%,activity_description.ilike.%${search}%,activity_category.ilike.%${search}%,address_city.ilike.%${search}%`);
      }

      const { data, error } = await query.limit(20);

      if (error) throw error;

      // Cast and validate address_coordinates
      const processedActivities = (data || []).map(activity => ({
        ...activity,
        address_coordinates: activity.address_coordinates 
          ? (typeof activity.address_coordinates === 'object' && 
             activity.address_coordinates !== null &&
             'lat' in activity.address_coordinates && 
             'lng' in activity.address_coordinates)
            ? activity.address_coordinates as { lat: number; lng: number }
            : null
          : null
      }));

      setActivities(processedActivities);
    } catch (error) {
      console.error('Error fetching activities:', error);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) {
        fetchActivities(searchTerm);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  // Handle clicks outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputFocus = () => {
    if (!disabled) {
      setIsOpen(true);
      if (activities.length === 0) {
        fetchActivities();
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (!value) {
      setIsOpen(true);
    }
  };

  const handleSelectActivity = (activity: Activity) => {
    onChange(activity);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClearSelection = () => {
    onChange(null);
    setSearchTerm('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'bar': 'bg-orange-100 text-orange-800',
      'ristorante': 'bg-red-100 text-red-800',
      'palestra': 'bg-blue-100 text-blue-800',
      'libreria': 'bg-green-100 text-green-800',
      'centro_culturale': 'bg-purple-100 text-purple-800',
      'spazio_eventi': 'bg-pink-100 text-pink-800',
      'altro': 'bg-gray-100 text-gray-800'
    };
    return colors[category] || colors['altro'];
  };

  return (
    <div className="relative">
      {value ? (
        // Selected activity display
        <Card className="border-2 border-primary/20">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={value.avatar_url || undefined} alt={value.activity_name} />
                  <AvatarFallback>
                    {value.activity_name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm truncate">{value.activity_name}</h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="secondary" className={`text-xs ${getCategoryColor(value.activity_category)}`}>
                      {value.activity_category.replace('_', ' ').toUpperCase()}
                    </Badge>
                    {value.address_city && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3 mr-1" />
                        {value.address_city}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearSelection}
                disabled={disabled}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        // Search input
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              type="text"
              placeholder={placeholder}
              value={searchTerm}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              disabled={disabled}
              className="pl-10"
            />
          </div>

          {/* Dropdown */}
          {isOpen && (
            <div
              ref={dropdownRef}
              className="absolute z-50 w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-80 overflow-y-auto"
            >
              {loading ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  Caricamento attività...
                </div>
              ) : activities.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  {searchTerm ? 'Nessuna attività trovata' : 'Nessuna attività disponibile'}
                </div>
              ) : (
                <div className="py-2">
                  {activities.map((activity) => (
                    <button
                      key={activity.user_id}
                      type="button"
                      className="w-full text-left px-4 py-3 hover:bg-accent transition-colors focus:bg-accent focus:outline-none"
                      onClick={() => handleSelectActivity(activity)}
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={activity.avatar_url || undefined} alt={activity.activity_name} />
                          <AvatarFallback className="text-xs">
                            {activity.activity_name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {activity.activity_name}
                          </div>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge variant="outline" className={`text-xs ${getCategoryColor(activity.activity_category)}`}>
                              {activity.activity_category.replace('_', ' ').toUpperCase()}
                            </Badge>
                            {activity.address_city && (
                              <div className="flex items-center text-xs text-muted-foreground">
                                <MapPin className="w-3 h-3 mr-1" />
                                {activity.address_city}
                              </div>
                            )}
                          </div>
                          {activity.activity_description && (
                            <p className="text-xs text-muted-foreground mt-1 truncate">
                              {activity.activity_description}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ActivityAutocomplete;