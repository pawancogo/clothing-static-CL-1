/**
 * HTML Formatters - Reusable HTML email templates
 * 
 * These formatters can be customized or replaced in other projects.
 * They generate complete HTML email bodies that can be passed to EmailServiceCore.
 */

export interface ContactFormData {
  name: string;
  email: string;
  subject?: string;
  message: string;
  phone?: string;
  budget?: string;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  discount?: number;
  shipping?: number;
  tax?: number;
  total: number;
  shippingAddress?: ShippingAddress;
  additionalInfo?: string;
  deliveryInstructions?: string;
}

export interface HtmlFormatterOptions {
  currencySymbol?: string;
  companyName?: string;
  supportEmail?: string;
}

/**
 * Escape HTML to prevent XSS
 */
export function escapeHtml(text: string | undefined): string {
  if (!text) return '';
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Format contact form confirmation HTML for customer
 */
export function formatContactFormHTML(
  data: ContactFormData,
  options: HtmlFormatterOptions = {}
): string {
  const { companyName = 'Us', supportEmail } = options;
  
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #48bb78; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f7fafc; padding: 20px; margin-top: 10px; }
    .field { margin-bottom: 15px; }
    .label { font-weight: bold; color: #2d3748; }
    .value { margin-top: 5px; padding: 10px; background-color: white; border-left: 3px solid #4299e1; }
    .message-box { padding: 15px; background-color: white; border-left: 3px solid #48bb78; margin-top: 10px; white-space: pre-wrap; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #718096; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>✅ Thank You for Contacting ${escapeHtml(companyName)}!</h2>
    </div>
    <div class="content">
      <p>Dear ${escapeHtml(data.name)},</p>
      <p>We have received your message and will get back to you soon.</p>
      <div class="field">
        <div class="label">Your Message:</div>
        <div class="message-box">${escapeHtml(data.message)}</div>
      </div>
      ${data.subject ? `<div class="field"><div class="label">Subject:</div><div class="value">${escapeHtml(data.subject)}</div></div>` : ''}
      <div class="footer">
        <p>We'll respond to ${escapeHtml(data.email)} within 24 hours.</p>
        ${supportEmail ? `<p>Or contact us directly at ${escapeHtml(supportEmail)}</p>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Format website enquiry HTML for admin
 */
export function formatWebsiteEnquiryHTML(
  data: ContactFormData,
  options: HtmlFormatterOptions = {}
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #805ad5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f7fafc; padding: 20px; margin-top: 10px; }
    .field { margin-bottom: 15px; }
    .label { font-weight: bold; color: #2d3748; }
    .value { margin-top: 5px; padding: 10px; background-color: white; border-left: 3px solid #805ad5; }
    .message-box { padding: 15px; background-color: white; border-left: 3px solid #48bb78; margin-top: 10px; white-space: pre-wrap; }
    .highlight { background-color: #fef3c7; padding: 10px; border-radius: 5px; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>🌐 New Website Enquiry</h2>
    </div>
    <div class="content">
      <div class="field">
        <div class="label">Name:</div>
        <div class="value">${escapeHtml(data.name)}</div>
      </div>
      <div class="field">
        <div class="label">Email:</div>
        <div class="value">${escapeHtml(data.email)}</div>
      </div>
      ${data.phone ? `<div class="field"><div class="label">Phone:</div><div class="value">${escapeHtml(data.phone)}</div></div>` : ''}
      ${data.budget ? `<div class="field"><div class="label">Budget Range:</div><div class="value">${escapeHtml(data.budget)}</div></div>` : ''}
      <div class="field">
        <div class="label">Message:</div>
        <div class="message-box">${escapeHtml(data.message)}</div>
      </div>
      <div class="highlight">
        <strong>Note:</strong> This enquiry is about creating a similar e-commerce website.
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Format order confirmation HTML for customer
 */
export function formatOrderConfirmationHTML(
  orderData: OrderData,
  options: HtmlFormatterOptions = {}
): string {
  const { currencySymbol = '₹', companyName = 'Us' } = options;
  
  const itemsList = orderData.items.map(item => 
    `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${currencySymbol}${(item.price * item.quantity).toFixed(2)}</td></tr>`
  ).join('');

  const shippingAddressText = orderData.shippingAddress
    ? `${escapeHtml(orderData.shippingAddress.fullName)}<br>${escapeHtml(orderData.shippingAddress.address)}<br>${escapeHtml(orderData.shippingAddress.city)}, ${escapeHtml(orderData.shippingAddress.state)} ${escapeHtml(orderData.shippingAddress.postalCode)}<br>${escapeHtml(orderData.shippingAddress.country)}<br>Phone: ${escapeHtml(orderData.shippingAddress.phone)}`
    : 'Not provided';

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #48bb78; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f7fafc; padding: 20px; margin-top: 10px; }
    .order-number { font-size: 24px; font-weight: bold; color: #48bb78; margin: 20px 0; }
    .section { margin: 20px 0; padding: 15px; background-color: white; border-radius: 5px; }
    .section-title { font-weight: bold; color: #2d3748; margin-bottom: 10px; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; }
    table th, table td { padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    table th { background-color: #edf2f7; font-weight: bold; }
    .summary { background-color: #edf2f7; padding: 15px; border-radius: 5px; }
    .summary-row { display: flex; justify-content: space-between; margin: 5px 0; }
    .total { font-size: 18px; font-weight: bold; color: #2d3748; border-top: 2px solid #cbd5e0; padding-top: 10px; margin-top: 10px; }
    .address { background-color: #f7fafc; padding: 10px; border-radius: 3px; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #718096; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>✅ Order Confirmed!</h2>
    </div>
    <div class="content">
      <div style="text-align: center;">
        <div class="order-number">Order #${escapeHtml(orderData.orderNumber)}</div>
        <p>Thank you for your order, ${escapeHtml(orderData.customerName)}!</p>
      </div>
      <div class="section">
        <div class="section-title">📦 Order Items</div>
        <table>
          <thead>
            <tr><th>Item</th><th>Qty</th><th>Price</th></tr>
          </thead>
          <tbody>${itemsList}</tbody>
        </table>
      </div>
      <div class="section">
        <div class="section-title">💰 Order Summary</div>
        <div class="summary">
          <div class="summary-row"><span>Subtotal:</span><span>${currencySymbol}${orderData.subtotal.toFixed(2)}</span></div>
          <div class="summary-row"><span>Discount:</span><span>${orderData.discount ? `${currencySymbol}${orderData.discount.toFixed(2)}` : `${currencySymbol}0.00`}</span></div>
          <div class="summary-row"><span>Shipping:</span><span>${orderData.shipping ? `${currencySymbol}${orderData.shipping.toFixed(2)}` : `${currencySymbol}0.00`}</span></div>
          <div class="summary-row"><span>Tax:</span><span>${currencySymbol}${orderData.tax ? orderData.tax.toFixed(2) : '0.00'}</span></div>
          <div class="summary-row total"><span>Total:</span><span>${currencySymbol}${orderData.total.toFixed(2)}</span></div>
        </div>
      </div>
      <div class="section">
        <div class="section-title">📍 Shipping Address</div>
        <div class="address">${shippingAddressText}</div>
      </div>
      ${orderData.deliveryInstructions || orderData.additionalInfo ? `
      <div class="section">
        <div class="section-title">📝 Additional Information</div>
        ${orderData.deliveryInstructions ? `<p><strong>Delivery Instructions:</strong> ${escapeHtml(orderData.deliveryInstructions)}</p>` : ''}
        ${orderData.additionalInfo ? `<p><strong>Additional Info:</strong> ${escapeHtml(orderData.additionalInfo)}</p>` : ''}
      </div>` : ''}
      <div class="footer">
        <p>We'll send you another email when your order ships.</p>
        <p>Thank you for shopping with ${escapeHtml(companyName)}!</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Format order notification HTML for admin
 */
export function formatOrderNotificationHTML(
  orderData: OrderData,
  options: HtmlFormatterOptions = {}
): string {
  const { currencySymbol = '₹' } = options;
  
  const itemsList = orderData.items.map(item => 
    `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${currencySymbol}${(item.price * item.quantity).toFixed(2)}</td></tr>`
  ).join('');

  const shippingAddressText = orderData.shippingAddress
    ? `${escapeHtml(orderData.shippingAddress.fullName)}<br>${escapeHtml(orderData.shippingAddress.address)}<br>${escapeHtml(orderData.shippingAddress.city)}, ${escapeHtml(orderData.shippingAddress.state)} ${escapeHtml(orderData.shippingAddress.postalCode)}<br>${escapeHtml(orderData.shippingAddress.country)}<br>Phone: ${escapeHtml(orderData.shippingAddress.phone)}`
    : 'Not provided';

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #e53e3e; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f7fafc; padding: 20px; margin-top: 10px; }
    .order-number { font-size: 24px; font-weight: bold; color: #e53e3e; margin: 20px 0; }
    .section { margin: 20px 0; padding: 15px; background-color: white; border-radius: 5px; }
    .section-title { font-weight: bold; color: #2d3748; margin-bottom: 10px; font-size: 16px; }
    .customer-info { background-color: #edf2f7; padding: 15px; border-radius: 5px; }
    table { width: 100%; border-collapse: collapse; }
    table th, table td { padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    table th { background-color: #edf2f7; font-weight: bold; }
    .summary { background-color: #edf2f7; padding: 15px; border-radius: 5px; }
    .summary-row { display: flex; justify-content: space-between; margin: 5px 0; }
    .total { font-size: 18px; font-weight: bold; color: #2d3748; border-top: 2px solid #cbd5e0; padding-top: 10px; margin-top: 10px; }
    .address { background-color: #f7fafc; padding: 10px; border-radius: 3px; }
    .alert { background-color: #fed7d7; border-left: 4px solid #e53e3e; padding: 15px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>🛒 New Order Received</h2>
    </div>
    <div class="content">
      <div style="text-align: center;">
        <div class="order-number">Order #${escapeHtml(orderData.orderNumber)}</div>
        <p>A new order has been placed!</p>
      </div>
      <div class="section">
        <div class="section-title">👤 Customer Information</div>
        <div class="customer-info">
          <p><strong>Name:</strong> ${escapeHtml(orderData.customerName)}</p>
          <p><strong>Email:</strong> ${escapeHtml(orderData.customerEmail)}</p>
          <p><strong>Phone:</strong> ${orderData.customerPhone ? escapeHtml(orderData.customerPhone) : 'Not provided'}</p>
        </div>
      </div>
      <div class="section">
        <div class="section-title">📦 Order Items</div>
        <table>
          <thead>
            <tr><th>Item</th><th>Qty</th><th>Price</th></tr>
          </thead>
          <tbody>${itemsList}</tbody>
        </table>
      </div>
      <div class="section">
        <div class="section-title">💰 Order Summary</div>
        <div class="summary">
          <div class="summary-row"><span>Subtotal:</span><span>${currencySymbol}${orderData.subtotal.toFixed(2)}</span></div>
          <div class="summary-row"><span>Discount:</span><span>${orderData.discount ? `${currencySymbol}${orderData.discount.toFixed(2)}` : `${currencySymbol}0.00`}</span></div>
          <div class="summary-row"><span>Shipping:</span><span>${orderData.shipping ? `${currencySymbol}${orderData.shipping.toFixed(2)}` : `${currencySymbol}0.00`}</span></div>
          <div class="summary-row"><span>Tax:</span><span>${currencySymbol}${orderData.tax ? orderData.tax.toFixed(2) : '0.00'}</span></div>
          <div class="summary-row total"><span>Total:</span><span>${currencySymbol}${orderData.total.toFixed(2)}</span></div>
        </div>
      </div>
      <div class="section">
        <div class="section-title">📍 Shipping Address</div>
        <div class="address">${shippingAddressText}</div>
      </div>
      ${orderData.deliveryInstructions || orderData.additionalInfo ? `
      <div class="section">
        <div class="section-title">📝 Additional Information</div>
        ${orderData.deliveryInstructions ? `<p><strong>Delivery Instructions:</strong> ${escapeHtml(orderData.deliveryInstructions)}</p>` : ''}
        ${orderData.additionalInfo ? `<p><strong>Additional Info:</strong> ${escapeHtml(orderData.additionalInfo)}</p>` : ''}
      </div>` : ''}
      <div class="alert">
        <strong>Action Required:</strong> Please process this order and update the customer.
      </div>
    </div>
  </div>
</body>
</html>`;
}



