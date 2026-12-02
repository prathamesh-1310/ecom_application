const escapeHtml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (match) => {
    const escapes = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return escapes[match];
  });
};

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDateTime = (value) => {
  if (!value) return new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  try {
    return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return String(value);
  }
};

const getFrontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

const parseAddress = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const BADGE_STYLES = {
  gold: 'background:#241D11;color:#E7C882;border:1px solid #C9A96E;',
  success: 'background:#ECFDF5;color:#065F46;border:1px solid #A7F3D0;',
  warning: 'background:#FFFBEB;color:#92400E;border:1px solid #FCD34D;',
  danger: 'background:#FEF2F2;color:#991B1B;border:1px solid #FCA5A5;',
  info: 'background:#F3F4F6;color:#1F2937;border:1px solid #D1D5DB;',
};

const renderBadge = (label, tone = 'gold') => {
  const style = BADGE_STYLES[tone] || BADGE_STYLES.gold;
  return `<span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;${style}">${escapeHtml(label)}</span>`;
};

const renderKeyValueCard = (title, rows) => {
  const validRows = rows.filter((r) => r && r.value !== undefined && r.value !== null && r.value !== '');
  const rowsHtml = validRows
    .map(
      (row, idx) => `
      <tr>
        <td style="padding:8px 0;font-size:13px;color:#6B635B;${idx < validRows.length - 1 ? 'border-bottom:1px solid #EDE6DA;' : ''}width:42%;vertical-align:top;">
          ${escapeHtml(row.label)}
        </td>
        <td style="padding:8px 0;font-size:13px;color:#111111;font-weight:${row.bold ? '700' : '500'};text-align:right;${idx < validRows.length - 1 ? 'border-bottom:1px solid #EDE6DA;' : ''}vertical-align:top;">
          ${row.rawHtml ? row.value : escapeHtml(row.value)}
        </td>
      </tr>`
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF8F5;border:1px solid #E2D9CC;border-radius:8px;margin:20px 0;">
      <tr>
        <td style="padding:18px 20px;">
          ${
            title
              ? `<div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#8C6218;margin-bottom:10px;">${escapeHtml(title)}</div>`
              : ''
          }
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${rowsHtml}
          </table>
        </td>
      </tr>
    </table>`;
};

const renderItemsTable = (items = []) => {
  if (!items || items.length === 0) return '';
  const itemRows = items
    .map(
      (item, index) => `
      <tr style="background:${index % 2 === 0 ? '#FFFFFF' : '#FAF8F5'};">
        <td style="padding:12px 10px;border-bottom:1px solid #EDE6DA;font-size:13px;color:#111111;">
          <div style="font-weight:600;color:#111111;">${escapeHtml(item.productName || 'Piercing Jewelry')}</div>
          <div style="font-size:11px;color:#7A7167;margin-top:2px;">SKU: ${escapeHtml(item.sku || 'N/A')}</div>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #EDE6DA;font-size:13px;color:#333333;text-align:center;">
          ${escapeHtml(item.quantity)}
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #EDE6DA;font-size:13px;color:#555555;text-align:right;">
          ${formatCurrency(item.unitPrice)}
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #EDE6DA;font-size:13px;font-weight:700;color:#111111;text-align:right;">
          ${formatCurrency(item.totalPrice)}
        </td>
      </tr>`
    )
    .join('');

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E2D9CC;border-radius:8px;overflow:hidden;margin:20px 0;">
      <thead>
        <tr style="background:#111111;">
          <th align="left" style="padding:10px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#D4AF37;">Item</th>
          <th align="center" style="padding:10px 8px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#D4AF37;">Qty</th>
          <th align="right" style="padding:10px 8px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#D4AF37;">Price</th>
          <th align="right" style="padding:10px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#D4AF37;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>`;
};

const renderOrderTotals = (order) => {
  const discount = Number(order.discount || 0);
  const shipping = Number(order.shippingCharge || 0);
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF8F5;border:1px solid #E2D9CC;border-radius:8px;margin:16px 0;">
      <tr>
        <td style="padding:16px 20px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td style="padding:4px 0;font-size:13px;color:#6B635B;">Subtotal</td>
              <td style="padding:4px 0;font-size:13px;color:#111111;text-align:right;">${formatCurrency(order.subtotal)}</td>
            </tr>
            ${
              discount > 0
                ? `<tr>
                    <td style="padding:4px 0;font-size:13px;color:#065F46;">Discount Applied</td>
                    <td style="padding:4px 0;font-size:13px;color:#065F46;font-weight:600;text-align:right;">-${formatCurrency(discount)}</td>
                  </tr>`
                : ''
            }
            <tr>
              <td style="padding:4px 0;font-size:13px;color:#6B635B;">Shipping</td>
              <td style="padding:4px 0;font-size:13px;color:#111111;text-align:right;">${shipping === 0 ? 'FREE' : formatCurrency(shipping)}</td>
            </tr>
            <tr>
              <td style="padding:4px 0 12px;font-size:13px;color:#6B635B;">Tax (3% GST)</td>
              <td style="padding:4px 0 12px;font-size:13px;color:#111111;text-align:right;">${formatCurrency(order.tax)}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;border-top:2px solid #C9A96E;font-size:15px;font-weight:700;color:#111111;">Total Amount</td>
              <td style="padding:12px 0 0;border-top:2px solid #C9A96E;font-size:17px;font-weight:700;color:#8C6218;text-align:right;">${formatCurrency(order.totalAmount)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
};

const renderAddressBlock = (addressJson, title = 'Shipping Destination') => {
  const addr = parseAddress(addressJson);
  if (!addr.fullName && !addr.addressLine1 && !addr.city) return '';
  const line2 = addr.addressLine2 ? `, ${escapeHtml(addr.addressLine2)}` : '';
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF8F5;border:1px solid #E2D9CC;border-radius:8px;margin:16px 0;">
      <tr>
        <td style="padding:16px 20px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#8C6218;margin-bottom:8px;">${escapeHtml(title)}</div>
          <div style="font-size:14px;font-weight:700;color:#111111;">${escapeHtml(addr.fullName || 'Valued Customer')}</div>
          <div style="font-size:13px;color:#4B453F;line-height:1.55;margin-top:4px;">
            ${escapeHtml(addr.addressLine1 || '')}${line2}<br/>
            ${escapeHtml(addr.city || '')}${addr.state ? `, ${escapeHtml(addr.state)}` : ''} ${escapeHtml(addr.postalCode || '')}<br/>
            ${escapeHtml(addr.country || 'India')}
            ${addr.phone ? `<br/>Phone: ${escapeHtml(addr.phone)}` : ''}
          </div>
        </td>
      </tr>
    </table>`;
};

const renderPolicyNotice = (policyVersion = '1.0', acceptedAt) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#111111;border:1px solid #C9A96E;border-radius:8px;margin:22px 0;">
    <tr>
      <td style="padding:18px 20px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#D4AF37;margin-bottom:8px;">
          Strict No Return &amp; No Refund Policy
        </div>
        <p style="margin:0;font-size:12.5px;line-height:1.6;color:#EFECE6;">
          Due to strict body piercing hygiene and safety standards, all sales are final. Piercing jewelry and studio equipment cannot be returned, exchanged, or refunded after order placement, except where required by law or approved by Admin as an exceptional case (with photo proof within 48 hours of delivery).
        </p>
        ${
          acceptedAt
            ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid #2D2A24;font-size:11px;color:#C9A96E;">
                Accepted Policy v${escapeHtml(policyVersion)} on ${escapeHtml(formatDateTime(acceptedAt))}
              </div>`
            : ''
        }
      </td>
    </tr>
  </table>`;

const renderCtaButton = (label, url) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:26px 0 10px;">
    <tr>
      <td align="center">
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#111111;color:#D4AF37;border:1px solid #C9A96E;padding:13px 28px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;text-decoration:none;">
          ${escapeHtml(label)}
        </a>
      </td>
    </tr>
  </table>`;

const renderEmailLayout = ({
  category = 'NOTIFICATION',
  badge,
  badgeTone = 'gold',
  heading,
  subheading,
  bodyHtml,
  cta,
  secondaryCta,
  showPolicyNotice = false,
  policyVersion,
  policyAcceptedAt,
  footerNote,
}) => {
  const baseUrl = getFrontendUrl();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE6;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1A1A1A;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4EFE6;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#FFFFFF;border:1px solid #E2D9CC;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px rgba(17,17,17,0.06);">
          <!-- Top Gold Accent -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#996515,#D4AF37,#996515);background-color:#C9A96E;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Luxury Header -->
          <tr>
            <td style="background-color:#111111;padding:28px 30px;text-align:center;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;letter-spacing:6px;color:#D4AF37;">
                AURELIA
              </div>
              <div style="font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:#BEB5A6;margin-top:6px;">
                Fine Piercing Jewelry &amp; Studio Supplies
              </div>
              <div style="margin-top:14px;">
                <span style="display:inline-block;padding:4px 10px;border:1px solid #4A3E28;border-radius:4px;font-size:10px;letter-spacing:1.6px;text-transform:uppercase;color:#C9A96E;">
                  ${escapeHtml(category)}
                </span>
              </div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:32px 30px 24px;">
              ${badge ? `<div style="margin-bottom:14px;">${renderBadge(badge, badgeTone)}</div>` : ''}
              <h1 style="margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.3;color:#111111;font-weight:700;">
                ${escapeHtml(heading)}
              </h1>
              ${
                subheading
                  ? `<p style="margin:0 0 20px;font-size:14.5px;line-height:1.6;color:#5A534A;">${escapeHtml(subheading)}</p>`
                  : ''
              }

              ${bodyHtml}

              ${showPolicyNotice ? renderPolicyNotice(policyVersion, policyAcceptedAt) : ''}

              ${cta ? renderCtaButton(cta.label, cta.url) : ''}
              ${
                secondaryCta
                  ? `<div style="text-align:center;margin-top:8px;">
                      <a href="${escapeHtml(secondaryCta.url)}" target="_blank" rel="noopener noreferrer" style="font-size:12.5px;color:#8C6218;text-decoration:underline;font-weight:600;">
                        ${escapeHtml(secondaryCta.label)}
                      </a>
                    </div>`
                  : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF8F5;border-top:1px solid #E2D9CC;padding:22px 30px;text-align:center;">
              ${
                footerNote
                  ? `<p style="margin:0 0 12px;font-size:12px;color:#6B635B;line-height:1.5;">${escapeHtml(footerNote)}</p>`
                  : ''
              }
              <div style="font-size:11.5px;color:#8C6218;margin-bottom:10px;">
                <a href="${escapeHtml(baseUrl)}/catalog" style="color:#8C6218;text-decoration:none;margin:0 8px;">Retail Store</a>
                &bull;
                <a href="${escapeHtml(baseUrl)}/b2b/login" style="color:#8C6218;text-decoration:none;margin:0 8px;">B2B Wholesale</a>
                &bull;
                <a href="${escapeHtml(baseUrl)}/account" style="color:#8C6218;text-decoration:none;margin:0 8px;">My Account</a>
                &bull;
                <a href="${escapeHtml(baseUrl)}/policy" style="color:#8C6218;text-decoration:none;margin:0 8px;">Return Policy</a>
              </div>
              <div style="font-size:11px;color:#8E857B;">
                &copy; ${new Date().getFullYear()} AURELIA Fine Piercing Jewelry. All rights reserved.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

/* ============================================================================
 * 1. CUSTOMER AUTH & B2B ONBOARDING EMAILS
 * ========================================================================== */

export const buildRegistrationOtpEmail = ({ name, email, otp, expiresInMinutes = 15, isResend = false }) => {
  const subject = isResend
    ? `New Verification Code: ${otp} — AURELIA Account Setup`
    : `Verify Your Email (${otp}) — AURELIA Account Setup`;

  const formattedOtp = String(otp || '').split('').join(' ');

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(name || 'Valued Guest')}</strong>,
    </p>
    <p style="margin:0 0 18px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      ${
        isResend
          ? 'As requested, here is your new one-time verification code to complete your <strong>AURELIA</strong> retail account setup.'
          : 'Use the one-time verification code below to verify your email address and activate your <strong>AURELIA</strong> retail account.'
      }
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#111111;border:1px solid #C9A96E;border-radius:10px;margin:22px 0;">
      <tr>
        <td style="padding:24px 20px;text-align:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#C9A96E;margin-bottom:10px;">
            Your 6-Digit Verification OTP
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:#FFFFFF;background:#1D1A15;border:1px dashed #8C6218;border-radius:8px;padding:14px 18px;display:inline-block;">
            ${escapeHtml(formattedOtp)}
          </div>
          <div style="margin-top:12px;font-size:12.5px;color:#E7C882;font-weight:600;">
            Valid for ${escapeHtml(expiresInMinutes)} minutes
          </div>
        </td>
      </tr>
    </table>

    ${renderKeyValueCard('Verification Details', [
      { label: 'Account Email', value: email, bold: true },
      { label: 'Code Validity', value: `${expiresInMinutes} Minutes`, bold: true },
      { label: 'Issued At', value: formatDateTime(new Date()) },
    ])}

    <p style="margin:14px 0 0;font-size:12.5px;line-height:1.6;color:#6B635B;">
      For your security, never share this verification code with anyone. Our team will never ask you for your OTP.
    </p>
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ACCOUNT VERIFICATION',
      badge: isResend ? 'New OTP Issued' : 'Email Verification',
      badgeTone: 'gold',
      heading: 'Verify Your Email Address',
      subheading: `Enter this 6-digit OTP on the registration page within ${expiresInMinutes} minutes.`,
      bodyHtml,
      footerNote: 'If you did not initiate an AURELIA account registration, you can safely ignore this email.',
    }),
    text: `Hi ${name || 'Guest'}, your AURELIA verification OTP is ${otp}. It is valid for ${expiresInMinutes} minutes. Never share this code with anyone.`,
  };
};

