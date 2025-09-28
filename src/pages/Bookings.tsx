import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, Calendar, Clock, User, BookOpen, Euro, Phone } from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";

interface Booking {
  id: string;
  subject: string;
  duration_minutes: number;
  session_date: string;
  session_end: string;
  status: string;
  amount_euros: number;
  currency: string;
  is_student: boolean;
  other_user_name: string;
  created_at: string;
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("as_student");

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user, activeTab]);

  const fetchBookings = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Use secure RPC function instead of direct table access
      const { data, error } = await supabase
        .rpc('get_booking_summary', { user_id_param: user.id });

      if (error) {
        console.error("Error fetching bookings:", error);
        toast.error("Errore nel caricamento delle prenotazioni");
        return;
      }

      // Filter based on active tab (is_student indicates the user's role in the booking)
      const filteredBookings = (data || []).filter(booking => {
        if (activeTab === "as_student") {
          return booking.is_student === true;
        } else {
          return booking.is_student === false;
        }
      });

      setBookings(filteredBookings);
    } catch (error) {
      console.error("Error:", error);
      toast.error("Errore nel caricamento delle prenotazioni");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge variant="default" className="bg-green-500">Confermata</Badge>;
      case "pending":
        return <Badge variant="secondary">In attesa</Badge>;
      case "cancelled":
        return <Badge variant="outline">Annullata</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatPrice = (euros: number) => {
    return `€${euros.toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Le mie prenotazioni</h1>
          <p className="text-muted-foreground">
            Gestisci le tue lezioni private come studente e tutor
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="as_student">Come Studente</TabsTrigger>
            <TabsTrigger value="as_tutor">Come Tutor</TabsTrigger>
          </TabsList>

          <TabsContent value="as_student" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Lezioni che hai prenotato con altri tutor
            </div>
            {bookings.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Non hai ancora prenotato nessuna lezione</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {bookings.map((booking) => (
                  <Card key={booking.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            {booking.other_user_name || "Tutor"}
                          </CardTitle>
                          <CardDescription>
                            Lezione di {booking.subject} • {booking.duration_minutes} minuti
                          </CardDescription>
                        </div>
                        {getStatusBadge(booking.status)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{format(new Date(booking.session_date), "dd MMMM yyyy", { locale: it })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{format(new Date(booking.session_date), "HH:mm")} - {format(new Date(booking.session_end), "HH:mm")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Euro className="h-4 w-4 text-muted-foreground" />
                          <span>{formatPrice(booking.amount_euros)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Stato:</span>
                          <span className="font-medium">{booking.status === 'confirmed' ? 'Confermata' : 'In attesa'}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="as_tutor" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Lezioni prenotate dai tuoi studenti
            </div>
            {bookings.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Non hai ancora ricevuto nessuna prenotazione</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {bookings.map((booking) => (
                  <Card key={booking.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            {booking.other_user_name || "Studente"}
                          </CardTitle>
                          <CardDescription>
                            Lezione di {booking.subject} • {booking.duration_minutes} minuti
                          </CardDescription>
                        </div>
                        {getStatusBadge(booking.status)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{format(new Date(booking.session_date), "dd MMMM yyyy", { locale: it })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{format(new Date(booking.session_date), "HH:mm")} - {format(new Date(booking.session_end), "HH:mm")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Euro className="h-4 w-4 text-muted-foreground" />
                          <span>{formatPrice(booking.amount_euros)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Stato:</span>
                          <span className="font-medium">{booking.status === 'confirmed' ? 'Confermata' : 'In attesa'}</span>
                        </div>
                      </div>
                      {booking.status === 'confirmed' && (
                        <div className="mt-4 p-3 bg-green-50 rounded-lg">
                          <p className="text-sm text-green-800">
                            ✅ Lezione confermata - Il pagamento è stato processato
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}