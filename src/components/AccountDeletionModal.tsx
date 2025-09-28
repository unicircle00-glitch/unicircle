import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface AccountDeletionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
}

export const AccountDeletionModal = ({ open, onClose, onConfirm, loading }: AccountDeletionModalProps) => {
  const [step, setStep] = useState<'first' | 'second'>('first');
  const [confirmationText, setConfirmationText] = useState('');
  const [secondConfirmation, setSecondConfirmation] = useState(false);

  const handleClose = () => {
    if (!loading) {
      setStep('first');
      setConfirmationText('');
      setSecondConfirmation(false);
      onClose();
    }
  };

  const handleFirstConfirm = () => {
    if (confirmationText.toUpperCase() === 'ELIMINA') {
      setStep('second');
    }
  };

  const handleFinalConfirm = () => {
    if (secondConfirmation) {
      onConfirm();
    }
  };

  const handleBack = () => {
    setStep('first');
    setSecondConfirmation(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === 'first' ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                Eliminare definitivamente l'account?
              </DialogTitle>
              <DialogDescription className="text-left">
                Questa azione è permanente e non può essere annullata. Tutti i tuoi dati verranno eliminati:
                <ul className="mt-2 space-y-1 text-sm">
                  <li>• I tuoi eventi verranno annullati</li>
                  <li>• Le partecipazioni agli eventi verranno rimosse</li>
                  <li>• Le chat e i messaggi verranno anonimizzati</li>
                  <li>• Le connessioni con altri utenti verranno rimosse</li>
                  <li>• Il profilo tutor verrà disattivato</li>
                </ul>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Alert className="border-destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Per confermare, digita <strong>ELIMINA</strong> nel campo sottostante.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="confirmation">Conferma eliminazione</Label>
                <Input
                  id="confirmation"
                  value={confirmationText}
                  onChange={(e) => setConfirmationText(e.target.value)}
                  placeholder="Digita ELIMINA"
                  className="border-destructive focus-visible:ring-destructive"
                />
              </div>
            </div>

            <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
              <Button variant="outline" onClick={handleClose} disabled={loading}>
                Annulla
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleFirstConfirm}
                disabled={confirmationText.toUpperCase() !== 'ELIMINA' || loading}
              >
                Continua
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                Conferma finale
              </DialogTitle>
              <DialogDescription>
                Sei sicuro di voler eliminare definitivamente il tuo account? 
                Questa azione rimuoverà il tuo accesso e tutti i tuoi dati.
              </DialogDescription>
            </DialogHeader>

            <Alert className="border-destructive bg-destructive/5">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <AlertDescription className="text-destructive">
                <strong>Ultima conferma:</strong> Una volta eliminato, non potrai più recuperare il tuo account o i tuoi dati.
              </AlertDescription>
            </Alert>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="finalConfirm"
                checked={secondConfirmation}
                onChange={(e) => setSecondConfirmation(e.target.checked)}
                className="rounded border-destructive text-destructive focus:ring-destructive"
              />
              <Label htmlFor="finalConfirm" className="text-sm">
                Confermo di voler eliminare definitivamente il mio account
              </Label>
            </div>

            <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
              <Button variant="outline" onClick={handleBack} disabled={loading}>
                Indietro
              </Button>
              <Button variant="outline" onClick={handleClose} disabled={loading}>
                Annulla
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleFinalConfirm}
                disabled={!secondConfirmation || loading}
              >
                {loading ? 'Eliminazione...' : 'Elimina Account'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};