export const buildRetailWelcomeEmail = ({ user }) => {
  const baseUrl = getFrontendUrl();
  const subject = 'Welcome to AURELIA — Your Fine Piercing Jewelry Account';
  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(user.name)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Welcome to <strong>AURELIA</strong>. Your retail account has been created, giving you full access to implant-grade titanium, solid 14k/18k gold piercing jewelry, real-time order tracking, and instant tax invoices.
    </p>
    ${renderKeyValueCard('Account Summary', [
      { label: 'Account Holder', value: user.name, bold: true },
      { label: 'Email Address', value: user.email },
      { label: 'Account Type', value: 'Retail Customer' },
      { label: 'Registered On', value: formatDateTime(user.createdAt) },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'WELCOME TO AURELIA',
      badge: 'Account Activated',
      badgeTone: 'success',
      heading: 'Welcome to AURELIA',
      subheading: 'Curated, sterile-grade piercing jewelry crafted for discerning collectors.',
      bodyHtml,
      showPolicyNotice: true,
      cta: { label: 'Explore the Collection', url: `${baseUrl}/catalog` },
      secondaryCta: { label: 'Manage Your Account', url: `${baseUrl}/account` },
      footerNote: 'You are receiving this email because an AURELIA account was registered with this address.',
    }),
    text: `Welcome to AURELIA, ${user.name}! Your retail account (${user.email}) is active. Browse our collection at ${baseUrl}/catalog.`,
  };
};

