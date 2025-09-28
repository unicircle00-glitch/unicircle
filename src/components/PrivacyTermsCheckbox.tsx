import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface PrivacyTermsCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string;
}

const PrivacyTermsCheckbox: React.FC<PrivacyTermsCheckboxProps> = ({
  checked,
  onCheckedChange,
  error
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-start space-x-2">
        <Checkbox
          id="privacy-terms"
          checked={checked}
          onCheckedChange={onCheckedChange}
          className="mt-1"
        />
        <Label 
          htmlFor="privacy-terms" 
          className="text-sm leading-relaxed cursor-pointer"
        >
          Dichiaro di aver letto e accettato i{' '}
          <a 
            href="/terms-of-service" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary underline hover:text-primary/80"
          >
            Termini e Condizioni
          </a>
          , la{' '}
          <a 
            href="/privacy-policy" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary underline hover:text-primary/80"
          >
            Privacy Policy
          </a>
          {' '}e la{' '}
          <a 
            href="/privacy-policy#cookie-policy" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary underline hover:text-primary/80"
          >
            Cookie Policy
          </a>
        </Label>
      </div>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
};

export default PrivacyTermsCheckbox;