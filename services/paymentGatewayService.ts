type RazorpayProceedRoot = Record<string, any>;

function textOf(...values: any[]): string {
  for (const v of values) {
    if (v != null && String(v).trim().length > 0) return String(v);
  }
  return '';
}

function normalizeGatewayError(errorLike: any): string {
  const raw = textOf(errorLike?.description, errorLike?.message, errorLike);
  if (!raw) return 'Payment failed. Please try again.';
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const reason = textOf(
      parsed?.error?.reason,
      parsed?.error?.description,
      parsed?.error_description,
      parsed?.reason,
      parsed?.message,
    );
    return reason || 'Payment failed. Please try again.';
  } catch {
    return raw;
  }
}

function resolveRazorpayCheckout(): { open: (opts: any) => Promise<any> } | null {
  try {
    // Supports both CJS and ESM-like exports.
    const mod: any = require('react-native-razorpay');
    const candidate = mod?.default ?? mod;
    if (candidate && typeof candidate.open === 'function') return candidate;
    return null;
  } catch (e) {
    console.log('[PaymentGatewayService][Razorpay] module load failed');
    return null;
  }
}

export function buildRazorpayOptions(root: RazorpayProceedRoot): Record<string, any> {
  const amountNum = Number(textOf(root?.amount, root?.paymentAmount, root?.amountInPaise));
  return {
    key: textOf(root?.apiKey, root?.key),
    amount: Number.isFinite(amountNum) ? amountNum : 0,
    currency: textOf(root?.currency),
    name: textOf(root?.name),
    description: textOf(root?.description),
    order_id: textOf(root?.orderId, root?.order_id, root?.razorpayOrderId),
    image: textOf(root?.image),
    prefill: {
      email: textOf(root?.customer_email, root?.email),
      contact: textOf(root?.customer_phone, root?.contact),
      name: textOf(root?.customer_name, root?.name),
    },
    theme: { color: '#4CAF50' },
  };
}

export async function launchRazorpay(root: RazorpayProceedRoot): Promise<{
  ok: boolean;
  response?: any;
  error?: string;
}> {
  const RazorpayCheckout = resolveRazorpayCheckout();
  if (!RazorpayCheckout) {
    return {
      ok: false,
      error: 'Razorpay SDK not available. Run npm install and rebuild native app.',
    };
  }

  const options = buildRazorpayOptions(root);
  console.log('[PaymentGatewayService][Razorpay] options', options);
  if (!options.key || !options.order_id || !options.amount) {
    return { ok: false, error: 'Invalid Razorpay credentials from server.' };
  }

  try {
    const response = await RazorpayCheckout.open(options);
    console.log('[PaymentGatewayService][Razorpay] success response', response);
    return { ok: true, response };
  } catch (e: any) {
    // Avoid surfacing noisy gateway SDK error object in user-facing debug overlays/toasts.
    console.log('[PaymentGatewayService][Razorpay] checkout cancelled/failed');
    return { ok: false, error: normalizeGatewayError(e) };
  }
}
