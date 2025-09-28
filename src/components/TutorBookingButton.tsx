import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, Calendar as CalendarIcon, Clock, Euro } from "lucide-react";
import { format, addDays, setHours, setMinutes } from "date-fns";
import { it } from "date-fns/locale";

interface TutorBookingButtonProps {
  tutorId: string;
  tutorName: string;
  subjects: string[];
  hourlyRate: number;
}

export function TutorBookingButton({ tutorId, tutorName, subjects, hourlyRate }: TutorBookingButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState("");
  const [duration, setDuration] = useState(60);
  const [loading, setLoading] = useState(false);

  const calculatePrice = () => {
    return Math.round((hourlyRate * duration) / 60);
  };

  const handleBooking = async () => {
    if (!user) {
      toast.error("Devi effettuare l'accesso per prenotare una lezione");
      return;
    }

    if (!selectedSubject || !selectedDate || !selectedTime) {
      toast.error("Compila tutti i campi richiesti");
      return;
    }

    setLoading(true);
    try {
      // Combine date and time
      const [hours, minutes] = selectedTime.split(":").map(Number);
      const sessionDate = setMinutes(setHours(selectedDate, hours), minutes);

      const bookingData = {
        tutor_id: tutorId,
        subject: selectedSubject,
        duration_minutes: duration,
        session_date: sessionDate.toISOString(),
        hourly_rate_cents: hourlyRate * 100, // Convert to cents
      };

      const { data, error } = await supabase.functions.invoke("create-tutor-checkout", {
        body: bookingData,
      });

      if (error) {
        console.error("Checkout error:", error);
        toast.error("Errore durante la creazione del checkout");
        return;
      }

      if (data?.url) {
        // Open Stripe checkout in a new tab
        window.open(data.url, '_blank');
        toast.success("Reindirizzamento al checkout...");
        setOpen(false);
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Errore durante la prenotazione");
    } finally {
      setLoading(false);
    }
  };

  // Generate available time slots (9 AM to 8 PM)
  const timeSlots = [];
  for (let hour = 9; hour <= 20; hour++) {
    timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 20) {
      timeSlots.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Euro className="w-4 h-4 mr-2" />
          Prenota Lezione
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Prenota lezione con {tutorName}</DialogTitle>
          <DialogDescription>
            Seleziona i dettagli della tua lezione e procedi al pagamento
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Subject Selection */}
          <div className="space-y-2">
            <Label htmlFor="subject">Materia</Label>
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger>
                <SelectValue placeholder="Seleziona una materia" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subject) => (
                  <SelectItem key={subject} value={subject}>
                    {subject}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Duration Selection */}
          <div className="space-y-2">
            <Label htmlFor="duration">Durata</Label>
            <Select value={duration.toString()} onValueChange={(value) => setDuration(Number(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="60">60 minuti</SelectItem>
                <SelectItem value="90">90 minuti</SelectItem>
                <SelectItem value="120">120 minuti</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Selection */}
          <div className="space-y-2">
            <Label>Data</Label>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={(date) => date < new Date() || date < addDays(new Date(), -1)}
              locale={it}
              className="rounded-md border"
            />
          </div>

          {/* Time Selection */}
          {selectedDate && (
            <div className="space-y-2">
              <Label htmlFor="time">Orario</Label>
              <Select value={selectedTime} onValueChange={setSelectedTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona l'orario" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Price Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Riepilogo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Tariffa oraria:</span>
                  <span>€{(hourlyRate / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Durata:</span>
                  <span>{duration} minuti</span>
                </div>
                <div className="flex justify-between font-semibold text-lg">
                  <span>Totale:</span>
                  <span>€{(calculatePrice() / 100).toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  *Include commissione piattaforma (10%)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Book Button */}
          <Button 
            onClick={handleBooking} 
            disabled={loading || !selectedSubject || !selectedDate || !selectedTime}
            className="w-full"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Prenota e Paga €{(calculatePrice() / 100).toFixed(2)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}