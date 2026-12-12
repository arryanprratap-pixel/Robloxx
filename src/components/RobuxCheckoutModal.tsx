import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Gift,
  Loader2,
  ShieldAlert,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { PaymentMethodType, RobuxPackage } from '../types/roblox';
import { GoldenRobuxIcon } from './RobloxIcons';

interface RobuxCheckoutModalProps {
  selectedPackage: RobuxPackage | null;
  initialMethod?: PaymentMethodType;
  redeemedPromoCodes: string[];
  onClose: () => void;
  onCompletePurchase: (payload: {
    packageTitle: string;
    robuxAmount: number;
    price: string;
    paymentMethod: string;
    type: 'purchase' | 'promo' | 'premium';
    promoCode?: string;
  }) => void;
}

const PROMO_CODES: Record<string, { robux: number; label: string }> = {
  ROBLOX100: { robux: 100, label: 'Starter Promo (+100 Robux)' },
  FREE500: { robux: 500, label: 'Bonus Gift Code (+500 Robux)' },
};

const PAYMENT_TABS: {
  id: PaymentMethodType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'gpay', label: 'Google Pay', icon: Smartphone },
  { id: 'upi', label: 'UPI / Wallet', icon: Wallet },
  { id: 'giftcard', label: 'Gift Card', icon: Gift },
];

