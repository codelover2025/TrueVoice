'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface IProps {
  amount: string;
  onChange: (value: string) => void;
};

export const TransferAmountInput = ({ amount, onChange }: IProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const numericOnly = raw.replace(/[^0-9]/g, '');
    const cleaned = numericOnly.replace(/^0+(?!$)/, '');
    const formatted = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    onChange(formatted);
  };

  return (
    <div className="space-y-2">
      <Label className="font-semibold">Transfer amount</Label>
      <div className="relative">
        <span className="absolute left-0 top-[50%] -translate-y-[48%] text-2xl font-medium">₦</span>
        <Input
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={handleChange}
          className="text-2xl font-medium bg-transparent border-none outline-none pl-7 w-full shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder="0"
        />
      </div>
    </div>
  );
};