export const buildB2BApplicationReceivedEmail = ({ user, application }) => {
  const baseUrl = getFrontendUrl();
  const subject = `B2B Wholesale Application Received — ${application.companyName}`;
  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(user.name)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Thank you for applying for an <strong>AURELIA B2B Wholesale Partner Account</strong>. Our compliance team is currently reviewing your studio and business credentials. You will receive an email as soon as your wholesale pricing tiers are unlocked.
    </p>
    ${renderKeyValueCard('Wholesale Application Details', [
      { label: 'Company / Studio', value: application.companyName, bold: true },
      { label: 'Business Type', value: application.businessType },
      { label: 'GST / Tax ID', value: application.gstNumber || 'Not Provided' },
      { label: 'Expected Monthly Volume', value: application.expectedVolume || 'Standard' },
      { label: 'Current Status', value: 'Pending Admin Review', bold: true },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'B2B WHOLESALE PORTAL',
      badge: 'Pending Approval',
      badgeTone: 'warning',
      heading: 'Wholesale Application Submitted',
      subheading: 'We have received your business verification details.',
      bodyHtml,
      cta: { label: 'Check Application Status', url: `${baseUrl}/b2b/pending` },
      footerNote: 'Typical wholesale verification takes 1–2 business days.',
    }),
    text: `Hi ${user.name}, your B2B wholesale application for ${application.companyName} has been received and is currently PENDING review.`,
  };
};

