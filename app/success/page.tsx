'use client'

import React, { useState } from 'react';
import { Check, X, Share, Download, User, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

const TransactionSuccess = () => {
  const [showDetails, setShowDetails] = useState(false);

  const transactionData = {
    amount: '135,000',
    recipient: 'Olakunle Chibuzor',
    recipientAccount: '9087652512',
    bank: 'Moniepoint MFB',
    reference: 'TXN123456789',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
    fee: '10.50',
    totalAmount: '135,010.50'
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="max-w-sm mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <Button size="icon" variant="ghost">
          <X className="h-5 w-5" />
        </Button>
        <div className="flex space-x-3">
          <Button size="icon" variant="ghost">
            <Share className="h-5 w-5" />
          </Button>
          <Button size="icon" variant="ghost">
            <Download className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="px-4 pb-4">
        {/* Success Icon and Message */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="h-7 w-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Transfer Successful
          </h1>
          <p className="text-gray-600">
            Your money has been sent successfully
          </p>
        </div>

        {/* Amount Display */}
        <div className="text-center mb-8">
          <p className="text-4xl font-bold text-gray-900">
            ₦{transactionData.amount}
          </p>
          <p className="text-gray-500 mt-1">
            sent to {transactionData.recipient}
          </p>
        </div>

        {/* Transaction Summary Card */}
        <div className="bg-primary/10 rounded-2xl p-4 mb-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
              <span className="text-lg font-semibold text-gray-700">OC</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{transactionData.recipient}</p>
              <p className="text-sm text-gray-600">{transactionData.recipientAccount}</p>
              <p className="text-sm text-gray-600">{transactionData.bank}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-gray-900">₦{transactionData.amount}</p>
              <p className="text-xs text-gray-500">{transactionData.date}</p>
            </div>
          </div>

          {/* Transaction Reference */}
          <div className="flex items-center justify-between py-2 border-t border-gray-200">
            <span className="text-sm text-gray-600">Reference</span>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-900">
                {transactionData.reference}
              </span>
              <button
                onClick={() => copyToClipboard(transactionData.reference)}
                className="p-1 hover:bg-gray-200 rounded"
              >
                <Copy className="h-3 w-3 text-gray-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Transaction Details Toggle */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full text-center text-blue-600 font-medium py-2 mb-4"
        >
          {showDetails ? 'Hide' : 'View'} transaction details
        </button>

        {/* Detailed Transaction Info */}
        {showDetails && (
          <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Amount</span>
              <span className="font-medium">₦{transactionData.amount}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Fee</span>
              <span className="font-medium">₦{transactionData.fee}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="font-semibold text-gray-900">Total</span>
              <span className="font-bold text-gray-900">₦{transactionData.totalAmount}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Status</span>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></div>
                Completed
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Date & Time</span>
              <span className="font-medium">{transactionData.date}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-3">
          <Link href="/">
            <Button size="lg" className="w-full">
              Send Another Transfer
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="lg" className="w-full">
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-sm font-medium text-gray-700 mb-4">Quick Actions</p>
          <div className="grid grid-cols-3 gap-4">
            <button className="flex flex-col items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                <Share className="h-5 w-5 text-gray-600" />
              </div>
              <span className="text-xs text-gray-600">Share Receipt</span>
            </button>
            <button className="flex flex-col items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                <Download className="h-5 w-5 text-gray-600" />
              </div>
              <span className="text-xs text-gray-600">Download</span>
            </button>
            <button className="flex flex-col items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                <User className="h-5 w-5 text-gray-600" />
              </div>
              <span className="text-xs text-gray-600">Add Contact</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionSuccess;