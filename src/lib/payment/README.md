# Payment Integration System

A generic, provider-agnostic payment integration system that supports multiple payment gateways with a unified interface.

## Features

- ✅ **Generic Architecture**: Easy to swap between payment providers
- ✅ **Type-Safe**: Full TypeScript support with comprehensive types
- ✅ **Server-Side Security**: All sensitive operations handled server-side
- ✅ **Webhook Support**: Automatic payment status updates via webhooks
- ✅ **Multi-Provider**: Ready for Razorpay, Stripe, PayU, Cashfree
- ✅ **Cash on Delivery**: Built-in support for COD orders
- ✅ **Refund Support**: Full and partial refund capabilities

## Architecture

```
┌─────────────────┐
│  Checkout Form  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  Order Creation │────▶│  Payment Service │
└────────┬────────┘     └────────┬─────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐     ┌──────────────────┐
│  Payment Order  │────▶│ Payment Provider │
│     Creation    │     │   (Razorpay)     │
└────────┬────────┘     └────────┬─────────┘
         │                      │
         ▼                      ▼
┌─────────────────┐     ┌──────────────────┐
│  Gateway Checkout│     │  Webhook Handler │
└────────┬────────┘     └────────┬─────────┘
         │                      │
         ▼                      ▼
┌─────────────────┐     ┌──────────────────┐
│ Payment Verify  │     │  Status Update   │
└─────────────────┘     └──────────────────┘
```

## Setup

### 1. Install Dependencies

```bash
npm install razorpay
```

### 2. Configure Environment Variables

Add to your `.env.local`:

```env
# Payment Gateway (default: razorpay)
PAYMENT_GATEWAY="razorpay"

# Razorpay Configuration
RAZORPAY_KEY_ID="your_key_id"
RAZORPAY_KEY_SECRET="your_key_secret"
RAZORPAY_WEBHOOK_SECRET="your_webhook_secret"  # Optional but recommended

# Payment URLs (optional, defaults provided)
PAYMENT_CURRENCY="INR"
PAYMENT_SUCCESS_URL="http://localhost:4100/payment/success"
PAYMENT_FAILURE_URL="http://localhost:4100/payment/failure"
```

### 3. Get Razorpay Credentials

1. Sign up at [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Get your API keys from Settings → API Keys
3. For webhooks, configure webhook URL: `https://yourdomain.com/api/webhooks/razorpay`
4. Copy the webhook secret from Razorpay dashboard

## Usage

### Creating a Payment Order

```typescript
import { getPaymentProvider } from '@/lib/payment';

const provider = getPaymentProvider();

const paymentOrder = await provider.createOrder({
  orderId: 'order_123',
  amount: 1000.00, // Amount in rupees
  currency: 'INR',
  method: 'UPI',
  customer: {
    id: 'user_123',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+919876543210',
  },
  metadata: {
    orderNumber: 'ORD-123',
  },
});
```

### Verifying Payment

```typescript
const verification = await provider.verifyPayment({
  paymentId: 'pay_123',
  orderId: 'order_123',
  signature: 'razorpay_signature',
});
```

### Processing Refunds

```typescript
const refund = await provider.refund({
  paymentId: 'pay_123',
  amount: 500.00, // Optional: partial refund
  reason: 'Customer request',
  notes: 'Product damaged',
});
```

## API Routes

### POST `/api/payments/create-order`

Creates a payment order with the gateway.

**Request:**
```json
{
  "orderId": "order_uuid",
  "paymentMethod": "UPI"
}
```

**Response:**
```json
{
  "success": true,
  "requiresGateway": true,
  "paymentId": "payment_uuid",
  "gatewayOrderId": "order_xyz",
  "clientOptions": { ... }
}
```

### POST `/api/payments/verify`

Verifies payment after gateway redirect.

**Request:**
```json
{
  "paymentId": "payment_uuid",
  "razorpay_payment_id": "pay_xyz",
  "razorpay_order_id": "order_xyz",
  "razorpay_signature": "signature"
}
```

### POST `/api/webhooks/razorpay`

Webhook endpoint for Razorpay payment events.

**Headers:**
- `x-razorpay-signature`: Webhook signature for verification

## Adding a New Payment Provider

1. Create a new provider class extending `BasePaymentProvider`:

```typescript
import { BasePaymentProvider } from './base';
import type { PaymentProvider } from '@/types/payment';

export class StripeProvider extends BasePaymentProvider {
  getGatewayName(): PaymentGateway {
    return 'stripe';
  }

  async createOrder(request: CreatePaymentOrderRequest) {
    // Implement Stripe order creation
  }

  // Implement other required methods...
}
```

2. Register in `src/lib/payment/index.ts`:

```typescript
case 'stripe':
  paymentProviderInstance = new StripeProvider();
  break;
```

3. Add configuration in `src/lib/payment/config.ts`

## Payment Flow

### Online Payment Flow

1. User clicks "Place Order" in checkout
2. Order is created with status `PENDING`
3. Payment order is created with gateway
4. User is redirected to gateway checkout
5. User completes payment on gateway
6. Gateway redirects back with payment details
7. Payment is verified server-side
8. Order status updated to `CONFIRMED` and payment to `PAID`
9. Webhook confirms payment (async)

### Cash on Delivery Flow

1. User selects COD payment method
2. Order is created with status `PENDING`
3. Payment record created with status `PENDING`
4. No gateway integration needed
5. Order can be confirmed manually or on delivery

## Error Handling

All payment operations include comprehensive error handling:

- Invalid credentials → Configuration error
- Payment failure → Status updated, user notified
- Webhook verification failure → Logged, manual review
- Network errors → Retry logic (can be added)

## Security Considerations

1. **API Keys**: Never expose in client code
2. **Webhook Verification**: Always verify webhook signatures
3. **Payment Verification**: Always verify server-side, never trust client
4. **HTTPS**: Use HTTPS in production for all payment operations
5. **PCI Compliance**: Gateway handles sensitive card data

## Testing

### Test Mode

Razorpay provides test keys for development:

```env
RAZORPAY_KEY_ID="rzp_test_..."
RAZORPAY_KEY_SECRET="..."
```

### Test Cards

Use Razorpay test cards for testing:
- Success: `4111 1111 1111 1111`
- Failure: `4000 0000 0000 0002`

## Troubleshooting

### Payment Not Processing

1. Check environment variables are set correctly
2. Verify Razorpay credentials are valid
3. Check browser console for JavaScript errors
4. Verify webhook URL is accessible

### Webhook Not Working

1. Ensure webhook secret is configured
2. Check webhook URL is publicly accessible
3. Verify signature verification logic
4. Check server logs for errors

### Payment Verification Failing

1. Ensure signature is being passed correctly
2. Verify payment ID and order ID match
3. Check gateway order status in dashboard
4. Review payment metadata

## Support

For issues or questions:
1. Check Razorpay documentation: https://razorpay.com/docs/
2. Review server logs for detailed error messages
3. Check payment gateway dashboard for transaction status

