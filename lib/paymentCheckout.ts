'use client';

import {
  createPaymentOrderApi,
  verifyPaymentApi,
  markPaymentFailedApi,
} from './api';

declare global {
  interface Window {
    Razorpay?: any;
    Cashfree?: any;
  }
}

export interface CheckoutResult {
  success: boolean;
  status: 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REJECTED' | 'PENDING' | 'REDIRECTING';
  message: string;
  orderRef?: string;
  gatewayCode?: string;
  completion?: any;
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Document unavailable'));
      return;
    }
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load checkout SDK: ${src}`));
    document.body.appendChild(script);
  });
}

function submitPayuFormPost(actionUrl: string, formFields: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  form.style.display = 'none';

  Object.entries(formFields).forEach(([k, v]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = k;
    input.value = v ?? '';
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

export async function launchGatewayCheckout(params: {
  purpose: 'SUBSCRIPTION' | 'BOOST';
  planId?: number;
  boostHours?: number;
  costINR?: number;
  promoCode?: string | null;
  preferredGateway?: string | null;
  token: string;
}): Promise<CheckoutResult> {
  const frontendBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://nikahqubool.in';

  const orderRes = await createPaymentOrderApi(
    {
      purpose: params.purpose,
      planId: params.planId,
      boostHours: params.boostHours,
      costINR: params.costINR,
      promoCode: params.promoCode ?? null,
      preferredGateway: params.preferredGateway ?? null,
      frontendBaseUrl,
    },
    params.token
  );

  if (!orderRes || !orderRes.success) {
    return {
      success: false,
      status: 'FAILED',
      message: orderRes?.message || 'Unable to start checkout.',
      orderRef: orderRes?.orderRef,
    };
  }

  const orderRef: string = orderRes.orderRef;
  const gatewayCode: string = String(orderRes.gatewayCode || '').toUpperCase();

  // 1. RAZORPAY MODAL
  if (gatewayCode === 'RAZORPAY' || orderRes.checkoutType === 'RAZORPAY_MODAL') {
    try {
      await loadScriptOnce('https://checkout.razorpay.com/v1/checkout.js');
    } catch {
      await markPaymentFailedApi(
        { orderRef, status: 'FAILED', reason: 'Failed to load Razorpay SDK script.' },
        params.token
      );
      return {
        success: false,
        status: 'FAILED',
        message: 'Could not load Razorpay checkout. Please try another gateway or retry.',
        orderRef,
        gatewayCode,
      };
    }

    return new Promise<CheckoutResult>((resolve) => {
      let settled = false;
      const safeResolve = (res: CheckoutResult) => {
        if (!settled) {
          settled = true;
          resolve(res);
        }
      };

      try {
        const rzp = new window.Razorpay({
          key: orderRes.keyId,
          amount: orderRes.amountPaise,
          currency: orderRes.currency || 'INR',
          name: 'Nikah Qubool™ Matrimony',
          description: orderRes.planName || 'Nikah Qubool VIP',
          order_id: orderRes.gatewayOrderId,
          prefill: orderRes.prefill || {},
          theme: { color: '#E21E5B' },
          modal: {
            ondismiss: async () => {
              await markPaymentFailedApi(
                { orderRef, status: 'CANCELLED', reason: 'Payment window closed by user.' },
                params.token
              );
              safeResolve({
                success: false,
                status: 'CANCELLED',
                message: 'Payment cancelled. No amount was charged.',
                orderRef,
                gatewayCode,
              });
            },
          },
          handler: async (resp: any) => {
            const verifyRes = await verifyPaymentApi(
              {
                orderRef,
                gatewayCode: 'RAZORPAY',
                gatewayOrderId: resp?.razorpay_order_id || orderRes.gatewayOrderId,
                gatewayPaymentId: resp?.razorpay_payment_id,
                gatewaySignature: resp?.razorpay_signature,
              },
              params.token
            );

            if (verifyRes?.success && verifyRes?.status === 'SUCCESS') {
              safeResolve({
                success: true,
                status: 'SUCCESS',
                message: verifyRes.message || 'Payment verified & activated!',
                orderRef,
                gatewayCode,
                completion: verifyRes.data,
              });
            } else {
              safeResolve({
                success: false,
                status: verifyRes?.status || 'REJECTED',
                message: verifyRes?.message || 'Payment verification failed.',
                orderRef,
                gatewayCode,
              });
            }
          },
        });

        rzp.on('payment.failed', async (errResp: any) => {
          const reason = errResp?.error?.description || errResp?.error?.reason || 'Bank declined payment.';
          const payId = errResp?.error?.metadata?.payment_id;
          await markPaymentFailedApi(
            { orderRef, status: 'FAILED', reason, gatewayPaymentId: payId },
            params.token
          );
          safeResolve({
            success: false,
            status: 'FAILED',
            message: `Payment failed: ${reason}`,
            orderRef,
            gatewayCode,
          });
        });

        rzp.open();
      } catch (err: any) {
        markPaymentFailedApi(
          { orderRef, status: 'FAILED', reason: err?.message || 'Razorpay initialization error' },
          params.token
        );
        safeResolve({
          success: false,
          status: 'FAILED',
          message: 'Could not launch Razorpay checkout.',
          orderRef,
          gatewayCode,
        });
      }
    });
  }

  // 2. CASHFREE DROP-IN / REDIRECT
  if (gatewayCode === 'CASHFREE' || orderRes.checkoutType === 'CASHFREE_DROPIN') {
    try {
      await loadScriptOnce('https://sdk.cashfree.com/js/v3/cashfree.js');
      const cf = window.Cashfree({
        mode: String(orderRes.environment || '').toUpperCase() === 'PRODUCTION' ? 'production' : 'sandbox',
      });
      const result = await cf.checkout({
        paymentSessionId: orderRes.paymentSessionId,
        redirectTarget: '_modal',
      });

      if (result?.error) {
        const reason = result.error?.message || 'Cashfree payment cancelled or failed.';
        const st = /cancel|abort|close/i.test(reason) ? 'CANCELLED' : 'FAILED';
        await markPaymentFailedApi({ orderRef, status: st, reason }, params.token);
        return { success: false, status: st, message: reason, orderRef, gatewayCode };
      }

      // Verify strictly with Cashfree backend API
      const verifyRes = await verifyPaymentApi(
        { orderRef, gatewayCode: 'CASHFREE', gatewayOrderId: orderRes.gatewayOrderId },
        params.token
      );
      if (verifyRes?.success && verifyRes?.status === 'SUCCESS') {
        return {
          success: true,
          status: 'SUCCESS',
          message: verifyRes.message || 'Payment verified & activated!',
          orderRef,
          gatewayCode,
          completion: verifyRes.data,
        };
      }
      return {
        success: false,
        status: verifyRes?.status || 'FAILED',
        message: verifyRes?.message || 'Payment was not completed.',
        orderRef,
        gatewayCode,
      };
    } catch (err: any) {
      await markPaymentFailedApi(
        { orderRef, status: 'FAILED', reason: err?.message || 'Cashfree checkout error' },
        params.token
      );
      return {
        success: false,
        status: 'FAILED',
        message: 'Cashfree checkout failed to initialize.',
        orderRef,
        gatewayCode,
      };
    }
  }

  // 3. PAYU HOSTED REDIRECT FORM POST
  if (gatewayCode === 'PAYU' || orderRes.checkoutType === 'PAYU_FORM_POST') {
    if (!orderRes.actionUrl || !orderRes.formFields) {
      return {
        success: false,
        status: 'FAILED',
        message: 'PayU checkout payload incomplete.',
        orderRef,
        gatewayCode,
      };
    }
    submitPayuFormPost(orderRes.actionUrl, orderRes.formFields);
    return {
      success: true,
      status: 'REDIRECTING',
      message: 'Redirecting securely to PayU India checkout...',
      orderRef,
      gatewayCode,
    };
  }

  return {
    success: false,
    status: 'FAILED',
    message: `Unsupported checkout gateway: ${gatewayCode}`,
    orderRef,
    gatewayCode,
  };
}