export const RobuxCheckoutModal: React.FC<RobuxCheckoutModalProps> = ({
  selectedPackage,
  initialMethod = 'card',
  redeemedPromoCodes,
  onClose,
  onCompletePurchase,
}) => {
  const [method, setMethod] = useState<PaymentMethodType>(initialMethod);
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [upiId, setUpiId] = useState('testuser@okaxis');
  const [promoInput, setPromoInput] = useState('');
  const [error, setError] = useState('');
  const [stage, setStage] = useState<'form' | 'processing' | 'success'>('form');
  const [grantedAmount, setGrantedAmount] = useState(0);

  useEffect(() => {
    if (selectedPackage) {
      setMethod(initialMethod);
      setStage('form');
      setError('');
      setPromoInput('');
      setGrantedAmount(selectedPackage.robux);
    }
  }, [selectedPackage, initialMethod]);

  if (!selectedPackage) return null;

  const isGiftCard = method === 'giftcard';
  const normalizedCode = promoInput.trim().toUpperCase();

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isGiftCard) {
      if (!normalizedCode) {
        setError('Enter a test promo code such as ROBLOX100 or FREE500.');
        return;
      }
      const promo = PROMO_CODES[normalizedCode];
      if (!promo) {
        setError(
          'Invalid gift card code. Try ROBLOX100 (+100 R$) or FREE500 (+500 R$).'
        );
        return;
      }
      if (redeemedPromoCodes.includes(normalizedCode)) {
        setError(`Code ${normalizedCode} has already been redeemed on this account.`);
        return;
      }

      setStage('processing');
      await new Promise((r) => setTimeout(r, 1200));
      setGrantedAmount(promo.robux);
      onCompletePurchase({
        packageTitle: `Gift Card (${normalizedCode})`,
        robuxAmount: promo.robux,
        price: '$0.00',
        paymentMethod: 'Robloxx Gift Card',
        type: 'promo',
        promoCode: normalizedCode,
      });
      setStage('success');
      return;
    }

    if (method === 'card' && (!cardNumber.trim() || !cardExpiry.trim() || !cardCvc.trim())) {
      setError('Please complete the test card details.');
      return;
    }

    if (method === 'upi' && !upiId.trim()) {
      setError('Please enter a simulated UPI or Wallet ID.');
      return;
    }

    const methodLabel =
      method === 'card'
        ? 'Credit/Debit (•••• 4242)'
        : method === 'gpay'
        ? 'Google Pay (Test)'
        : 'UPI / Wallet (Test)';

    setStage('processing');
    await new Promise((r) => setTimeout(r, 1200));
    setGrantedAmount(selectedPackage.robux);
    onCompletePurchase({
      packageTitle:
        selectedPackage.id === 'premium-1000'
          ? 'Robloxx Premium 1000'
          : `${selectedPackage.robux.toLocaleString()} Robux`,
      robuxAmount: selectedPackage.robux,
      price: selectedPackage.price,
      paymentMethod: methodLabel,
      type: selectedPackage.id === 'premium-1000' ? 'premium' : 'purchase',
    });
    setStage('success');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={stage === 'processing' ? undefined : onClose}
    >
      <div
        className="w-full max-w-[490px] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 id="checkout-modal-title" className="text-[16px] font-bold text-white">
            {stage === 'success' ? 'Purchase Complete' : 'Robloxx Checkout'}
          </h2>
          {stage !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {stage === 'success' ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#00b06f]/15 border border-[#00b06f]/40 flex items-center justify-center mx-auto text-[#00b06f] animate-[pulse_0.9s_ease-out_1]">
              <CheckCircle2 className="w-9 h-9" strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-[20px] font-bold text-white">
                +{grantedAmount.toLocaleString()} Robux Added!
              </h3>
              <p className="text-[13px] text-[#bdbebf] mt-1">
                Your simulated test transaction succeeded and your Robux balance has been updated.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[14px] font-bold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="p-5 space-y-4">
            {/* Package Summary Banner */}
            <div className="p-4 rounded-lg bg-[#111214] border border-white/[0.08] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <GoldenRobuxIcon className="w-8 h-8 shrink-0" />
                <div>
                  <p className="text-[15px] font-bold text-white font-mono-tabular">
                    {isGiftCard
                      ? 'Redeem Gift Card'
                      : selectedPackage.id === 'premium-1000'
                      ? 'Robloxx Premium 1000'
                      : `${selectedPackage.robux.toLocaleString()} Robux`}
                  </p>
                  <p className="text-[12px] text-[#8a8d93]">
                    {isGiftCard
                      ? 'Enter ROBLOX100 or FREE500'
                      : selectedPackage.subtitle}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[18px] font-bold text-white font-mono-tabular">
                  {isGiftCard ? '$0.00' : selectedPackage.price}
                </p>
              </div>
            </div>

            {/* Simulated Payment Notice */}
            <div className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[12px] text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Simulated Payment — No Real Money Charged</span>
            </div>

            {/* Payment Method Tabs */}
            <div className="space-y-2">
              <span className="block text-[12px] font-semibold text-[#bdbebf]">
                Payment Method
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {PAYMENT_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = method === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      disabled={stage === 'processing'}
                      onClick={() => {
                        setMethod(tab.id);
                        setError('');
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-[12px] font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#232527] border-white text-white'
                          : 'bg-[#111214] border-white/[0.08] text-[#8a8d93] hover:text-white hover:border-white/25'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate w-full text-center">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Method-Specific Form */}
            {method === 'card' && (
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <label className="block text-[12px] font-medium text-[#8a8d93]">
                    Test Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    disabled={stage === 'processing'}
                    className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] font-mono-tabular text-white focus:outline-none focus:border-white/40"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[12px] font-medium text-[#8a8d93]">
                      Expiry
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      disabled={stage === 'processing'}
                      className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] font-mono-tabular text-white focus:outline-none focus:border-white/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[12px] font-medium text-[#8a8d93]">
                      CVC
                    </label>
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      disabled={stage === 'processing'}
                      className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] font-mono-tabular text-white focus:outline-none focus:border-white/40"
                    />
                  </div>
                </div>
              </div>
            )}

            {method === 'gpay' && (
              <div className="p-3.5 rounded-lg bg-[#111214] border border-white/[0.08] text-[13px] text-[#bdbebf] space-y-1">
                <p className="font-semibold text-white">
                  Google Pay Express (Test Sandbox)
                </p>
                <p className="text-[12px] text-[#8a8d93]">
                  Linked test wallet: google.test@pay.example • Instant approval
                </p>
              </div>
            )}

            {method === 'upi' && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[12px] font-medium text-[#8a8d93]">
                  UPI ID / Digital Wallet Handle
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  disabled={stage === 'processing'}
                  placeholder="username@bank"
                  className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] font-mono-tabular text-white focus:outline-none focus:border-white/40"
                />
              </div>
            )}

            {method === 'giftcard' && (
              <div className="space-y-2 pt-1">
                <label className="block text-[12px] font-medium text-[#8a8d93]">
                  Robloxx Gift Card / Promo Code
                </label>
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={stage === 'processing'}
                  placeholder="Enter ROBLOX100 or FREE500"
                  className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] font-mono-tabular uppercase text-white placeholder:normal-case placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
                />
                <div className="flex flex-wrap gap-2 text-[11px] text-[#8a8d93]">
                  <span>Test codes:</span>
                  {(['ROBLOX100', 'FREE500'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setPromoInput(code);
                        setError('');
                      }}
                      className="text-white underline hover:text-[#00b06f] cursor-pointer font-mono-tabular"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-[12px] font-medium text-red-400">
                {error}
              </p>
            )}

            {/* Complete Purchase Button (#00b06f) */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={stage === 'processing'}
                className="w-full h-11 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {stage === 'processing' && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>
                  {stage === 'processing'
                    ? 'Processing Simulated Payment...'
                    : isGiftCard
                    ? 'Redeem Code'
                    : `Complete Purchase (${selectedPackage.price})`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
