import React from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export const OpeningHoursTestButton: React.FC = () => {
  const { user } = useAuth();

  const testOpeningHoursSave = async () => {
    if (!user) {
      toast.error('Devi essere autenticato');
      return;
    }

    const testHours = {
      monday: { open: "09:00", close: "18:00", closed: false },
      tuesday: { open: "09:00", close: "18:00", closed: false },
      wednesday: { open: "09:00", close: "18:00", closed: false },
      thursday: { open: "09:00", close: "18:00", closed: false },
      friday: { open: "09:00", close: "18:00", closed: false },
      saturday: { open: "10:00", close: "16:00", closed: false },
      sunday: { open: "", close: "", closed: true }
    };

    try {
      console.log('🧪 Testing opening hours save...');
      console.log('🕒 Test hours:', testHours);
      
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          opening_hours: JSON.stringify(testHours),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .select();

      if (error) {
        console.error('❌ Test failed:', error);
        toast.error('Test fallito: ' + error.message);
        return;
      }

      console.log('✅ Test successful:', data);
      toast.success('Test orari completato! Controlla la console per i dettagli.');

      // Verify the save by reading back
      const { data: readData, error: readError } = await supabase
        .from('profiles')
        .select('opening_hours')
        .eq('user_id', user.id)
        .single();

      if (readError) {
        console.error('❌ Read back failed:', readError);
      } else {
        console.log('🔍 Read back result:', readData);
        console.log('🕒 Saved hours:', readData.opening_hours);
      }

    } catch (error) {
      console.error('❌ Test error:', error);
      toast.error('Errore durante il test');
    }
  };

  return (
    <Button onClick={testOpeningHoursSave} variant="outline" size="sm">
      🧪 Test Salvataggio Orari
    </Button>
  );
};