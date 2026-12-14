import React, { useState, useEffect, useRef } from 'react';
import { cbeApi } from '../../services/cbeApi.js';
import { parentService } from '../../services/parentService.js';
import { SUBSCRIPTION_PLANS, SubscriptionPlanId } from '../../types/subscription.js';
import { sound } from '../../utils/soundEffects.js';
import { ParentGate } from '../common/ParentGate.js';
import { isTwaEnvironment, getReferralShareUrl } from '../../utils/twaDetection.js';

interface Props {
  parentUserId?: string;
  studentId?: string;
  onSubscriptionUpdated?: () => void;
}

export const ParentBillingSection: React.FC<Props> = ({
  parentUserId,
  studentId,
  onSubscriptionUpdated
}) => {
  const [plans, setPlans] = useState<any[]>(Object.values(SUBSCRIPTION_PLANS));
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>('MONTHLY');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [subscription, setSubscription] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [referral, setReferral] = useState<any>(null);
  const [referralInput, setReferralInput] = useState('');
  const [referralFeedback, setReferralFeedback] = useState<string | null>(null);

  const [isSubmittingStk, setIsSubmittingStk] = useState(false);
  const [activeCheckoutId, setActiveCheckoutId] = useState<string | null>(null);
  const [stkStatusMessage, setStkStatusMessage] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoadingBilling, setIsLoadingBilling] = useState(true);
  const [billingLoadError, setBillingLoadError] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  // Free trial activation state (start_trial RPC)
  const [isStartingTrial, setIsStartingTrial] = useState(false);
  const [trialFeedback, setTrialFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    loadBillingData();
  }, [parentUserId, studentId]);

  const loadBillingData = async () => {
    setIsLoadingBilling(true);
    setBillingLoadError(null);
    try {
      const subRes = await cbeApi.getCurrentSubscription(parentUserId || studentId);
      if (!isMountedRef.current) return;
      setSubscription(subRes.subscription);

      const txRes = await cbeApi.getPaymentHistory();
      if (!isMountedRef.current) return;
      setTransactions(txRes.transactions || []);

      const refRes = await cbeApi.getMyReferralCode();
      if (!isMountedRef.current) return;
      setReferral(refRes);
    } catch (err: any) {
      console.warn('Failed to load billing details:', err);
      if (isMountedRef.current) {
        setBillingLoadError(err?.message || 'Could not load subscription and billing details.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoadingBilling(false);
      }
    }
  };

  const handleInitiateStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStkStatusMessage(null);
    setPaymentSuccess(false);

    if (!phoneNumber.trim()) {
      setErrorMsg('Please enter a valid Safaricom phone number.');
      return;
    }

    try {
      sound.playClick();
      setIsSubmittingStk(true);
      const res = await cbeApi.initiateMpesaStkPush(phoneNumber, selectedPlanId, studentId);

      if (res.success && res.checkoutRequestId) {
        setActiveCheckoutId(res.checkoutRequestId);
        setStkStatusMessage(
          'STK Push sent! Please check your Safaricom phone and enter your M-Pesa PIN.'
        );

        // Start polling for payment completion
        pollPaymentStatus(res.checkoutRequestId);
      } else {
        setErrorMsg(res.customerMessage || 'Failed to dispatch M-Pesa prompt.');
        setIsSubmittingStk(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'M-Pesa payment initiation failed.');
      setIsSubmittingStk(false);
    }
  };

  const pollPaymentStatus = (checkoutId: string) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    let attempts = 0;
    const maxAttempts = 15; // 30 seconds max polling

    const stopPolling = () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };

    pollIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current) {
        stopPolling();
        return;
      }
      attempts++;
      try {
        const statusRes = await cbeApi.checkPaymentStatus(checkoutId);
        if (!isMountedRef.current) {
          stopPolling();
          return;
        }

        if (statusRes.status === 'SUCCESS') {
          stopPolling();
          setIsSubmittingStk(false);
          setActiveCheckoutId(null);
          setPaymentSuccess(true);
          sound.playCorrect();
          setStkStatusMessage(
            `Payment confirmed! M-Pesa Receipt: ${statusRes.mpesaReceiptNumber}. Jifuno Premium is now active! 🎉`
          );
          loadBillingData();
          onSubscriptionUpdated?.();
        } else if (statusRes.status === 'FAILED') {
          stopPolling();
          setIsSubmittingStk(false);
          setActiveCheckoutId(null);
          setErrorMsg(statusRes.failureReason || 'M-Pesa transaction was cancelled or declined.');
        } else if (attempts >= maxAttempts) {
          stopPolling();
          setIsSubmittingStk(false);
          setStkStatusMessage('Still waiting for Safaricom confirmation. If you entered your PIN, access will unlock automatically in a few seconds.');
          loadBillingData();
        }
      } catch (pollErr) {
        if (attempts >= maxAttempts) stopPolling();
      }
    }, 2000);
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralInput.trim()) return;

    try {
      sound.playClick();
      setReferralFeedback(null);
      const res = await cbeApi.applyReferralCode(referralInput.trim());
      if (res.success) {
        sound.playCorrect();
        setReferralFeedback(res.message);
        setReferralInput('');
        loadBillingData();
        onSubscriptionUpdated?.();
      } else {
        setReferralFeedback(`Error: ${res.message}`);
      }
    } catch (err: any) {
      setReferralFeedback(`Error: ${err.message || 'Failed to apply code'}`);
    }
  };

  const handleStartTrial = async () => {
    setIsStartingTrial(true);
    setTrialFeedback(null);
    sound.playClick();
    try {
      const res = await parentService.startTrial(studentId || parentUserId);
      if (res.success) {
        sound.playCorrect();
        setTrialFeedback({ success: true, message: res.message });
        await loadBillingData();
        onSubscriptionUpdated?.();
      } else {
        sound.playIncorrect();
        setTrialFeedback({
          success: false,
          message: res.message || res.error?.message || 'Could not start free trial.'
        });
      }
    } catch (err: any) {
      sound.playIncorrect();
      setTrialFeedback({
        success: false,
        message: err?.message || 'Unexpected error starting free trial.'
      });
    } finally {
      setIsStartingTrial(false);
    }
  };

  const daysRemaining = subscription?.expiryDate
    ? Math.max(0, Math.ceil((new Date(subscription.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <ParentGate actionDescription="access subscription billing and M-Pesa payments">
      <div className="bg-app-card border border-app-line rounded-3xl p-6 shadow-2xl space-y-6 text-app-text">
      {/* 1. Header & Current Status */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-app-line pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">💳</span>
            <h3 className="text-lg font-black text-app-text">Subscription & M-Pesa Billing</h3>
          </div>
          <p className="text-xs text-app-text-muted mt-0.5">
            Empower your child with unlimited CBC curriculum lessons, offline quests, and personalized Socratic tutoring.
          </p>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-2">
          {subscription?.status === 'ACTIVE' ? (
            <div className="px-4 py-2 rounded-2xl bg-success-soft border border-success-soft-border text-success-soft-text flex items-center gap-2 text-xs font-black shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
              <span>ACTIVE PREMIUM ({daysRemaining} days left)</span>
            </div>
          ) : subscription?.status === 'GRACE_PERIOD' ? (
            <div className="px-4 py-2 rounded-2xl bg-reward-soft border border-reward-soft-border text-reward-soft-text flex items-center gap-2 text-xs font-black">
              <span>⚠️ 48-Hour Grace Period</span>
            </div>
          ) : (
            <div className="px-4 py-2 rounded-2xl bg-app-surface border border-app-line text-app-text-muted text-xs font-bold">
              <span>Free Tier (3 lessons/day)</span>
            </div>
          )}
        </div>
      </div>

      {/* Billing Loading / Error Banner */}
      {isLoadingBilling && (
        <div className="p-3 rounded-xl bg-app-surface border border-app-line text-xs text-app-text-muted flex items-center gap-2">
          <span className="w-3.5 h-3.5 border-2 border-app-primary border-t-transparent rounded-full animate-spin" />
          <span>Loading subscription and payment history...</span>
        </div>
      )}
      {billingLoadError && !isLoadingBilling && (
        <div role="alert" className="p-3 rounded-xl bg-error-soft border border-error-soft-border text-xs text-error-soft-text flex items-center justify-between gap-3">
          <span>⚠️ {billingLoadError}</span>
          <button
            type="button"
            onClick={loadBillingData}
            className="px-3 py-1 rounded-lg bg-app-card border border-app-line text-app-text font-bold hover:border-app-primary cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Free Trial Banner (start_trial RPC) for new or free tier parents */}
      {subscription?.status !== 'ACTIVE' && subscription?.status !== 'GRACE_PERIOD' && (
        <div className="bg-app-surface border border-app-line rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xl">✨</span>
                <h4 className="text-sm font-black text-app-text">Start Your 7-Day Free Trial</h4>
                <span className="bg-app-card text-app-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-app-line">
                  Zero Cost
                </span>
              </div>
              <p className="text-xs text-app-text-muted">
                Experience full CBC curriculum access, offline quests, and personalized progress reports with no commitment.
              </p>
            </div>
            <button
              type="button"
              disabled={isStartingTrial}
              onClick={handleStartTrial}
              className="shrink-0 py-2.5 px-5 rounded-xl bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 text-white font-black text-xs shadow-sm transition-all cursor-pointer flex items-center gap-2"
            >
              {isStartingTrial ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Activating Trial...</span>
                </>
              ) : (
                <span>Start Free Trial 🚀</span>
              )}
            </button>
          </div>

          {trialFeedback && (
            <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-fade-in ${
              trialFeedback.success
                ? 'bg-success-soft border border-success-soft-border text-success-soft-text'
                : 'bg-error-soft border border-error-soft-border text-error-soft-text'
            }`}>
              <span>{trialFeedback.success ? '🎉' : '⚠️'}</span>
              <span>{trialFeedback.message}</span>
            </div>
          )}
        </div>
      )}

      {isTwaEnvironment() ? (
        <div className="bg-app-surface p-6 rounded-2xl border border-app-line text-center space-y-3">
          <div className="text-3xl">📱</div>
          <h4 className="text-sm font-bold text-app-text">Google Play Subscriptions</h4>
          <p className="text-xs text-app-text-muted max-w-md mx-auto leading-relaxed">
            In accordance with Google Play store policy, subscriptions inside the Android app will be managed directly via Google Play Billing. In-app digital goods setup will be activated once Google Play review is finalized.
          </p>
          <div className="inline-block px-3 py-1.5 rounded-full bg-app-card border border-app-line text-[11px] font-mono text-app-primary">
            Play Billing: Digital Goods API Ready
          </div>
        </div>
      ) : (
        <>
          {/* 2. Choose Subscription Plan */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-app-text block">
              Select Subscription Plan (Kenyan Shillings - KES):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {plans.map((p) => {
                const isSelected = selectedPlanId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedPlanId(p.id);
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? 'bg-app-surface border-2 border-app-primary shadow-sm scale-[1.02]'
                        : 'bg-app-card border-app-line hover:border-app-primary text-app-text'
                    }`}
                  >
                    {p.isPopular && (
                      <span className="absolute -top-2.5 right-3 bg-app-primary text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow">
                        Most Popular
                      </span>
                    )}
                    <div>
                      <span className="text-xs font-bold text-app-primary block">{p.name.en}</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-2xl font-black text-app-text">KES {p.priceKes}</span>
                        <span className="text-[10px] text-app-text-muted">/ {p.durationDays} days</span>
                      </div>
                      <p className="text-[11px] text-app-text-muted mt-2 leading-relaxed">{p.description.en}</p>
                    </div>

                    <div className="mt-3 pt-3 border-t border-app-line text-[10px] text-app-primary font-semibold space-y-1">
                      {p.features.slice(0, 2).map((f: string, i: number) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <span>✓</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Safaricom M-Pesa STK Push Form */}
          <form onSubmit={handleInitiateStkPush} className="bg-app-surface p-5 rounded-2xl border border-app-line space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">📲</span>
              <h4 className="text-sm font-bold text-app-text">Lipa na M-Pesa (Online STK Push)</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs text-app-text-muted font-medium block">
                  Safaricom Mobile Number (M-Pesa):
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-app-primary">🇰🇪 +254</span>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="07XXXXXXXX or 01XXXXXXXX"
                    className="w-full bg-app-card border border-app-line rounded-xl py-2 pl-18 pr-3 text-xs font-bold text-app-text focus:outline-none focus:border-app-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingStk}
                className="w-full py-2.5 px-4 rounded-xl bg-app-primary hover:bg-app-primary-hover text-white font-black text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmittingStk ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Prompting M-Pesa...</span>
                  </>
                ) : (
                  <span>Lipa KES {SUBSCRIPTION_PLANS[selectedPlanId]?.priceKes || 450} na M-Pesa 🚀</span>
                )}
              </button>
            </div>

            {/* Live Status Message / Alert */}
            {stkStatusMessage && (
              <div className="p-3 rounded-xl bg-success-soft border border-success-soft-border text-xs text-success-soft-text font-medium flex items-center gap-2 animate-fade-in">
                <span>📲</span>
                <span>{stkStatusMessage}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-error-soft border border-error-soft-border text-xs text-error-soft-text font-medium flex items-center gap-2 animate-fade-in">
                <span>❌</span>
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        </>
      )}

      {/* 4. Growth Loop: Refer a Parent (+7 Days Free) */}
      <div className="bg-app-surface border border-app-line rounded-2xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-black text-app-text flex items-center gap-2">
              <span>🎁</span>
              <span>Refer a Parent, Both Get +7 Days Free!</span>
            </h4>
            <p className="text-xs text-app-text-muted mt-0.5">
              Share your family referral code with friends and school parents. When they join, both of you earn 7 extra premium days.
            </p>
          </div>

          {referral && (
            <div className="bg-app-card border border-app-line px-4 py-2 rounded-xl text-center shrink-0 flex flex-col items-center gap-1">
              <span className="text-[10px] text-app-text-muted font-bold uppercase block">Your Code</span>
              <span className="text-base font-black text-app-primary font-mono tracking-wider">{referral.code}</span>
              <button
                type="button"
                onClick={() => {
                  const shareUrl = getReferralShareUrl(referral.code);
                  if (navigator.share) {
                    navigator.share({
                      title: 'Jifuno Learning App',
                      text: `Learn Kenya CBC curriculum with Jifuno! Use code ${referral.code} for 7 free days:`,
                      url: shareUrl
                    }).catch(() => {});
                  } else {
                    navigator.clipboard?.writeText(shareUrl);
                    setReferralFeedback('Referral link copied to clipboard!');
                  }
                }}
                className="mt-1 px-2.5 py-1 rounded-lg bg-app-primary hover:bg-app-primary-hover text-[10px] text-white font-bold cursor-pointer"
              >
                Share Link 🔗
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleApplyReferral} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={referralInput}
            onChange={(e) => setReferralInput(e.target.value)}
            placeholder="Have a referral code? (e.g. AMINA254)"
            className="flex-1 bg-app-card border border-app-line rounded-xl px-3 py-1.5 text-xs text-app-text uppercase font-mono focus:outline-none focus:border-app-primary"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-xl bg-app-primary hover:bg-app-primary-hover text-white font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Redeem
          </button>
        </form>

        {referralFeedback && (
          <p className="text-xs font-bold text-app-primary mt-1">{referralFeedback}</p>
        )}
      </div>

      {/* 5. Payment Transaction History */}
      {transactions.length > 0 && (
        <div className="space-y-2 pt-2">
          <h4 className="text-xs font-bold text-app-text-muted uppercase tracking-wider">M-Pesa Payment Receipts</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-app-text">
              <thead className="bg-app-surface text-app-text-muted border-b border-app-line">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Receipt #</th>
                  <th className="p-2.5">Plan</th>
                  <th className="p-2.5">Amount</th>
                  <th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-line">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-app-surface/50">
                    <td className="p-2.5 text-app-text-muted font-mono">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-2.5 font-mono font-bold text-app-primary">
                      {tx.mpesaReceiptNumber || tx.checkoutRequestId.slice(0, 14)}
                    </td>
                    <td className="p-2.5 font-bold text-app-text">{tx.planId}</td>
                    <td className="p-2.5 font-black text-app-text">KES {tx.amountKes}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.status === 'SUCCESS'
                          ? 'bg-success-soft text-success-soft-text border border-success-soft-border'
                          : tx.status === 'PENDING'
                          ? 'bg-reward-soft text-reward-soft-text border border-reward-soft-border'
                          : 'bg-error-soft text-error-soft-text border border-error-soft-border'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </ParentGate>
  );
};
