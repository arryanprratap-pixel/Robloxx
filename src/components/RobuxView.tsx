import React, { useState } from 'react';
import { Crown, Gift, Receipt, Sparkles } from 'lucide-react';
import {
  PaymentMethodType,
  RobuxPackage,
  RobuxTransaction,
} from '../types/roblox';
import { GoldenRobuxIcon, PremiumBadgeIcon } from './RobloxIcons';
import { RobuxCheckoutModal } from './RobuxCheckoutModal';

interface RobuxViewProps {
  robuxBalance: number;
  isPremium: boolean;
  transactions: RobuxTransaction[];
  redeemedPromoCodes: string[];
  onPurchaseComplete: (payload: {
    packageTitle: string;
    robuxAmount: number;
    price: string;
    paymentMethod: string;
    type: 'purchase' | 'promo' | 'premium';
    promoCode?: string;
  }) => void;
}

export const ROBUX_PACKAGES: RobuxPackage[] = [
  {
    id: 'rbx-400',
    robux: 400,
    price: '$4.99',
    subtitle: 'Starter Pack',
  },
  {
    id: 'rbx-800',
    robux: 800,
    price: '$9.99',
    subtitle: 'Standard Pack',
  },
  {
    id: 'rbx-1700',
    robux: 1700,
    price: '$19.99',
    subtitle: 'Value Tier',
    badge: 'Most Popular',
  },
  {
    id: 'rbx-4500',
    robux: 4500,
    price: '$49.99',
    subtitle: 'Creator Pack',
    badge: '+10% Bonus',
  },
  {
    id: 'rbx-10000',
    robux: 10000,
    price: '$99.99',
    subtitle: 'Studio Tier',
    badge: 'Best Value',
  },
  {
    id: 'rbx-22500',
    robux: 22500,
    price: '$199.99',
    subtitle: 'Mega Pack',
  },
];

