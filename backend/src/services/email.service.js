import nodemailer from 'nodemailer';
import prisma from '../config/prisma.js';
import {
  buildRegistrationOtpEmail,
  buildRetailWelcomeEmail,
  buildB2BApplicationReceivedEmail,
  buildB2BStatusUpdatedEmail,
  buildOrderConfirmationEmail,
  buildPaymentFailedEmail,
  buildOrderStatusUpdatedEmail,
  buildOrderCancelledEmail,
  buildSupportRequestCreatedEmail,
  buildSupportRequestUpdatedEmail,
  buildAdminNewOrderEmail,
  buildAdminNewB2BApplicationEmail,
  buildAdminNewSupportRequestEmail,
  buildAdminOrderCancelledEmail,
  buildAdminLowStockEmail,
  buildAdminSystemRestoreEmail,
} from './emailTemplates.js';

let cachedTransporter = null;
let cachedConfigKey = null;

const getTransporter = () => {
  const user = (process.env.SMTP_USER || '').trim();
  const rawPass = (process.env.SMTP_PASS || '').trim();
  const pass = rawPass.replace(/\s+/g, '');
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT) || 587;

  if (!user || !pass) {
    return null;
  }

  const configKey = `${host}:${port}:${user}:${pass.length}`;
  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    pool: true,
    maxConnections: 3,
    auth: {
      user,
      pass,
    },
  });
  cachedConfigKey = configKey;

  return cachedTransporter;
};

export const verifySmtpConnection = async () => {
  const transporter = getTransporter();
  if (!transporter) {
    return { configured: false, success: false, message: 'SMTP credentials not configured' };
  }
  try {
    await transporter.verify();
    return { configured: true, success: true, message: 'Gmail SMTP connection verified' };
  } catch (error) {
    return { configured: true, success: false, message: error.message };
  }
};

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to || (Array.isArray(to) && to.length === 0)) {
    return { success: false, skipped: true, reason: 'No recipient email provided' };
  }

  const recipients = Array.isArray(to) ? to.filter(Boolean).join(', ') : to;
  const transporter = getTransporter();

  if (!transporter) {
    console.log(`\n================= [EMAIL MOCK NOTIFICATION] =================`);
    console.log(`TO: ${recipients}`);
    console.log(`SUBJECT: ${subject}`);
    console.log(`BODY: ${text || 'HTML Content Sent'}`);
    console.log(`=============================================================\n`);
    return { mock: true, success: true };
  }

  const fromName = (process.env.SMTP_FROM_NAME || 'AURELIA Fine Piercing Jewelry').trim();
  const fromEmail = process.env.SMTP_USER.trim();

  try {
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: recipients,
      subject,
      text: text || 'Please open this email in an HTML-capable email client.',
      html,
    });
    console.log(`[Email Sent] "${subject}" -> ${recipients} (messageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[Email Error] Failed sending "${subject}" to ${recipients}:`, error.message);
    return { success: false, error: error.message };
  }
};

const getAdminRecipients = async () => {
  const recipients = new Set();

  const configuredAdmin = (process.env.ADMIN_NOTIFICATION_EMAIL || process.env.SMTP_USER || '').trim();
  if (configuredAdmin) {
    configuredAdmin
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean)
      .forEach((email) => recipients.add(email));
  }

  try {
    const admins = await prisma.user.findMany({
      where: { role: 'SUPER_ADMIN' },
      select: { email: true },
    });
    for (const admin of admins) {
      if (admin.email && !admin.email.endsWith('@brandname.com') && !admin.email.endsWith('@example.com')) {
        recipients.add(admin.email);
      }
    }
  } catch {
    // Fallback silently to configured admin email
  }

  return Array.from(recipients);
};

const safeDispatch = async (label, taskFn) => {
  try {
    return await taskFn();
  } catch (error) {
    console.error(`[Notification Error: ${label}]`, error.message);
    return { success: false, error: error.message };
  }
};

/* ============================================================================
 * PUBLIC NOTIFICATION METHODS FOR MAJOR APPLICATION ACTIONS
 * ========================================================================== */

export const sendRegistrationOtpEmail = async ({ name, email, otp, expiresInMinutes = 15, isResend = false }) => {
  if (!email || !otp) return { skipped: true };
  const template = buildRegistrationOtpEmail({ name, email, otp, expiresInMinutes, isResend });
  return sendEmail({ to: email, ...template });
};

export const notifyRetailWelcome = (user) =>
  safeDispatch('RetailWelcome', async () => {
    if (!user?.email) return { skipped: true };
    const template = buildRetailWelcomeEmail({ user });
    return sendEmail({ to: user.email, ...template });
  });

