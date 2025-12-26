# Email Service - Isolated and Reusable

Isolated email service that can be used in any project with minimal changes.

## Files

- `email-service-core.ts` - Core EmailJS integration (zero dependencies, copy as-is)
- `html-formatters.ts` - HTML email templates (customize if needed)
- `index.ts` - Project wrapper (customize for your project)

## Quick Start in Another Project

### 1. Copy Files

Copy these 3 files to your project:
- `email-service-core.ts` (no changes needed)
- `html-formatters.ts` (customize if needed)
- Create your own `index.ts`

### 2. Minimal Setup

```typescript
// src/services/email/index.ts
import { EmailServiceCore } from './email-service-core';
import { formatOrderConfirmationHTML, type OrderData } from './html-formatters';

const customerService = new EmailServiceCore({
  serviceId: process.env.EMAILJS_SERVICE_ID!,
  templateId: process.env.EMAILJS_CUSTOMER_TEMPLATE_ID!,
  publicKey: process.env.EMAILJS_PUBLIC_KEY!,
});

export class EmailService {
  async sendOrderConfirmation(orderData: OrderData) {
    const subject = `Order #${orderData.orderNumber}`;
    const body = formatOrderConfirmationHTML(orderData, {
      currencySymbol: '$',      // Your currency
      companyName: 'My Store'   // Your company name
    });
    return customerService.sendEmail({ subject, body });
  }
}

export const emailService = new EmailService();
```

### 3. Use It

```typescript
import { emailService } from './services/email';
await emailService.sendOrderConfirmation(orderData);
```

## Configuration

### Direct Config
```typescript
const service = new EmailServiceCore({
  serviceId: 'service_xxx',
  templateId: 'template_xxx',
  publicKey: 'xxx'
});
```

### Environment Variables
```typescript
import { createEmailServiceFromEnv } from './email-service-core';
const service = createEmailServiceFromEnv('MYAPP_EMAILJS_', 'TEMPLATE_ID');
```

## Customization

- **HTML Templates**: Modify `html-formatters.ts` or create your own
- **Wrapper**: Customize `index.ts` for your business logic
- **Options**: Currency symbol, company name, etc. via `HtmlFormatterOptions`
