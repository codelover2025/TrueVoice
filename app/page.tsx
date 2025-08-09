'use client';

import React, { useState } from 'react';
import { TransferHeader } from './_components/transfer-header';
import { TransferFromCard } from './_components/transfer-from-card';
import { TransferAmountInput } from './_components/transfer-amount-input';
import { TransferToCard } from './_components/transfer-to-card';
import { TransferDescription } from './_components/transfer-description';
import { TransferButton } from './_components/transfer-button';
import { VerificationDrawer } from './_components/verification-drawer';

const TransferInterface = () => {
  const [amount, setAmount] = useState('135,000');
  const [description, setDescription] = useState('');
  const [verificationDisplay, setVerificationDisplay] = useState(false);

  return (
    <div className="max-w-sm mx-auto bg-white min-h-screen py-4">
      <TransferHeader />
      <div className="p-4 space-y-6">
        <TransferFromCard />
        <TransferAmountInput
          amount={amount}
          onChange={setAmount}
        />
        <TransferToCard />
        <TransferDescription
          value={description}
          onChange={setDescription}
        />
      </div>
      <TransferButton
        disabled={!amount || !+(amount.replaceAll(',', ''))}
        onClick={() => setVerificationDisplay(true)}
      />
      <VerificationDrawer
        open={verificationDisplay}
      />
    </div>
  );
};

export default TransferInterface;