export const buildB2BStatusUpdatedEmail = ({ user, application }) => {
  const baseUrl = getFrontendUrl();
  const status = String(application.status || 'PENDING').toUpperCase();

  const statusConfig = {
    APPROVED: {
      badge: 'Wholesale Approved',
      tone: 'success',
      subject: `Approved: Welcome to AURELIA B2B Wholesale — ${application.companyName}`,
      heading: 'Your B2B Wholesale Account is Approved',
      subheading: 'Tiered wholesale pricing, MOQ bulk ordering, and studio supplies are now unlocked.',
      intro: `Congratulations! Your wholesale application for <strong>${escapeHtml(application.companyName)}</strong> has been verified and approved. You can now sign in to the B2B Wholesale Portal to view partner pricing and place studio orders.`,
      cta: { label: 'Access B2B Wholesale Portal', url: `${baseUrl}/b2b/login` },
    },
    REJECTED: {
      badge: 'Application Declined',
      tone: 'danger',
      subject: `Update on Your AURELIA B2B Application — ${application.companyName}`,
      heading: 'B2B Application Not Approved',
      subheading: 'We were unable to verify wholesale eligibility at this time.',
      intro: `Thank you for your interest in partnering with AURELIA. After reviewing the submission for <strong>${escapeHtml(application.companyName)}</strong>, our team could not approve the wholesale account at this time.`,
      cta: { label: 'Browse Retail Store', url: `${baseUrl}/catalog` },
    },
    SUSPENDED: {
      badge: 'Account Suspended',
      tone: 'danger',
      subject: `Important Notice: B2B Account Suspended — ${application.companyName}`,
      heading: 'B2B Wholesale Access Suspended',
      subheading: 'Your wholesale ordering privileges have been temporarily paused.',
      intro: `Please note that B2B wholesale access for <strong>${escapeHtml(application.companyName)}</strong> has been suspended. Please review the administrator notes below for details.`,
      cta: { label: 'View Account Details', url: `${baseUrl}/b2b/pending` },
    },
  };

  const cfg = statusConfig[status] || {
    badge: status,
    tone: 'info',
    subject: `B2B Application Update (${status}) — ${application.companyName}`,
    heading: `B2B Application Status: ${status}`,
    subheading: 'There is an update regarding your wholesale partnership application.',
    intro: `Your B2B application for <strong>${escapeHtml(application.companyName)}</strong> has been updated to <strong>${escapeHtml(status)}</strong>.`,
    cta: { label: 'Visit B2B Portal', url: `${baseUrl}/b2b/login` },
  };

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(user.name)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      ${cfg.intro}
    </p>
    ${renderKeyValueCard('Application Decision', [
      { label: 'Company / Studio', value: application.companyName, bold: true },
      { label: 'Application Status', value: status, bold: true },
      { label: 'Reviewed At', value: formatDateTime(application.reviewedAt) },
      { label: 'Administrator Notes', value: application.adminNotes || 'No additional remarks provided.' },
    ])}
  `;

  return {
    subject: cfg.subject,
    html: renderEmailLayout({
      category: 'B2B WHOLESALE PORTAL',
      badge: cfg.badge,
      badgeTone: cfg.tone,
      heading: cfg.heading,
      subheading: cfg.subheading,
      bodyHtml,
      cta: cfg.cta,
      footerNote: 'If you have questions about your wholesale status, reply to this email to reach our B2B desk.',
    }),
    text: `Hi ${user.name}, your B2B application for ${application.companyName} is now ${status}. ${application.adminNotes ? `Notes: ${application.adminNotes}` : ''}`,
  };
};

/* ============================================================================
 * 2. ORDER & PAYMENT EMAILS (CUSTOMER)
 * ========================================================================== */

export const buildOrderConfirmationEmail = ({ order }) => {
  const baseUrl = getFrontendUrl();
  const customerName = order.user?.name || parseAddress(order.shippingAddressJson).fullName || 'Valued Customer';
  const isB2B = order.platform === 'B2B';
  const subject = `Order Confirmed #${order.orderNumber} — AURELIA`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Thank you for your ${isB2B ? 'wholesale' : ''} order with <strong>AURELIA</strong>. Your payment has been verified and our fulfillment specialists are preparing your sterile-sealed order.
    </p>
    ${renderKeyValueCard('Order & Payment Summary', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Platform', value: isB2B ? 'B2B Wholesale Portal' : 'Retail Store' },
      { label: 'Payment Status', value: order.paymentStatus || 'Paid', bold: true },
      { label: 'Order Status', value: order.orderStatus || 'Confirmed' },
      { label: 'Order Date', value: formatDateTime(order.createdAt) },
    ])}
    ${renderItemsTable(order.items)}
    ${renderOrderTotals(order)}
    ${renderAddressBlock(order.shippingAddressJson)}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: isB2B ? 'B2B ORDER RECEIPT' : 'ORDER CONFIRMATION',
      badge: 'Payment Verified & Confirmed',
      badgeTone: 'success',
      heading: `Order #${order.orderNumber} Confirmed`,
      subheading: 'Your pieces are being inspected, sealed, and prepared for dispatch.',
      bodyHtml,
      showPolicyNotice: true,
      policyVersion: order.policyVersion || '1.0',
      policyAcceptedAt: order.policyAcceptedAt || order.createdAt,
      cta: { label: 'Track Order & Download Invoice', url: `${baseUrl}/account` },
      footerNote: 'You can download your official GST Tax Invoice PDF anytime from your My Account page.',
    }),
    text: `Thank you for your order #${order.orderNumber}! Total Paid: ${formatCurrency(order.totalAmount)}. Strict No Return & No Refund Policy v${order.policyVersion || '1.0'} accepted.`,
  };
};

