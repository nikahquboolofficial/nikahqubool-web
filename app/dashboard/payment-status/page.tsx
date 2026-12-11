"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, AlertTriangle, Clock, Loader2, ArrowLeft, Crown, RefreshCw } from 'lucide-react';
import { fetchPaymentStatusApi, fetchActiveSubscriptionApi, fetchBoostStatusApi } from '@/lib/api';
import { syncSubscriptionToStorage } from '@/lib/subscriptionUtils';
import { getAuthToken } from '@/lib/auth';

function PaymentStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderRef = searchParams.get('orderRef') || '';
  const queryStatus = (searchParams.get('status') || '').toUpperCase();
  const queryReason = searchParams.get('reason') || searchParams.get('message') || '';

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>(queryStatus || 'PENDING');
  const [message, setMessage] = useState<string>(queryReason || 'Verifying your payment securely...');
  const [txn, setTxn] = useState<any>(null);

  useEffect(() => {
    const check = async () => {
      const token = getAuthToken();
      if (!token) {
        router.push('/login');
        return;
      }
      if (!orderRef) {
        setStatus(queryStatus || 'FAILED');
        setMessage(queryReason || 'Missing order reference.');
        setLoading(false);
        return;
      }

      const res = await fetchPaymentStatusApi(orderRef, token);
      if (res && res.success) {
        const finalStatus = String(res.status || queryStatus || 'PENDING').toUpperCase();
        setStatus(finalStatus);
        setMessage(res.message || queryReason || `Order status: ${finalStatus}`);
        setTxn(res.data || null);

        if (finalStatus === 'SUCCESS') {
          try {
            const sub = await fetchActiveSubscriptionApi(token);
            if (sub?.success && sub.data) {
              syncSubscriptionToStorage(sub.data);
            }
            const boost = await fetchBoostStatusApi(token);
            if (boost?.success && boost.data && typeof window !== 'undefined') {
              localStorage.setItem('user_boost_status', JSON.stringify(boost.data));
              window.dispatchEvent(new CustomEvent('boost_updated', { detail: boost.data }));
            }
          } catch {}
        }
      } else {
        setStatus(queryStatus || 'FAILED');
        setMessage(res?.message || queryReason || 'Could not confirm payment status.');
      }
      setLoading(false);
    };

    check();
  }, [orderRef, queryStatus, queryReason, router]);

  const isSuccess = status === 'SUCCESS';
  const isCancelled = status === 'CANCELLED';
  const isPending = status === 'PENDING' || status === 'INITIATED';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-7 text-center space-y-5">
        {loading ? (
          <div className="py-10 space-y-3">
            <Loader2 size={38} className="animate-spin text-[#E21E5B] mx-auto" />
            <h1 className="text-lg font-bold text-slate-900">Verifying Payment...</h1>
            <p className="text-xs text-slate-500">Confirming transaction directly with the payment gateway.</p>
          </div>
        ) : (
          <>
            <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
              isSuccess ? 'bg-emerald-50 text-emerald-600'
              : isCancelled ? 'bg-amber-50 text-amber-600'
              : isPending ? 'bg-sky-50 text-sky-600'
              : 'bg-rose-50 text-rose-600'
            }`}>
              {isSuccess ? <CheckCircle2 size={34} />
               : isCancelled ? <AlertTriangle size={34} />
               : isPending ? <Clock size={34} />
               : <XCircle size={34} />}
            </div>

            <div className="space-y-1.5">
              <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
                isSuccess ? 'bg-emerald-100 text-emerald-800'
                : isCancelled ? 'bg-amber-100 text-amber-800'
                : isPending ? 'bg-sky-100 text-sky-800'
                : 'bg-rose-100 text-rose-800'
              }`}>
                {status}
              </span>
              <h1 className="text-xl font-black text-slate-900">
                {isSuccess ? 'Payment Verified & Activated!'
                 : isCancelled ? 'Payment Cancelled'
                 : isPending ? 'Payment Confirmation Pending'
                 : status === 'REJECTED' ? 'Payment Rejected (Security Check)'
                 : 'Payment Failed'}
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">{message}</p>
            </div>

            {txn && (
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order Ref</span>
                  <span className="font-mono font-bold text-slate-800">{txn.orderRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Gateway</span>
                  <span className="font-bold text-slate-800">{txn.gatewayCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Amount</span>
                  <span className="font-black text-slate-900">₹{Number(txn.payableAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                {txn.gatewayPaymentId && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment ID</span>
                    <span className="font-mono font-bold text-emerald-700">{txn.gatewayPaymentId}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              {isSuccess ? (
                <Link href="/dashboard" className="w-full py-3 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm inline-flex items-center justify-center gap-2">
                  <Crown size={16} /> Go to Dashboard
                </Link>
              ) : (
                <Link href="/dashboard/membership" className="w-full py-3 rounded-full bg-[#E21E5B] text-white font-bold text-sm inline-flex items-center justify-center gap-2">
                  <RefreshCw size={15} /> Try Payment Again
                </Link>
              )}
              <Link href="/dashboard/payment-info" className="w-full py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center justify-center gap-1.5">
                <ArrowLeft size={14} /> View Complete Payment History
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentStatusPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center"><Loader2 size={28} className="animate-spin text-[#E21E5B]" /></div>}>
      <PaymentStatusContent />
    </Suspense>
  );
}
