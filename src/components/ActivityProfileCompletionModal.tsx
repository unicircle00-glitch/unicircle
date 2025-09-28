import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, MapPin, ExternalLink, Edit3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ActivityProfileEditDrawer } from "./ActivityProfileEditDrawer";

interface ActivityProfileCompletionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  missingFields: string[];
  onCompleted: () => void;
  eventTitle?: string;
}

export const ActivityProfileCompletionModal = ({
  open,
  onOpenChange,
  missingFields,
  onCompleted,
  eventTitle
}: ActivityProfileCompletionModalProps) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const handleOpenDrawer = () => {
    setDrawerOpen(true);
  };

  const handleDrawerComplete = () => {
    setDrawerOpen(false);
    onOpenChange(false);
    onCompleted();
  };

  const handleGoToProfile = () => {
    onOpenChange(false);
    navigate('/attivita/mio-profilo/modifica');
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-full">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <DialogTitle>Profilo incompleto</DialogTitle>
                <DialogDescription>
                  {eventTitle ? `Per approvare "${eventTitle}" devi` : "Per approvare eventi devi"} completare il profilo sede
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium text-orange-900">Campi mancanti:</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {missingFields.map((field, index) => (
                  <Badge key={index} variant="secondary" className="bg-orange-100 text-orange-800 border-orange-300">
                    {field}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              <p className="mb-2">
                📍 <strong>Perché è necessario:</strong> L'indirizzo completo con coordinate GPS viene sincronizzato con l'evento per mostrarlo correttamente sulla mappa e permettere agli utenti di trovarti facilmente.
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annulla
            </Button>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button 
                variant="default" 
                onClick={handleOpenDrawer}
                className="flex-1 sm:flex-none"
              >
                <Edit3 className="h-4 w-4 mr-2" />
                Completa qui
              </Button>
              <Button 
                variant="secondary" 
                onClick={handleGoToProfile}
                className="flex-1 sm:flex-none"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Vai al profilo
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inline profile editing drawer */}
      <ActivityProfileEditDrawer 
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCompleted={handleDrawerComplete}
        focusOnAddress={true}
      />
    </>
  );
};