'use client';

import { ChevronLeft } from 'lucide-react';

export const TransferHeader = () => (
  <div className="flex items-center justify-between p-4">
    <ChevronLeft className="h-6 w-6 text-gray-600" />
    <h1 className="text-lg font-semibold">Transfer</h1>
    <div className="w-6" />
  </div>
);
