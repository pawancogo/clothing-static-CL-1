// Email Templates
// HTML email templates for various onboarding flows

const baseStyles = `
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    .button { display: inline-block; padding: 14px 28px; background: #4F46E5; color: #ffffff !important; font-weight: 600; text-decoration: none; border-radius: 6px; margin: 20px 0; border: 1px solid #4338CA; box-shadow: 0 4px 10px rgba(79,70,229,0.25); }
    .button:hover { background: #4338CA; }
    .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
    .code { background: #f3f4f6; padding: 10px; border-radius: 4px; font-family: monospace; margin: 10px 0; }
  </style>
`;

/**
 * Email verification template
 */
export function getEmailVerificationTemplate(data: {
  name: string;
  verificationLink: string;
  verificationCode?: string;
}): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Verify Your Email Address</h1>
        </div>
        <div class="content">
          <p>Hello ${data.name},</p>
          <p>Thank you for registering! Please verify your email address to complete your account setup.</p>
          
          <div style="text-align: center;">
            <a href="${data.verificationLink}" class="button">Verify Email Address</a>
          </div>
          
          ${data.verificationCode ? `
            <p>Or use this verification code:</p>
            <div class="code">${data.verificationCode}</div>
          ` : ''}
          
          <p>This link will expire in 24 hours.</p>
          <p>If you didn't create an account, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Verify Your Email Address
    
    Hello ${data.name},
    
    Thank you for registering! Please verify your email address by clicking the link below:
    
    ${data.verificationLink}
    
    ${data.verificationCode ? `Or use this verification code: ${data.verificationCode}` : ''}
    
    This link will expire in 24 hours.
    
    If you didn't create an account, please ignore this email.
  `;

  return { html, text };
}

/**
 * Password reset template
 */
export function getPasswordResetTemplate(data: {
  name: string;
  resetLink: string;
  verificationCode?: string;
  accountType?: 'customer' | 'supplier' | 'admin';
  expiresInHours?: number;
}): { html: string; text: string } {
  const personaLabel = data.accountType
    ? `${data.accountType.charAt(0).toUpperCase()}${data.accountType.slice(1)}`
    : 'Account';
  const expiresIn = data.expiresInHours ?? 1;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Reset Your Password</h1>
        </div>
        <div class="content">
          <p>Hello ${data.name},</p>
          <p>We received a request to reset the password for your ${personaLabel.toLowerCase()}.</p>

          <div style="text-align: center;">
            <a href="${data.resetLink}" class="button">Create a New Password</a>
          </div>

          ${data.verificationCode ? `
            <p>If the button doesn't work, enter this code on the reset page:</p>
            <div class="code">${data.verificationCode}</div>
          ` : ''}

          <p>This link will expire in ${expiresIn} hour${expiresIn === 1 ? '' : 's'}. If you didn't request this change, you can safely ignore this email.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Reset Your Password

    Hello ${data.name},

    We received a request to reset the password for your ${personaLabel.toLowerCase()}.

    Use this link to create a new password (expires in ${expiresIn} hour${expiresIn === 1 ? '' : 's'}):
    ${data.resetLink}

    ${data.verificationCode ? `Reset code: ${data.verificationCode}` : ''}

    If you didn't request this change, you can safely ignore this email.
  `;

  return { html, text };
}

/**
 * Supplier onboarding approval template
 */
export function getSupplierApprovalTemplate(data: {
  organizationName: string;
  loginLink: string;
}): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Supplier Account Approved</h1>
        </div>
        <div class="content">
          <p>Hello ${data.organizationName},</p>
          <p>Great news! Your supplier account has been approved by our admin team.</p>
          <p>You can now start managing your products and orders on our platform.</p>
          
          <div style="text-align: center;">
            <a href="${data.loginLink}" class="button">Login to Dashboard</a>
          </div>
          
          <p>If you have any questions, please contact our support team.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Supplier Account Approved
    
    Hello ${data.organizationName},
    
    Great news! Your supplier account has been approved by our admin team.
    
    You can now start managing your products and orders on our platform.
    
    Login here: ${data.loginLink}
    
    If you have any questions, please contact our support team.
  `;

  return { html, text };
}

/**
 * Supplier onboarding rejection template
 */
export function getSupplierRejectionTemplate(data: {
  organizationName: string;
  reason?: string;
}): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header" style="background: #dc2626;">
          <h1>Supplier Account Review</h1>
        </div>
        <div class="content">
          <p>Hello ${data.organizationName},</p>
          <p>We regret to inform you that your supplier account application could not be approved at this time.</p>
          
          ${data.reason ? `
            <p><strong>Reason:</strong></p>
            <p>${data.reason}</p>
          ` : ''}
          
          <p>If you believe this is an error or would like to provide additional information, please contact our support team.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Supplier Account Review
    
    Hello ${data.organizationName},
    
    We regret to inform you that your supplier account application could not be approved at this time.
    
    ${data.reason ? `Reason: ${data.reason}` : ''}
    
    If you believe this is an error or would like to provide additional information, please contact our support team.
  `;

  return { html, text };
}

/**
 * Admin invitation template
 */
export function getAdminInvitationTemplate(data: {
  name: string;
  invitationLink: string;
  invitedBy: string;
}): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Admin Account Invitation</h1>
        </div>
        <div class="content">
          <p>Hello ${data.name},</p>
          <p>You have been invited by ${data.invitedBy} to join as an administrator on our platform.</p>
          
          <div style="text-align: center;">
            <a href="${data.invitationLink}" class="button">Accept Invitation</a>
          </div>
          
          <p>This invitation link will expire in 7 days.</p>
          <p>If you didn't expect this invitation, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Admin Account Invitation
    
    Hello ${data.name},
    
    You have been invited by ${data.invitedBy} to join as an administrator on our platform.
    
    Accept invitation: ${data.invitationLink}
    
    This invitation link will expire in 7 days.
    
    If you didn't expect this invitation, please ignore this email.
  `;

  return { html, text };
}

/**
 * Supplier invitation template
 */
export function getSupplierInvitationTemplate(data: {
  name: string;
  organizationName: string;
  invitationLink: string;
  role: string;
  invitedBy: string;
}): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Supplier Team Invitation</h1>
        </div>
        <div class="content">
          <p>Hello ${data.name},</p>
          <p>You have been invited by ${data.invitedBy} to join <strong>${data.organizationName}</strong> as a <strong>${data.role}</strong>.</p>
          
          <div style="text-align: center;">
            <a href="${data.invitationLink}" class="button">Accept Invitation</a>
          </div>
          
          <p>This invitation link will expire in 7 days.</p>
          <p>If you didn't expect this invitation, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Supplier Team Invitation
    
    Hello ${data.name},
    
    You have been invited by ${data.invitedBy} to join ${data.organizationName} as a ${data.role}.
    
    Accept invitation: ${data.invitationLink}
    
    This invitation link will expire in 7 days.
    
    If you didn't expect this invitation, please ignore this email.
  `;

  return { html, text };
}

