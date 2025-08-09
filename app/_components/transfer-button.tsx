'use client';

import { Button } from '@/components/ui/button';

interface IProps {
  disabled?: boolean;
  onClick?: () => void;
}

export const TransferButton = ({ disabled, onClick }: IProps) => (
  <div className="fixed bottom-0 left-0 right-0">
    <div className="max-w-sm mx-auto p-4 pb-8 bg-white">
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        disabled={disabled}
        onClick={() => onClick?.()}
      >
        Continue
      </Button>
    </div>
  </div>
);