export const buildPaymentFailedEmail = ({ order }) => {
  const baseUrl = getFrontendUrl();
  const customerName = order.user?.name || parseAddress(order.shippingAddressJson).fullName || 'Valued Customer';
  const subject = `Payment Verification Failed for Order #${order.orderNumber}`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      We could not verify the payment for order <strong>#${escapeHtml(order.orderNumber)}</strong>. No fulfillment has started yet. If any amount was debited, your bank normally reverses it within 5–7 business days.
    </p>
    ${renderKeyValueCard('Order Details', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Amount', value: formatCurrency(order.totalAmount), bold: true },
      { label: 'Payment Status', value: 'Failed' },
      { label: 'Date', value: formatDateTime(new Date()) },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'PAYMENT ALERT',
      badge: 'Payment Failed',
      badgeTone: 'danger',
      heading: 'Payment Could Not Be Verified',
      subheading: 'Please review your order status or place a new checkout attempt.',
      bodyHtml,
      cta: { label: 'View My Orders', url: `${baseUrl}/account` },
      footerNote: 'Need assistance? Reply to this email with your order number.',
    }),
    text: `Payment verification failed for order #${order.orderNumber} (${formatCurrency(order.totalAmount)}). Please check your account at ${baseUrl}/account.`,
  };
};

export const buildOrderStatusUpdatedEmail = ({ order }) => {
  const baseUrl = getFrontendUrl();
  const customerName = order.user?.name || parseAddress(order.shippingAddressJson).fullName || 'Valued Customer';
  const status = order.orderStatus || 'Updated';
  const shippingStatus = order.shippingStatus || 'Not Shipped';

  let badgeTone = 'gold';
  if (['Delivered'].includes(status) || ['Delivered'].includes(shippingStatus)) badgeTone = 'success';
  else if (['Cancelled'].includes(status)) badgeTone = 'danger';
  else if (['Shipped', 'In Transit', 'Out for Delivery'].includes(status) || ['Shipped', 'In Transit', 'Out for Delivery'].includes(shippingStatus)) badgeTone = 'info';

  const subject = `Order #${order.orderNumber} Update: ${status}${order.trackingNumber ? ` (Tracking: ${order.trackingNumber})` : ''}`;

  const trackingBanner = order.trackingNumber
    ? `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#111111;border:1px solid #C9A96E;border-radius:8px;margin:18px 0;">
        <tr>
          <td style="padding:16px 20px;text-align:center;">
            <div style="font-size:10px;letter-spacing:1.6px;text-transform:uppercase;color:#C9A96E;margin-bottom:4px;">Shipment Tracking Number</div>
            <div style="font-size:18px;font-weight:700;letter-spacing:1.5px;color:#FFFFFF;font-family:monospace;">${escapeHtml(order.trackingNumber)}</div>
          </td>
        </tr>
      </table>`
    : '';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      There is a new fulfillment update on your AURELIA order <strong>#${escapeHtml(order.orderNumber)}</strong>.
    </p>
    ${trackingBanner}
    ${renderKeyValueCard('Live Fulfillment Status', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Order Status', value: status, bold: true },
      { label: 'Shipping Status', value: shippingStatus, bold: true },
      { label: 'Tracking Number', value: order.trackingNumber || 'Will be assigned upon dispatch' },
      { label: 'Order Total', value: formatCurrency(order.totalAmount) },
    ])}
    ${renderItemsTable(order.items)}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'SHIPPING & FULFILLMENT',
      badge: `Status: ${status}`,
      badgeTone,
      heading: `Order #${order.orderNumber} — ${status}`,
      subheading: `Shipping stage: ${shippingStatus}`,
      bodyHtml,
      cta: { label: 'View Order & Tracking', url: `${baseUrl}/account` },
      footerNote: 'Reminder: Inspect your sealed package upon delivery and report transit damage with photos within 48 hours.',
    }),
    text: `Order #${order.orderNumber} updated. Order Status: ${status}, Shipping Status: ${shippingStatus}${order.trackingNumber ? `, Tracking: ${order.trackingNumber}` : ''}.`,
  };
};

