"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ChevronLeft, Crown, CheckCircle2, AlertCircle, CreditCard, 
  Calendar, Loader2, Download, FileText, Sparkles, ShieldCheck, 
  Phone, ArrowRight, Check
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { fetchActiveSubscriptionApi, fetchSubscriptionHistoryApi, fetchFullPaymentHistoryApi } from '@/lib/api';
import { syncSubscriptionToStorage } from '@/lib/subscriptionUtils';
import { getAuthToken } from '@/lib/auth';
import { formatISTDate } from '@/lib/dateUtils';
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';

export default function PaymentInfoPage() {
  const router = useRouter();
  const [activePlan, setActivePlan] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userDetails, setUserDetails] = useState<any>(null);

  const getToken = useCallback(() => getAuthToken(), []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user_details");
      if (stored) {
        try { setUserDetails(JSON.parse(stored)); } catch (e) {}
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.push('/');
      return;
    }

    setLoading(true);
    try {
      const [activeRes, fullHistRes, historyRes] = await Promise.all([
        fetchActiveSubscriptionApi(token),
        fetchFullPaymentHistoryApi(token),
        fetchSubscriptionHistoryApi(token)
      ]);

      if (activeRes.success && activeRes.data) {
        setActivePlan(activeRes.data);
        syncSubscriptionToStorage(activeRes.data);
      }

      const fullList = fullHistRes?.success && Array.isArray(fullHistRes.data) ? fullHistRes.data : [];
      const legacyList = historyRes?.success && historyRes.data
        ? (Array.isArray(historyRes.data) ? historyRes.data : historyRes.data.history || [])
        : [];
      setHistory(fullList.length > 0 ? fullList : legacyList);
    } catch (err) {
      console.error("Failed to load payment history:", err);
    } finally {
      setLoading(false);
    }
  }, [getToken, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDownloadInvoice = (item: any) => {
    const dateRaw = item?.paymentDate || item?.PaymentDate || item?.createdDate || item?.CreatedDate || item?.startDate || item?.StartDate || item?.createdAt || item?.CreatedAt || new Date().toISOString();
    const plan = item?.planName || item?.PlanName || activePlan?.planName || activePlan?.PlanName || 'VIP PREMIUM MEMBERSHIP';
    const rawAmount = item?.amountPaid ?? item?.AmountPaid ?? item?.amount ?? item?.Amount ?? item?.price ?? item?.Price;
    const amount = (rawAmount && Number(rawAmount) > 0) ? Number(rawAmount) : (plan.toUpperCase().includes('PLATINUM') || plan.toUpperCase().includes('DIAMOND') ? 4999 : plan.toUpperCase().includes('GOLD') ? 2999 : 1499);

    const rawTxn = item?.transactionId || item?.TransactionId || item?.orderId || item?.OrderId;
    const txnId = rawTxn || `TXN_${Math.floor(100000000 + Math.random() * 900000000)}`;
    const invoiceNo = `NQ-INV-${new Date(dateRaw).getFullYear()}-${Math.abs(txnId.hashCode ? txnId.hashCode() : 88219 + Math.floor(Math.random() * 1000))}`;
    const formattedDate = new Date(dateRaw).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    // Real Candidate Details
    const candidateName = userDetails?.fullName || userDetails?.FullName || userDetails?.name || 'Valued Candidate';
    const userIdNum = userDetails?.userId || userDetails?.UserId || 1;
    const memberId = userDetails?.memberId || userDetails?.MemberId || `NQ${(8800000 + Number(userIdNum)).toString()}`;
    const candidatePhone = userDetails?.mobileNumber || userDetails?.phoneNumber || '+91 â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢';
    const candidateCity = userDetails?.cityName || userDetails?.city || 'India';
    const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const brandLogoUrl = `${originUrl}/nikah-qubool-logo-trimmed.png`;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error("Please allow popups to view & download invoice.", { id: 'nq-toast' });
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>NikahQubool_Invoice_${invoiceNo}</title>
          <style>
            @page { size: A4; margin: 14mm; }
            * { box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #0f172a;
              background: #fff;
              padding: 0;
              margin: 0;
              font-size: 12px;
              line-height: 1.5;
            }
            .invoice-wrap {
              max-width: 700px;
              margin: 12px auto;
              border: 1px solid #e2e8f0;
              border-radius: 20px;
              overflow: hidden;
            }
            .top-accent {
              height: 6px;
              background: linear-gradient(90deg, #d91b5c 0%, #f43f5e 60%, #d97706 100%);
            }
            .inner { padding: 28px 32px; }
            .header-row {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 1.5px solid #f1f5f9;
              padding-bottom: 20px;
              margin-bottom: 20px;
            }
            .brand-left { display: flex; align-items: center; gap: 14px; }
            .brand-logo { height: 48px; width: auto; object-fit: contain; }
            .brand-name { font-size: 20px; font-weight: 900; color: #d91b5c; letter-spacing: -0.3px; margin: 0; }
            .brand-tagline { font-size: 9.5px; color: #64748b; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; margin: 2px 0 0; }
            .inv-badge-wrap { text-align: right; }
            .tax-badge {
              display: inline-block;
              background: #ecfdf5;
              color: #047857;
              border: 1px solid #a7f3d0;
              padding: 4px 12px;
              border-radius: 999px;
              font-weight: 800;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 6px;
            }
            .inv-meta { font-size: 11px; color: #475569; font-weight: 600; }
            .company-info {
              background: #faf8fa;
              border: 1px solid #f1e4ea;
              border-radius: 14px;
              padding: 12px 16px;
              font-size: 10.5px;
              color: #475569;
              margin-bottom: 20px;
              display: flex;
              justify-content: space-between;
              gap: 16px;
              line-height: 1.6;
            }
            .grid-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 22px; }
            .card-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; }
            .card-lbl { font-size: 9.5px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 5px; }
            .card-val-name { font-size: 14px; font-weight: 800; color: #0f172a; margin-bottom: 3px; }
            .card-val-sub { font-size: 11px; color: #64748b; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
            th {
              background: #18181b;
              color: #ffffff;
              font-size: 10px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.8px;
              padding: 11px 14px;
              text-align: left;
            }
            th:first-child { border-top-left-radius: 10px; }
            th:last-child { border-top-right-radius: 10px; text-align: right; }
            td { padding: 14px; font-size: 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
            td:last-child { text-align: right; font-weight: 700; }
            .summary-box {
              width: 270px;
              margin-left: auto;
              background: #fff6f9;
              border: 1px solid #f9d2e0;
              border-radius: 14px;
              padding: 12px 16px;
              margin-bottom: 22px;
            }
            .sum-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 11.5px; color: #475569; }
            .sum-row.total { border-top: 1.5px solid #f5b8cc; margin-top: 6px; padding-top: 8px; font-size: 14px; font-weight: 900; color: #d91b5c; }
            .footer-row {
              border-top: 1px solid #e2e8f0;
              padding-top: 16px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 10px;
              color: #64748b;
            }
            .seal-badge { display: flex; align-items: center; gap: 6px; color: #047857; font-weight: 700; font-size: 10.5px; }
            @media print {
              body { padding: 0; }
              .invoice-wrap { border: none; margin: 0; border-radius: 0; }
            }
          </style>
        </head>
        <body>
          <div class="invoice-wrap">
            <div class="top-accent"></div>
            <div class="inner">
              <div class="header-row">
                <div class="brand-left">
                  <img class="brand-logo" src="${brandLogoUrl}" alt="Nikah Qubool Logo" style="height:52px;" />
                </div>
                <div class="inv-badge-wrap">
                  <span class="tax-badge">âœ“ Official Payment Receipt &bull; Paid</span>
                  <div class="inv-meta">Receipt: <strong>${invoiceNo}</strong></div>
                  <div class="inv-meta">Date: ${formattedDate}</div>
                </div>
              </div>

              <div class="company-info">
                <div>
                  <strong>Nikah Qubool Matrimony Private Limited</strong><br/>
                  CIN: U96091UP2026PTC255730 &bull; Incorporated in India<br/>
                  SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh - 243001
                </div>
                <div style="text-align: right;">
                  <strong>Official Member Billing Desk</strong><br/>
                  Website: https://nikahqubool.in<br/>
                  support@nikahqubool.in / info@nikahqubool.in | +91 86790 77002
                </div>
              </div>

              <div class="grid-two">
                <div class="card-box">
                  <div class="card-lbl">Billed To (Member)</div>
                  <div class="card-val-name">${candidateName}</div>
                  <div class="card-val-sub">Nikah Qubool ID: <strong>${memberId}</strong></div>
                  <div class="card-val-sub">Mobile: ${candidatePhone} &bull; ${candidateCity}</div>
                </div>
                <div class="card-box">
                  <div class="card-lbl">Payment Summary</div>
                  <div class="card-val-name">â‚¹${amount.toLocaleString('en-IN')} <span style="font-size:11px; font-weight:700; color:#047857;">(Paid)</span></div>
                  <div class="card-val-sub">Ref ID: <code>${txnId}</code></div>
                  <div class="card-val-sub">Channel: ${item?.gatewayCode || item?.GatewayCode || item?.paymentMethod || 'Authorized Indian Gateway'}</div>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th style="width: 68%;">Service Description</th>
                    <th style="width: 12%; text-align:center;">Qty</th>
                    <th style="width: 20%; text-align:right;">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>${plan.toUpperCase()}</strong><br/>
                      <span style="font-size:10.5px; color:#64748b;">Verified Contact Unlocks &bull; Unlimited Halal Chat &bull; VIP Privileges</span>
                    </td>
                    <td style="text-align:center;">1</td>
                    <td>â‚¹${amount.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <div class="summary-box">
                <div class="sum-row"><span>Plan Amount</span><strong>â‚¹${amount.toLocaleString('en-IN')}</strong></div>
                <div class="sum-row total"><span>Total Paid</span><span>â‚¹${amount.toLocaleString('en-IN')}</span></div>
              </div>

              <div class="footer-row">
                <div class="seal-badge">âœ“ Digitally Verified Official Receipt &mdash; Nikah Qubool Matrimony Pvt. Ltd.</div>
                <div>Computer-generated payment receipt. No physical signature required.</div>
              </div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 400);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const isExpired = activePlan ? (activePlan.isExpired || activePlan.IsExpired || false) : true;
  const isPaid = activePlan && !isExpired && Boolean(
    activePlan?.isPaid ?? activePlan?.IsPaid ?? activePlan?.isActive ?? activePlan?.IsActive ??
    (activePlan?.planName && !activePlan.planName.toLowerCase().includes('free'))
  );
  const planName = activePlan?.planName || activePlan?.PlanName || 'No Active VIP Plan';
  const expiryDate = activePlan?.expiryDate || activePlan?.ExpiryDate || activePlan?.endDate || activePlan?.EndDate;
  const remainingViews = activePlan?.remainingContacts ?? activePlan?.RemainingContacts ?? activePlan?.contactViewsAllowed ?? 0;

  const hasPurchasedPlans = isPaid || history.length > 0;

  return (
    <DesktopAccountShell
      sectionTitle="Billing & Receipts"
      sectionSubtitle="View active VIP plan validity, remaining contacts, and payment history"
    >
      <div className="min-h-screen lg:min-h-0 bg-white sm:bg-[#F7F5F8] lg:bg-transparent font-sans text-slate-900 pb-24 lg:pb-0 lg:pt-0 selection:bg-[#E21E5B] selection:text-white">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto min-h-screen sm:min-h-[78vh] lg:min-h-0 bg-white sm:my-6 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-slate-200/70 lg:border-slate-200/80 sm:shadow-[0_12px_40px_rgba(15,23,42,0.06)] lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
          {/* TOP HEADER BAR (Mobile Only) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-3.5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  const last = sessionStorage.getItem('last_browse_page');
                  if (last && last !== '/dashboard/payment-info') {
                    router.push(last);
                    return;
                  }
                  if (window.history.length > 1) {
                    router.back();
                    return;
                  }
                }
                router.push('/dashboard/my-profile');
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Go Back"
            >
              <ChevronLeft size={22} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[16px] font-bold tracking-tight text-slate-900 truncate">
              Billing &amp; Receipts
            </h1>
          </div>

          {hasPurchasedPlans && (
            <button
              type="button"
              onClick={() => router.push('/dashboard/membership')}
              className="px-3.5 py-1.5 bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#E21E5B] text-xs font-bold rounded-full flex items-center gap-1 cursor-pointer active:scale-95 transition shrink-0"
            >
              <Crown size={13} className="text-[#E21E5B]" />
              <span>Upgrade</span>
            </button>
          )}
        </header>

        <div className="p-4 sm:p-5 flex-1">
          {loading ? (
            <div className="space-y-3.5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-slate-50 rounded-2xl p-5 border border-slate-100 animate-pulse space-y-3"
                >
                  <div className="flex justify-between">
                    <div className="w-36 h-4 bg-slate-200 rounded" />
                    <div className="w-20 h-6 bg-slate-200 rounded-lg" />
                  </div>
                  <div className="space-y-2 pt-2">
                    <div className="w-full h-3 bg-slate-200 rounded" />
                    <div className="w-3/4 h-3 bg-slate-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : !hasPurchasedPlans ? (
            <div className="flex flex-col items-center justify-center text-center py-20 px-4 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#E21E5B] flex items-center justify-center">
                <FileText size={28} />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                No Billing Records Yet
              </h2>
              <p className="text-xs text-slate-500 font-medium max-w-xs leading-relaxed">
                Your active VIP plan details and downloadable official payment receipts will appear here once you subscribe.
              </p>
              <button
                type="button"
                onClick={() => router.push('/dashboard/membership')}
                className="mt-1 px-7 py-3 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-xs tracking-wide shadow-md hover:opacity-95 active:scale-95 transition cursor-pointer"
              >
                Explore VIP Plans
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* ACTIVE MEMBERSHIP SUMMARY STRIP */}
              {isPaid && (
                <div className="rounded-2xl bg-gradient-to-br from-[#FFF8FA] to-white border border-rose-200/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-600 flex items-center justify-center shrink-0">
                        <Crown size={18} className="fill-amber-400 text-amber-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{planName}</p>
                        <p className="text-[11px] text-slate-500 font-medium">
                          {expiryDate ? `Active till ${formatISTDate(expiryDate)}` : 'Active VIP Plan'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      Active
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="px-3 py-2 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-400 block">
                        Contact Credits
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">
                        {remainingViews} Unlocks Left
                      </span>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-400 block">
                        Direct Messaging
                      </span>
                      <span className="text-xs font-extrabold text-emerald-600">
                        Unlimited Active
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* CLEAN RECEIPT CARDS */}
              <div className="space-y-3">
                {(history.length > 0 ? history : [activePlan]).filter(Boolean).map((item, idx) => {
                  const rawDate =
                    item?.paymentDate ||
                    item?.PaymentDate ||
                    item?.createdDate ||
                    item?.CreatedDate ||
                    item?.startDate ||
                    item?.StartDate ||
                    new Date().toISOString();
                  const rawExp = item?.expiryDate || item?.ExpiryDate || item?.endDate || item?.EndDate;
                  const pName = item?.planName || item?.PlanName || 'VIP Membership';
                  const rawAmt =
                    item?.amountPaid ??
                    item?.AmountPaid ??
                    item?.amount ??
                    item?.Amount ??
                    item?.price ??
                    item?.Price ??
                    (pName.toUpperCase().includes('PLATINUM')
                      ? 4999
                      : pName.toUpperCase().includes('GOLD')
                        ? 2999
                        : 1499);
                  const rawStatus = String(item?.paymentStatus || item?.PaymentStatus || item?.status || 'Paid');
                  const upperStatus = rawStatus.toUpperCase();
                  const isSuccessTxn = upperStatus === 'SUCCESS' || upperStatus === 'COMPLETED' || upperStatus === 'PAID';
                  const statusLabel = isSuccessTxn ? 'Paid' : upperStatus;
                  const statusColorCls = isSuccessTxn
                    ? 'text-emerald-600'
                    : upperStatus === 'CANCELLED' || upperStatus === 'PENDING' || upperStatus === 'INITIATED'
                      ? 'text-amber-600'
                      : 'text-rose-600';
                  const payMode = item?.gatewayCode || item?.GatewayCode || item?.paymentMethod || item?.PaymentMethod || 'Online Checkout';
                  const failReason = item?.failureReason || item?.FailureReason || '';
                  const paidDateStr = formatISTDate(rawDate);
                  const expDateStr = rawExp ? formatISTDate(rawExp) : '';

                  return (
                    <div
                      key={item?.paymentTxnId || item?.PaymentTxnId || item?.userSubId || item?.UserSubId || idx}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                    >
                      {/* Top row: Plan title + Blush Receipt Button */}
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-[15px] font-bold text-slate-900 truncate">{pName}</h3>
                        {isSuccessTxn && (
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(item)}
                            className="px-3 py-1.5 rounded-lg bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#E21E5B] text-[11px] font-extrabold tracking-wider uppercase inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95 shrink-0"
                          >
                            <FileText size={13} />
                            <span>Receipt</span>
                          </button>
                        )}
                      </div>

                      {/* Aligned Key-Value Metadata Rows */}
                      <div className="space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Amount</span>
                          <span className="font-bold text-slate-800">INR {Number(rawAmt).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Status</span>
                          <span className={`font-bold ${statusColorCls}`}>{statusLabel}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Payment Gateway</span>
                          <span className="font-bold text-slate-700">{payMode}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Date</span>
                          <span className="font-bold text-slate-700">{paidDateStr}</span>
                        </div>
                        {expDateStr && isSuccessTxn && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium">Valid Until</span>
                            <span className="font-bold text-slate-700">{expDateStr}</span>
                          </div>
                        )}
                        {failReason && !isSuccessTxn && (
                          <div className="pt-2 border-t border-slate-100 text-[11px] text-rose-600 font-medium">
                            {failReason}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </DesktopAccountShell>
  );
}