export const notifyB2BRegistered = (user, application) =>
  safeDispatch('B2BRegistered', async () => {
    const tasks = [];
    if (user?.email) {
      const applicantMail = buildB2BApplicationReceivedEmail({ user, application });
      tasks.push(sendEmail({ to: user.email, ...applicantMail }));
    }

    const adminEmails = await getAdminRecipients();
    if (adminEmails.length > 0) {
      const adminMail = buildAdminNewB2BApplicationEmail({ user, application });
      tasks.push(sendEmail({ to: adminEmails, ...adminMail }));
    }

    return Promise.all(tasks);
  });

export const notifyB2BStatusUpdated = (user, application) =>
  safeDispatch('B2BStatusUpdated', async () => {
    if (!user?.email) return { skipped: true };
    const template = buildB2BStatusUpdatedEmail({ user, application });
    return sendEmail({ to: user.email, ...template });
  });

export const sendOrderConfirmationEmail = (order, userEmail) =>
  safeDispatch('OrderConfirmation', async () => {
    const tasks = [];
    if (userEmail) {
      const customerMail = buildOrderConfirmationEmail({ order });
      tasks.push(sendEmail({ to: userEmail, ...customerMail }));
    }

    const adminEmails = await getAdminRecipients();
    if (adminEmails.length > 0) {
      const adminMail = buildAdminNewOrderEmail({ order, customerEmail: userEmail });
      tasks.push(sendEmail({ to: adminEmails, ...adminMail }));
    }

    return Promise.all(tasks);
  });

export const notifyPaymentFailed = (order, userEmail) =>
  safeDispatch('PaymentFailed', async () => {
    if (!userEmail) return { skipped: true };
    const template = buildPaymentFailedEmail({ order });
    return sendEmail({ to: userEmail, ...template });
  });

export const notifyOrderStatusUpdated = (order, userEmail) =>
  safeDispatch('OrderStatusUpdated', async () => {
    if (!userEmail) return { skipped: true };
    const template = buildOrderStatusUpdatedEmail({ order });
    return sendEmail({ to: userEmail, ...template });
  });

export const notifyOrderCancelled = (order, userEmail, { cancelledByAdmin = false, cancelledBy = 'Customer' } = {}) =>
  safeDispatch('OrderCancelled', async () => {
    const tasks = [];
    if (userEmail) {
      const customerMail = buildOrderCancelledEmail({ order, cancelledByAdmin });
      tasks.push(sendEmail({ to: userEmail, ...customerMail }));
    }

    const adminEmails = await getAdminRecipients();
    if (adminEmails.length > 0) {
      const adminMail = buildAdminOrderCancelledEmail({ order, customerEmail: userEmail, cancelledBy });
      tasks.push(sendEmail({ to: adminEmails, ...adminMail }));
    }

    return Promise.all(tasks);
  });

export const notifySupportRequestCreated = (request, order, user) =>
  safeDispatch('SupportRequestCreated', async () => {
    const tasks = [];
    if (user?.email) {
      const customerMail = buildSupportRequestCreatedEmail({ request, order, user });
      tasks.push(sendEmail({ to: user.email, ...customerMail }));
    }

    const adminEmails = await getAdminRecipients();
    if (adminEmails.length > 0) {
      const adminMail = buildAdminNewSupportRequestEmail({ request, order, user });
      tasks.push(sendEmail({ to: adminEmails, ...adminMail }));
    }

    return Promise.all(tasks);
  });

export const notifySupportRequestUpdated = (request, order, user) =>
  safeDispatch('SupportRequestUpdated', async () => {
    if (!user?.email) return { skipped: true };
    const template = buildSupportRequestUpdatedEmail({ request, order, user });
    return sendEmail({ to: user.email, ...template });
  });

export const notifyAdminLowStock = (product, previousStock) =>
  safeDispatch('AdminLowStock', async () => {
    const adminEmails = await getAdminRecipients();
    if (adminEmails.length === 0) return { skipped: true };
    const template = buildAdminLowStockEmail({ product, previousStock });
    return sendEmail({ to: adminEmails, ...template });
  });

export const notifyAdminSystemRestore = (filename, restoredBy) =>
  safeDispatch('AdminSystemRestore', async () => {
    const adminEmails = await getAdminRecipients();
    if (adminEmails.length === 0) return { skipped: true };
    const template = buildAdminSystemRestoreEmail({ filename, restoredBy });
    return sendEmail({ to: adminEmails, ...template });
  });