export const buildOrderCancelledEmail = ({ order, cancelledByAdmin = false }) => {
  const baseUrl = getFrontendUrl();
  const customerName = order.user?.name || parseAddress(order.shippingAddressJson).fullName || 'Valued Customer';
  const subject = `Order #${order.orderNumber} Cancelled — AURELIA`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Your order <strong>#${escapeHtml(order.orderNumber)}</strong> has been <strong>cancelled</strong> ${cancelledByAdmin ? 'by an AURELIA administrator' : 'as requested'} prior to shipment.
    </p>
    ${renderKeyValueCard('Cancellation Summary', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Order Status', value: 'Cancelled', bold: true },
      { label: 'Payment Status', value: order.paymentStatus || 'Pending' },
      { label: 'Order Amount', value: formatCurrency(order.totalAmount) },
      { label: 'Cancelled On', value: formatDateTime(new Date()) },
    ])}
    ${renderItemsTable(order.items)}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ORDER CANCELLATION',
      badge: 'Order Cancelled',
      badgeTone: 'danger',
      heading: `Order #${order.orderNumber} Cancelled`,
      subheading: 'If a payment was already captured, our finance team will process any eligible reversal per policy.',
      bodyHtml,
      cta: { label: 'Return to Store', url: `${baseUrl}/catalog` },
      footerNote: 'For payment reversal queries on pre-shipment cancellations, please contact our support team.',
    }),
    text: `Order #${order.orderNumber} (${formatCurrency(order.totalAmount)}) has been cancelled.`,
  };
};

/* ============================================================================
 * 3. EXCEPTIONAL SUPPORT REQUEST EMAILS (CUSTOMER)
 * ========================================================================== */

export const buildSupportRequestCreatedEmail = ({ request, order, user }) => {
  const baseUrl = getFrontendUrl();
  const subject = `Support Case Opened for Order #${order.orderNumber} — AURELIA`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(user.name)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      We have received your exceptional-case support request regarding order <strong>#${escapeHtml(order.orderNumber)}</strong>. Our Quality &amp; Compliance team will inspect your submitted reason and photographic evidence shortly.
    </p>
    ${renderKeyValueCard('Support Ticket Details', [
      { label: 'Ticket ID', value: request.id.slice(0, 8).toUpperCase(), bold: true },
      { label: 'Order Number', value: `#${order.orderNumber}` },
      { label: 'Issue Type', value: request.requestType },
      { label: 'Reason', value: request.reason },
      { label: 'Current Status', value: request.status || 'Submitted', bold: true },
    ])}
    <div style="background:#FAF8F5;border-left:3px solid #C9A96E;padding:12px 16px;border-radius:4px;margin:16px 0;">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#8C6218;margin-bottom:4px;">Your Statement</div>
      <div style="font-size:13px;color:#333333;line-height:1.5;">${escapeHtml(request.description)}</div>
    </div>
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'EXCEPTIONAL SUPPORT DESK',
      badge: 'Case Submitted',
      badgeTone: 'warning',
      heading: 'Support Request Received',
      subheading: 'Our specialists review exceptional defect and transit-damage claims within 24–48 hours.',
      bodyHtml,
      cta: { label: 'View Case Status', url: `${baseUrl}/account` },
      footerNote: 'Please keep all original sterile packaging intact until your case review is completed.',
    }),
    text: `Your support request for Order #${order.orderNumber} (${request.requestType}) has been submitted and is under review.`,
  };
};

