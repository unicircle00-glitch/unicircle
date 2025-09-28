import { CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerifiedBadgeProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const VerifiedBadge = ({ className, size = "md" }: VerifiedBadgeProps) => {
  const sizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5", 
    lg: "w-6 h-6"
  };

  return (
    <CheckCircle 
      className={cn(
        "text-blue-500 fill-blue-500", 
        sizes[size],
        className
      )} 
      aria-label="Profilo verificato"
    />
  );
};

export default VerifiedBadge;