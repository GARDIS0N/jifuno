import React, { useState, useEffect, useRef } from 'react';
import { cbeApi } from '../../services/cbeApi.js';
import { SUBSCRIPTION_PLANS, SubscriptionPlanId } from '../../types/subscription.js';
import { sound } from '../../utils/soundEffects.js';
import { ParentGate } from '../common/ParentGate.js';
import { isTwaEnvironment } from '../../utils/twaDetection.js';

interface FreemiumUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: 'DAILY_LIMIT_EXCEEDED' | 'SUBJECT_REQUIRES_PREMIUM';
  studentId?: string;
  onUpgraded?: () => void;
}

export const FreemiumUpgradeModal: React.FC<FreemiumUpgradeModalProps> = ({
  isOpen,
  onClose,
  reason = 'DAILY_LIMIT_EXCEEDED',
  studentId,
  onUpgraded
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>('MONTHLY');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopPolling();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopPolling();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!phoneNumber.trim()) {
      setErrorMsg('Please enter a valid Safaricom phone number.');
      return;
    }

    try {
      sound.playClick();
      setIsLoading(true);
      const res = await cbeApi.initiateMpesaStkPush(phoneNumber.trim(), selectedPlanId, studentId);

      if (res.success && res.checkoutRequestId) {
        setStatusMsg('STK Push prompt sent! Check your phone to enter M-Pesa PIN 📲');
        pollStatus(res.checkoutRequestId);
      } else {
        setErrorMsg(res.customerMessage || 'Failed to dispatch M-Pesa prompt.');
        setIsLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'M-Pesa payment initiation failed.');
      setIsLoading(false);
    }
  };

  const pollStatus = (checkoutId: string) => {
    stopPolling();
    let attempts = 0;
    pollIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current) {
        stopPolling();
        return;
      }
      attempts++;
      try {
        const res = await cbeApi.checkPaymentStatus(checkoutId);
        if (!isMountedRef.current) {
          stopPolling();
          return;
        }
        if (res.status === 'SUCCESS') {
          stopPolling();
          setIsLoading(false);
          sound.playLevelUp();
          setStatusMsg('Payment confirmed! Unlimited access activated 🎉');
          setTimeout(() => {
            if (!isMountedRef.current) return;
            if (onUpgraded) onUpgraded();
            onClose();
          }, 1500);
        } else if (res.status === 'FAILED') {
          stopPolling();
          setIsLoading(false);
          setErrorMsg(res.failureReason || 'M-Pesa transaction was cancelled or timed out.');
          sound.playIncorrect();
        } else if (attempts > 30) {
          stopPolling();
          setIsLoading(false);
          setErrorMsg('Verification timed out. If payment went through, access activates automatically.');
        }
      } catch (err) {
        if (attempts > 30) {
          stopPolling();
          if (isMountedRef.current) setIsLoading(false);
        }
      }
    }, 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade to Jifuno Premium"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto"
    >
      <div className="bg-app-card border-2 border-app-line rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 my-6 text-center text-app-text">
        <ParentGate
          onCancel={onClose}
          actionDescription="upgrade to Jifuno Premium"
        >
          {/* Header Icon & Title */}
          <div className="w-16 h-16 rounded-full bg-reward flex items-center justify-center mx-auto text-3xl shadow-lg border-2 border-app-line">
            ⭐
          </div>

          <div>
            <h3 className="text-xl font-black text-app-text">
              {reason === 'DAILY_LIMIT_EXCEEDED'
                ? 'Great learning today! Daily Limit Reached'
                : 'Unlock All Kenyan CBC Subjects!'}
            </h3>
            <p className="text-xs text-app-text-muted mt-1 max-w-md mx-auto leading-relaxed">
              {reason === 'DAILY_LIMIT_EXCEEDED'
                ? "You've completed your 3 free daily lessons! Ask your parent or guardian to upgrade for unlimited learning."
                : 'Science, Social Studies, Agriculture and advanced quests require Jifuno Premium.'}
            </p>
          </div>

          {/* Value Proposition Pills */}
          <div className="bg-app-surface p-4 rounded-2xl border border-app-line text-left space-y-2 text-xs text-app-text">
            <div className="flex items-center gap-2">
              <span className="text-success font-black">✓</span>
              <span>Unlimited lessons across all CBC subjects</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-success font-black">✓</span>
              <span>All 8,700+ curriculum questions & quests</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-success font-black">✓</span>
              <span>Unlimited hearts refill (no waiting)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-success font-black">✓</span>
              <span>Weekly parent mastery & progress reports</span>
            </div>
          </div>

          {isTwaEnvironment() ? (
            <div className="bg-app-surface p-4 rounded-2xl border border-app-line text-center space-y-2">
              <span className="text-2xl">📱</span>
              <h4 className="text-xs font-bold text-app-text">Google Play Subscriptions</h4>
              <p className="text-[11px] text-app-text-muted leading-relaxed">
                In accordance with Google Play Store policy, in-app digital subscriptions are managed through Google Play Billing.
              </p>
              <div className="text-[10px] text-success font-mono font-bold">
                Digital Goods API: Integration Active
              </div>
            </div>
          ) : (
            <>
              {/* Plan Selector */}
              <div className="grid grid-cols-2 gap-2 text-left">
                <button
                  type="button"
                  onClick={() => setSelectedPlanId('WEEKLY')}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedPlanId === 'WEEKLY'
                      ? 'bg-app-card border-2 border-app-primary text-app-text shadow-sm'
                      : 'bg-app-surface border border-app-line text-app-text-muted'
                  }`}
                >
                  <span className="font-bold block">Weekly Sprint</span>
                  <span className="text-sm font-black text-app-text">KES 150</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPlanId('MONTHLY')}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedPlanId === 'MONTHLY'
                      ? 'bg-app-card border-2 border-app-primary text-app-text shadow-sm'
                      : 'bg-app-surface border border-app-line text-app-text-muted'
                  }`}
                >
                  <span className="font-bold block text-app-primary">Monthly Champion ⭐</span>
                  <span className="text-sm font-black text-app-text">KES 450</span>
                </button>
              </div>

              {/* M-Pesa STK Push Form */}
              <form onSubmit={handleStkPush} className="space-y-3 pt-1">
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-app-text-muted">🇰🇪 +254</span>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="07XXXXXXXX"
                    className="w-full bg-app-card border border-app-line rounded-xl py-2 pl-18 pr-3 text-xs font-bold text-app-text focus:outline-none focus:border-app-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-app-primary hover:bg-app-primary-hover text-white font-black text-xs md:text-sm shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 min-h-[52px]"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Waiting for M-Pesa PIN...</span>
                    </>
                  ) : (
                    <span>Lipa KES {SUBSCRIPTION_PLANS[selectedPlanId]?.priceKes} na M-Pesa 🚀</span>
                  )}
                </button>
              </form>
            </>
          )}

          {statusMsg && (
            <p className="text-xs text-success font-bold animate-fade-in">{statusMsg}</p>
          )}
          {errorMsg && (
            <p className="text-xs text-error font-bold animate-fade-in">{errorMsg}</p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-xs text-app-text-muted hover:text-app-text pt-2 cursor-pointer block mx-auto font-bold"
          >
            Maybe Later
          </button>
        </ParentGate>
      </div>
    </div>
  );
};
