'use client';

import { Wallet } from 'lucide-react';

export const TransferFromCard = () => (
  <div className="bg-[#2B2B8B] rounded-lg p-4 text-white">
    <p className="text-sm mb-3">Transfer from</p>
    <div className="flex items-end justify-between">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-white/40 rounded-full flex items-center justify-center">
          <Wallet className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="font-medium">9083888480</p>
          <p className="text-sm font-light">Balance ₦1,000,000</p>
        </div>
      </div>
      <span className="text-xs">Tier 3</span>
    </div>
  </div>
);
