'use client';

import { Textarea } from '@/components/ui/textarea';

interface IProps {
  value: string;
  onChange: (value: string) => void;
};

export const TransferDescription = ({ value, onChange }: IProps) => (
  <Textarea
    placeholder="Add description"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="bg-gray-100 rounded-lg placeholder-gray-500 border-none outline-none p-4 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 h-[150px] resize-none"
  />
);