export const buildSupportRequestUpdatedEmail = ({ request, order, user }) => {
  const baseUrl = getFrontendUrl();
  const status = request.status || 'Updated';
  const lower = status.toLowerCase();

  let badgeTone = 'info';
  if (lower.includes('approved') || lower.includes('resolved')) badgeTone = 'success';
  else if (lower.includes('rejected')) badgeTone = 'danger';
  else if (lower.includes('review') || lower.includes('info')) badgeTone = 'warning';

  const subject = `Support Update for Order #${order.orderNumber}: ${status}`;

  const rows = [
    { label: 'Ticket ID', value: request.id.slice(0, 8).toUpperCase(), bold: true },
    { label: 'Order Number', value: `#${order.orderNumber}` },
    { label: 'Updated Status', value: status, bold: true },
  ];
  if (request.approvedRemedy) rows.push({ label: 'Approved Remedy', value: request.approvedRemedy, bold: true });
  if (request.refundAmount) rows.push({ label: 'Approved Refund Amount', value: formatCurrency(request.refundAmount), bold: true });
  if (request.storeCreditAmount) rows.push({ label: 'Approved Store Credit', value: formatCurrency(request.storeCreditAmount), bold: true });
  rows.push({ label: 'Reviewed At', value: formatDateTime(request.reviewedAt) });

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Dear <strong>${escapeHtml(user.name)}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Our review team has updated your exceptional support request for order <strong>#${escapeHtml(order.orderNumber)}</strong>.
    </p>
    ${renderKeyValueCard('Resolution Summary', rows)}
    ${
      request.adminNotes
        ? `<div style="background:#FAF8F5;border-left:3px solid #C9A96E;padding:12px 16px;border-radius:4px;margin:16px 0;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#8C6218;margin-bottom:4px;">Reviewer Notes</div>
            <div style="font-size:13px;color:#333333;line-height:1.5;">${escapeHtml(request.adminNotes)}</div>
          </div>`
        : ''
    }
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'EXCEPTIONAL SUPPORT DESK',
      badge: status,
      badgeTone,
      heading: `Support Case ${status}`,
      subheading: `Order #${order.orderNumber} — ${request.requestType}`,
      bodyHtml,
      cta: { label: 'Open Support History', url: `${baseUrl}/account` },
      footerNote: 'All exceptional resolutions are logged against your order audit record.',
    }),
    text: `Support request for Order #${order.orderNumber} updated to: ${status}. ${request.approvedRemedy ? `Remedy: ${request.approvedRemedy}.` : ''} ${request.adminNotes ? `Notes: ${request.adminNotes}` : ''}`,
  };
};

/* ============================================================================
 * 4. ADMIN OPERATIONAL ALERT EMAILS
 * ========================================================================== */

export const buildAdminNewOrderEmail = ({ order, customerEmail }) => {
  const baseUrl = getFrontendUrl();
  const addr = parseAddress(order.shippingAddressJson);
  const customerName = order.user?.name || addr.fullName || 'Customer';
  const subject = `[Admin Alert] New ${order.platform} Order #${order.orderNumber} (${formatCurrency(order.totalAmount)})`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      A new paid order has been confirmed on the <strong>${escapeHtml(order.platform)}</strong> platform and is ready for fulfillment processing.
    </p>
    ${renderKeyValueCard('Order Overview', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Platform', value: order.platform, bold: true },
      { label: 'Customer', value: `${customerName} (${customerEmail || 'N/A'})` },
      { label: 'Company (if B2B)', value: order.user?.companyName || '' },
      { label: 'Destination', value: [addr.city, addr.state].filter(Boolean).join(', ') || 'India' },
      { label: 'Total Paid', value: formatCurrency(order.totalAmount), bold: true },
    ])}
    ${renderItemsTable(order.items)}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ADMIN OPERATIONS ALERT',
      badge: `New ${order.platform} Order`,
      badgeTone: 'gold',
      heading: `New Order #${order.orderNumber}`,
      subheading: `Payment captured — ${formatCurrency(order.totalAmount)}`,
      bodyHtml,
      cta: { label: 'Open Admin Dashboard', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Store Operations notification.',
    }),
    text: `New ${order.platform} Order #${order.orderNumber} from ${customerName} (${customerEmail}). Total: ${formatCurrency(order.totalAmount)}.`,
  };
};

