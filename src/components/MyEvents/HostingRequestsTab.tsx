import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EventCard } from "./EventCard";
import { MyEvent } from "@/hooks/useMyEvents";
import { Building, CheckCircle, XCircle, MessageSquare, MapPin, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { usePaginatedHostingRequests } from "@/hooks/usePaginatedHostingRequests";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { useEventHostingRequests } from "@/hooks/useEventHostingRequests";
import { ActivityProfileCompletionModal } from "@/components/ActivityProfileCompletionModal";

interface HostingRequestsTabProps {}

export const HostingRequestsTab: React.FC<HostingRequestsTabProps> = () => {
  const { events, loading, hasMore, totalCount, loadMore, refetch } = usePaginatedHostingRequests({ pageSize: 10 });
  const { respondToRequest } = useEventHostingRequests();
  const { sentinelRef } = useInfiniteScroll({ 
    hasMore, 
    loading, 
    onLoadMore: loadMore 
  });
  const [processing, setProcessing] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [profileCompletionModal, setProfileCompletionModal] = useState({
    open: false,
    missingFields: [] as string[],
    pendingApproval: null as { eventId: string; requestId: string; activityId: string; eventTitle: string } | null
  });

  const handleApproveRequest = async (eventId: string, requestId: string, activityId: string, eventTitle: string) => {
    setProcessing(eventId);
    try {
      console.log('🚀 Starting atomic approval process for request:', requestId, 'event:', eventId);
      
      // Call the new atomic approval function
      const { data, error } = await supabase.rpc('approve_event_hosting_request', {
        p_request_id: requestId, // Use the actual request ID
        p_event_id: eventId,
        p_approver_id: activityId,
        p_response_message: 'Richiesta approvata'
      });

      if (error) {
        console.error('❌ Approval error:', error);
        throw error;
      }

      console.log('✅ Approval result:', data);

      const result = data as { success: boolean; error?: string; event_title?: string; action_needed?: string; missing_fields?: string[] };
      if (!result?.success) {
        // Handle profile completion needed
        if (result?.action_needed === 'complete_profile' && result?.missing_fields) {
          setProfileCompletionModal({
            open: true,
            missingFields: result.missing_fields,
            pendingApproval: { eventId, requestId, activityId, eventTitle }
          });
          return;
        }
        throw new Error(result?.error || 'Approval failed');
      }

      toast.success(`✅ Richiesta approvata! L'evento "${eventTitle}" è ora pubblicato e visibile a tutti.`);
      
      // Force immediate refresh to remove from pending requests
      refetch();
    } catch (error) {
      console.error('Error approving request:', error);
      const errorMessage = error.message || 'Errore nell\'approvazione della richiesta';
      toast.error(`⚠️ ${errorMessage}`);
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectRequest = async () => {
    if (!selectedEventId) return;
    
    const event = events.find(e => e.id === selectedEventId);
    if (!event) return;

    setProcessing(selectedEventId);
    try {
      console.log('🚀 Starting atomic rejection process for event:', selectedEventId);
      
      // Call the new atomic rejection function
      const { data, error } = await supabase.rpc('reject_event_hosting_request', {
        p_request_id: event.request_id, // Use the actual request ID
        p_event_id: selectedEventId,
        p_approver_id: event.activity_id!,
        p_response_message: rejectReason || 'Richiesta rifiutata'
      });

      if (error) {
        console.error('❌ Rejection error:', error);
        throw error;
      }

      console.log('✅ Rejection result:', data);

      const result = data as { success: boolean; error?: string };
      if (!result?.success) {
        throw new Error(result?.error || 'Rejection failed');
      }

      toast.success(`❌ Richiesta per "${event.title}" rifiutata`);
      refetch();
      setRejectDialogOpen(false);
      setRejectReason('');
      setSelectedEventId(null);
    } catch (error) {
      console.error('Error rejecting request:', error);
      const errorMessage = error.message || 'Errore nel rifiuto della richiesta';
      toast.error(`⚠️ ${errorMessage}`);
    } finally {
      setProcessing(null);
    }
  };

  const handleProfileCompleted = () => {
    setProfileCompletionModal(prev => ({ ...prev, open: false }));
    
    // Auto-retry the approval if there was a pending one
    const pending = profileCompletionModal.pendingApproval;
    if (pending) {
      setTimeout(() => {
        handleApproveRequest(pending.eventId, pending.requestId, pending.activityId, pending.eventTitle);
      }, 500);
    }
  };

  // Separate pending and processed requests
  const pendingRequests = events.filter(event => 
    event.hosting_request_status === 'pending'
  );
  
  const processedRequests = events.filter(event => 
    event.hosting_request_status !== 'pending'
  );

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <div className="h-48 bg-muted rounded-t-lg"></div>
            <div className="p-6 space-y-4">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
              <div className="flex gap-2">
                <div className="h-8 bg-muted rounded flex-1"></div>
                <div className="h-8 bg-muted rounded flex-1"></div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Building className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Nessuna richiesta di hosting</h3>
          <p className="text-muted-foreground">
            Quando qualcuno richiederà di ospitare un evento presso la tua attività, apparirà qui
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div>
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-orange-600">Richieste in Attesa</h3>
            <p className="text-sm text-muted-foreground">
              {pendingRequests.length} di {totalCount} richieste totali (in attesa)
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingRequests.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                showActions
                actions={
                  <div className="flex gap-1 w-full">
                    <Button
                      size="sm"
                      onClick={(e: any) => {
                        e.stopPropagation();
                        handleApproveRequest(event.id, event.request_id, event.activity_id!, event.title);
                      }}
                      disabled={processing === event.id}
                      className="bg-green-600 hover:bg-green-700 text-white flex-1"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      {processing === event.id ? '...' : 'Approva'}
                    </Button>
                    
                    <Dialog open={rejectDialogOpen && selectedEventId === event.id} onOpenChange={(open) => {
                      if (!open) {
                        setRejectDialogOpen(false);
                        setSelectedEventId(null);
                        setRejectReason('');
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={(e: any) => {
                            e.stopPropagation();
                            setSelectedEventId(event.id);
                            setRejectDialogOpen(true);
                          }}
                          disabled={processing === event.id}
                          className="flex-1"
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Rifiuta
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Rifiuta Richiesta</DialogTitle>
                          <DialogDescription>
                            Stai per rifiutare la richiesta per "{event.title}". Puoi fornire un motivo opzionale.
                          </DialogDescription>
                        </DialogHeader>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Motivo del rifiuto (opzionale)</label>
                            <Textarea
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Es: La sede non è disponibile in quella data, l'evento non è adatto al nostro spazio..."
                              className="mt-1"
                              rows={3}
                            />
                          </div>
                        </div>

                        <DialogFooter>
                          <Button 
                            variant="outline" 
                            onClick={() => {
                              setRejectDialogOpen(false);
                              setSelectedEventId(null);
                              setRejectReason('');
                            }}
                            disabled={processing === event.id}
                          >
                            Annulla
                          </Button>
                          <Button 
                            variant="destructive" 
                            onClick={handleRejectRequest}
                            disabled={processing === event.id}
                          >
                            {processing === event.id ? 'Rifiutando...' : 'Rifiuta Richiesta'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                }
              />
            ))}
          </div>
          
          {/* Infinite scroll sentinel for pending requests */}
          {hasMore && pendingRequests.length > 0 && (
            <div ref={sentinelRef} className="py-4 text-center">
              {loading && <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>}
            </div>
          )}
        </div>
      )}

      {/* Processed Requests */}
      {processedRequests.length > 0 && (
        <div>
          <div className="mb-6">
            <h3 className="text-xl font-semibold">Storico Richieste</h3>
            <p className="text-sm text-muted-foreground">
              {processedRequests.length} richiesta{processedRequests.length !== 1 ? 'e' : ''} processata{processedRequests.length !== 1 ? 'e' : ''}
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {processedRequests.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                className="opacity-75"
              />
            ))}
          </div>
        </div>
      )}

      {/* Profile Completion Modal */}
      <ActivityProfileCompletionModal 
        open={profileCompletionModal.open}
        onOpenChange={(open) => {
          if (!open) {
            setProfileCompletionModal(prev => ({ ...prev, open: false, pendingApproval: null }));
          }
        }}
        missingFields={profileCompletionModal.missingFields}
        onCompleted={handleProfileCompleted}
        eventTitle={profileCompletionModal.pendingApproval?.eventTitle}
      />
    </div>
  );
};