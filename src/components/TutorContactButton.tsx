import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface TutorContactButtonProps {
  tutorId: string;
  tutorName: string;
  hourlyRate: number;
}

export function TutorContactButton({ tutorId, tutorName, hourlyRate }: TutorContactButtonProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleContact = () => {
    if (!user) {
      toast.error("Devi effettuare l'accesso per contattare un tutor");
      navigate('/auth');
      return;
    }

    // Navigate to tutor's profile where user can send a message
    navigate(`/profilo-utente/${tutorId}`);
  };

  return (
    <Button onClick={handleContact} className="w-full">
      <MessageCircle className="w-4 h-4 mr-2" />
      Contatta Tutor
    </Button>
  );
}