export const buildAdminNewB2BApplicationEmail = ({ user, application }) => {
  const baseUrl = getFrontendUrl();
  const subject = `[Admin Alert] New B2B Wholesale Application: ${application.companyName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      A new business has registered for <strong>B2B Wholesale Portal</strong> access and is awaiting verification.
    </p>
    ${renderKeyValueCard('Applicant Credentials', [
      { label: 'Company / Studio', value: application.companyName, bold: true },
      { label: 'Contact Person', value: user.name },
      { label: 'Email', value: user.email },
      { label: 'Phone', value: user.phone || 'Not provided' },
      { label: 'Business Type', value: application.businessType },
      { label: 'GST Number', value: application.gstNumber || 'Not provided' },
      { label: 'Expected Volume', value: application.expectedVolume || 'Not specified' },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ADMIN B2B REVIEW',
      badge: 'Action Required',
      badgeTone: 'warning',
      heading: 'New B2B Wholesale Application',
      subheading: `${application.companyName} is waiting for approval.`,
      bodyHtml,
      cta: { label: 'Review B2B Applications', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Admin notification.',
    }),
    text: `New B2B application from ${application.companyName} (${user.name}, ${user.email}). Review in Admin Dashboard.`,
  };
};

export const buildAdminNewSupportRequestEmail = ({ request, order, user }) => {
  const baseUrl = getFrontendUrl();
  const subject = `[Admin Alert] New Support Case (${request.requestType}) — Order #${order.orderNumber}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      A customer has submitted an exceptional-case support request requiring administrator review.
    </p>
    ${renderKeyValueCard('Support Case Summary', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Customer', value: `${user.name} (${user.email})` },
      { label: 'Request Type', value: request.requestType, bold: true },
      { label: 'Reason', value: request.reason },
      { label: 'Order Total', value: formatCurrency(order.totalAmount) },
    ])}
    <div style="background:#FAF8F5;border-left:3px solid #991B1B;padding:12px 16px;border-radius:4px;margin:16px 0;">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#991B1B;margin-bottom:4px;">Customer Description</div>
      <div style="font-size:13px;color:#333333;line-height:1.5;">${escapeHtml(request.description)}</div>
    </div>
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ADMIN SUPPORT ALERT',
      badge: 'Review Needed',
      badgeTone: 'danger',
      heading: `Exceptional Support Request — #${order.orderNumber}`,
      subheading: `${request.requestType}: ${request.reason}`,
      bodyHtml,
      cta: { label: 'Review Support Case', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Admin notification.',
    }),
    text: `New support request (${request.requestType}) for Order #${order.orderNumber} by ${user.name} (${user.email}).`,
  };
};

export const buildAdminOrderCancelledEmail = ({ order, customerEmail, cancelledBy }) => {
  const baseUrl = getFrontendUrl();
  const subject = `[Admin Alert] Order #${order.orderNumber} Cancelled`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      Order <strong>#${escapeHtml(order.orderNumber)}</strong> has been cancelled.
    </p>
    ${renderKeyValueCard('Cancellation Audit', [
      { label: 'Order Number', value: `#${order.orderNumber}`, bold: true },
      { label: 'Customer Email', value: customerEmail || 'N/A' },
      { label: 'Order Total', value: formatCurrency(order.totalAmount), bold: true },
      { label: 'Payment Status', value: order.paymentStatus },
      { label: 'Cancelled By', value: cancelledBy || 'Customer' },
      { label: 'Timestamp', value: formatDateTime(new Date()) },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'ADMIN ORDER ALERT',
      badge: 'Cancelled',
      badgeTone: 'danger',
      heading: `Order #${order.orderNumber} Cancelled`,
      subheading: 'Please verify payment refund status if payment was already captured.',
      bodyHtml,
      cta: { label: 'View Order in Admin', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Admin notification.',
    }),
    text: `Order #${order.orderNumber} (${formatCurrency(order.totalAmount)}) was cancelled by ${cancelledBy || 'Customer'}.`,
  };
};

export const buildAdminLowStockEmail = ({ product, previousStock }) => {
  const baseUrl = getFrontendUrl();
  const subject = `[Inventory Alert] Low Stock: ${product.name} (${product.stock} left)`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      A catalog item has dropped to or below the low-stock threshold (10 units) and may need restocking.
    </p>
    ${renderKeyValueCard('Inventory Details', [
      { label: 'Product Name', value: product.name, bold: true },
      { label: 'SKU', value: product.sku },
      { label: 'Previous Stock', value: `${previousStock} units` },
      { label: 'Current Stock', value: `${product.stock} units`, bold: true },
      { label: 'Visibility', value: product.visibility },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'INVENTORY ALERT',
      badge: 'Low Stock Warning',
      badgeTone: 'warning',
      heading: `Low Stock: ${product.name}`,
      subheading: `Only ${product.stock} unit(s) remaining in inventory.`,
      bodyHtml,
      cta: { label: 'Manage Catalog Inventory', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Inventory monitor.',
    }),
    text: `Low stock alert: ${product.name} (SKU: ${product.sku}) now has ${product.stock} units left.`,
  };
};

export const buildAdminSystemRestoreEmail = ({ filename, restoredBy }) => {
  const baseUrl = getFrontendUrl();
  const subject = `[Security Alert] Database Restored from ${filename}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.65;color:#2E2A26;">
      A full database restoration was executed on the AURELIA platform. If you did not authorize this action, inspect system logs immediately.
    </p>
    ${renderKeyValueCard('Restoration Audit', [
      { label: 'Backup Snapshot', value: filename, bold: true },
      { label: 'Executed By', value: restoredBy || 'Super Admin', bold: true },
      { label: 'Restored At', value: formatDateTime(new Date()) },
    ])}
  `;

  return {
    subject,
    html: renderEmailLayout({
      category: 'SYSTEM SECURITY AUDIT',
      badge: 'Database Restored',
      badgeTone: 'danger',
      heading: 'Database Snapshot Restored',
      subheading: 'Critical administrative operation completed.',
      bodyHtml,
      cta: { label: 'Open Admin Backups', url: `${baseUrl}/admin` },
      footerNote: 'Automated AURELIA Security & Backup Audit.',
    }),
    text: `Database restored from backup "${filename}" by ${restoredBy || 'Super Admin'} at ${formatDateTime(new Date())}.`,
  };
};