export const RobuxView: React.FC<RobuxViewProps> = ({
  robuxBalance,
  isPremium,
  transactions,
  redeemedPromoCodes,
  onPurchaseComplete,
}) => {
  const [activeTab, setActiveTab] = useState<'buy' | 'transactions'>('buy');
  const [checkoutPkg, setCheckoutPkg] = useState<RobuxPackage | null>(null);
  const [initialMethod, setInitialMethod] =
    useState<PaymentMethodType>('card');

  const openPackageCheckout = (
    pkg: RobuxPackage,
    method: PaymentMethodType = 'card'
  ) => {
    setInitialMethod(method);
    setCheckoutPkg(pkg);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Banner */}
      <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white leading-none">
              Buy Robux
            </h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#232527] border border-white/[0.1] text-[12px] font-medium text-[#bdbebf]">
              Test Mode · Simulated Purchases
            </span>
          </div>
          <p className="text-[13px] text-[#8a8d93]">
            Purchase virtual test Robux packages, redeem promo codes, or test Robloxx Premium.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-[#111214] border border-white/[0.1] flex items-center gap-3">
            <GoldenRobuxIcon className="w-7 h-7" />
            <div>
              <p className="text-[11px] font-medium text-[#8a8d93]">
                Current Balance
              </p>
              <p className="text-[20px] font-bold text-white font-mono-tabular leading-tight">
                {robuxBalance.toLocaleString()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openPackageCheckout(ROBUX_PACKAGES[0], 'giftcard')}
            className="h-11 px-4 rounded-xl bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Gift className="w-4 h-4 text-amber-400" />
            <span>Redeem Code</span>
          </button>
        </div>
      </div>

      {/* Tabs: Buy Robux / My Transactions */}
      <div
        className="flex items-center border-b border-white/[0.08]"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'buy'}
          onClick={() => setActiveTab('buy')}
          className={`relative px-5 py-3 text-[14px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'buy'
              ? 'text-white'
              : 'text-[#8a8d93] hover:text-white'
          }`}
        >
          Buy Robux
          {activeTab === 'buy' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          onClick={() => setActiveTab('transactions')}
          className={`relative px-5 py-3 text-[14px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'transactions'
              ? 'text-white'
              : 'text-[#8a8d93] hover:text-white'
          }`}
        >
          <span>My Transactions</span>
          <span className="text-[12px] font-mono-tabular text-[#8a8d93]">
            ({transactions.length})
          </span>
          {activeTab === 'transactions' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white" />
          )}
        </button>
      </div>

      {activeTab === 'buy' ? (
        <div className="space-y-6">
          {/* Official-Style Robux Packages Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROBUX_PACKAGES.map((pkg) => {
              const isHighlighted =
                pkg.badge === 'Most Popular' || pkg.badge === 'Best Value';
              return (
                <div
                  key={pkg.id}
                  className={`relative bg-[#191b1d] rounded-xl p-5 flex flex-col justify-between gap-5 transition-colors border ${
                    isHighlighted
                      ? 'border-white/25 hover:border-white/40'
                      : 'border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] font-medium text-[#8a8d93]">
                        {pkg.subtitle}
                      </span>
                      {pkg.badge && (
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                            pkg.badge === 'Best Value'
                              ? 'bg-[#00b06f]/20 text-[#00b06f] border border-[#00b06f]/40'
                              : pkg.badge === 'Most Popular'
                              ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                              : 'bg-white/10 text-white border border-white/15'
                          }`}
                        >
                          {pkg.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <GoldenRobuxIcon className="w-9 h-9 shrink-0" />
                      <div>
                        <p className="text-[24px] font-extrabold text-white font-mono-tabular leading-tight">
                          {pkg.robux.toLocaleString()}
                        </p>
                        <p className="text-[12px] text-[#bdbebf] font-medium">
                          Robux
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPackageCheckout(pkg, 'card')}
                    className="w-full h-10 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-white font-bold text-[14px] font-mono-tabular transition-colors cursor-pointer flex items-center justify-center"
                  >
                    {pkg.price}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Roblox Premium Subscription Banner */}
          <div className="bg-[#191b1d] border border-white/[0.12] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#232527] border border-white/[0.1] flex items-center justify-center shrink-0">
                <PremiumBadgeIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[18px] font-bold text-white">
                    Robloxx Premium 1000
                  </h2>
                  {isPremium && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00b06f]">
                      <Crown className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#bdbebf]">
                  $9.99/month · +1,000 Robux Monthly &amp; 10% Bonus on Robux purchases
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onPurchaseComplete({
                  packageTitle: 'Robloxx Premium 1000 (Monthly)',
                  robuxAmount: 1000,
                  price: '$9.99/mo',
                  paymentMethod: 'Simulated Subscription',
                  type: 'premium',
                });
              }}
              className="h-11 px-5 rounded-lg bg-white hover:bg-[#e4e4e7] text-[#111214] font-bold text-[14px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isPremium
                  ? 'Grant Monthly +1,000 R$ (Test)'
                  : 'Subscribe (Test)'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        /* My Transactions Tab */
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl overflow-hidden">
          {transactions.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <Receipt
                className="w-8 h-8 text-[#52555a] mx-auto mb-2"
                strokeWidth={1.6}
              />
              <p className="text-[15px] font-semibold text-[#bdbebf]">
                No transactions yet
              </p>
              <p className="text-[13px] text-[#8a8d93] mt-1">
                Simulated Robux purchases, promo redemptions, and avatar item unlocks will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="sm:hidden divide-y divide-white/[0.08]">
                {transactions.map((tx) => (
                  <div key={`m-${tx.id}`} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-white truncate">
                        {tx.packageTitle}
                      </p>
                      <p className="text-[11px] text-[#8a8d93] mt-0.5 truncate">
                        {tx.date} · {tx.paymentMethod}
                      </p>
                      <p className="text-[10px] font-mono-tabular text-[#6e7178] mt-0.5">
                        #{tx.txCode}
                      </p>
                    </div>
                    <span
                      className={`text-[13px] font-bold font-mono-tabular shrink-0 ${
                        tx.robuxAmount >= 0
                          ? 'text-[#00b06f]'
                          : 'text-amber-300'
                      }`}
                    >
                      {tx.robuxAmount >= 0
                        ? `+${tx.robuxAmount.toLocaleString()} R$`
                        : `${tx.robuxAmount.toLocaleString()} R$`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[12px] font-semibold text-[#8a8d93]">
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-4">Package / Item</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-5 text-right">Transaction ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-[13px]">
                    {transactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3 px-5 text-[#8a8d93] font-mono-tabular whitespace-nowrap">
                          {tx.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {tx.packageTitle}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                            tx.robuxAmount >= 0
                              ? 'text-[#00b06f]'
                              : 'text-amber-300'
                          }`}
                        >
                          {tx.robuxAmount >= 0
                            ? `+${tx.robuxAmount.toLocaleString()} R$`
                            : `${tx.robuxAmount.toLocaleString()} R$`}
                        </td>
                        <td className="py-3 px-4 text-[#bdbebf] whitespace-nowrap">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3 px-5 text-right font-mono-tabular text-[12px] text-[#8a8d93] whitespace-nowrap">
                          {tx.txCode}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Checkout Modal */}
      <RobuxCheckoutModal
        selectedPackage={checkoutPkg}
        initialMethod={initialMethod}
        redeemedPromoCodes={redeemedPromoCodes}
        onClose={() => setCheckoutPkg(null)}
        onCompletePurchase={onPurchaseComplete}
      />
    </div>
  );
};
