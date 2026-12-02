import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { JWT_SECRET } from '../config/jwt.js';
import { handleServerError } from '../utils/errorHandler.js';
import { notifyRetailWelcome, notifyB2BRegistered, sendRegistrationOtpEmail } from '../services/email.service.js';

const OTP_PURPOSE_RETAIL_SIGNUP = 'RETAIL_SIGNUP';
const OTP_EXPIRY_MINUTES = 15;
const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
const OTP_RESEND_COOLDOWN_SECONDS = 30;
const OTP_MAX_ATTEMPTS = 5;

const generateSixDigitOtp = () => crypto.randomInt(100000, 1000000).toString();

export const requestRetailOtp = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const existingOtp = await prisma.emailOtp.findUnique({
      where: {
        email_purpose: {
          email: normalizedEmail,
          purpose: OTP_PURPOSE_RETAIL_SIGNUP,
        },
      },
    });

    if (existingOtp) {
      const elapsedSeconds = Math.floor((Date.now() - new Date(existingOtp.lastSentAt).getTime()) / 1000);
      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfterSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        return res.status(429).json({
          success: false,
          message: `Please wait ${retryAfterSeconds}s before requesting another verification OTP.`,
          retryAfterSeconds,
        });
      }
    }

    const otp = generateSixDigitOtp();
    const [otpHash, passwordHash] = await Promise.all([bcrypt.hash(otp, 10), bcrypt.hash(password, 10)]);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    const now = new Date();

    const payloadJson = JSON.stringify({
      name: name.trim(),
      phone: phone ? phone.trim() : null,
      passwordHash,
    });

    await prisma.emailOtp.upsert({
      where: {
        email_purpose: {
          email: normalizedEmail,
          purpose: OTP_PURPOSE_RETAIL_SIGNUP,
        },
      },
      update: {
        otpHash,
        payloadJson,
        attempts: 0,
        expiresAt,
        lastSentAt: now,
        resendCount: existingOtp ? existingOtp.resendCount + 1 : 0,
      },
      create: {
        email: normalizedEmail,
        purpose: OTP_PURPOSE_RETAIL_SIGNUP,
        otpHash,
        payloadJson,
        attempts: 0,
        resendCount: 0,
        expiresAt,
        lastSentAt: now,
      },
    });

    const mailResult = await sendRegistrationOtpEmail({
      name: name.trim(),
      email: normalizedEmail,
      otp,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      isResend: false,
    });

    if (!mailResult?.success && !mailResult?.mock) {
      return res.status(500).json({
        success: false,
        message: 'Could not send verification OTP email. Please check your email address and try again.',
      });
    }

    return res.json({
      success: true,
      message: `A 6-digit verification OTP has been sent to ${normalizedEmail}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
      email: normalizedEmail,
      expiresAt: expiresAt.toISOString(),
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    return handleServerError(res, error, 'Failed to send verification OTP');
  }
};

export const resendRetailOtp = async (req, res) => {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Account with this email already exists. Please sign in.' });
    }

    const record = await prisma.emailOtp.findUnique({
      where: {
        email_purpose: {
          email: normalizedEmail,
          purpose: OTP_PURPOSE_RETAIL_SIGNUP,
        },
      },
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'No pending account setup found for this email. Please submit your registration details again.',
      });
    }

    const elapsedSeconds = Math.floor((Date.now() - new Date(record.lastSentAt).getTime()) / 1000);
    if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
      const retryAfterSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryAfterSeconds}s before requesting a new OTP.`,
        retryAfterSeconds,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    const now = new Date();

    let parsedPayload = {};
    try {
      parsedPayload = JSON.parse(record.payloadJson || '{}');
    } catch {
      parsedPayload = {};
    }

    await prisma.emailOtp.update({
      where: { id: record.id },
      data: {
        otpHash,
        attempts: 0,
        expiresAt,
        lastSentAt: now,
        resendCount: record.resendCount + 1,
      },
    });

    const mailResult = await sendRegistrationOtpEmail({
      name: parsedPayload.name || 'Valued Guest',
      email: normalizedEmail,
      otp,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      isResend: true,
    });

    if (!mailResult?.success && !mailResult?.mock) {
      return res.status(500).json({
        success: false,
        message: 'Could not send new verification OTP email. Please try again.',
      });
    }

    return res.json({
      success: true,
      message: `A new 6-digit verification OTP has been sent to ${normalizedEmail}. Valid for ${OTP_EXPIRY_MINUTES} minutes.`,
      email: normalizedEmail,
      expiresAt: expiresAt.toISOString(),
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    return handleServerError(res, error, 'Failed to resend verification OTP');
  }
};

export const verifyRetailOtp = async (req, res) => {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const submittedOtp = req.body.otp.trim();

    const record = await prisma.emailOtp.findUnique({
      where: {
        email_purpose: {
          email: normalizedEmail,
          purpose: OTP_PURPOSE_RETAIL_SIGNUP,
        },
      },
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No pending OTP verification found. Please enter your details and request a new OTP.',
      });
    }

    if (new Date() > new Date(record.expiresAt)) {
      return res.status(400).json({
        success: false,
        expired: true,
        message: 'Your verification OTP has expired (15-minute validity). Please request a new OTP.',
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        locked: true,
        message: 'Maximum OTP verification attempts exceeded. Please request a new OTP.',
      });
    }

    const isOtpValid = await bcrypt.compare(submittedOtp, record.otpHash);
    if (!isOtpValid) {
      const updatedAttempts = record.attempts + 1;
      await prisma.emailOtp.update({
        where: { id: record.id },
        data: { attempts: updatedAttempts },
      });
      const remainingAttempts = Math.max(0, OTP_MAX_ATTEMPTS - updatedAttempts);
      return res.status(400).json({
        success: false,
        remainingAttempts,
        locked: remainingAttempts === 0,
        message:
          remainingAttempts > 0
            ? `Invalid OTP code. You have ${remainingAttempts} attempt(s) remaining.`
            : 'Invalid OTP code. Maximum attempts reached — please request a new OTP.',
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      await prisma.emailOtp.delete({ where: { id: record.id } });
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const payload = JSON.parse(record.payloadJson);

    const user = await prisma.user.create({
      data: {
        name: payload.name,
        email: normalizedEmail,
        passwordHash: payload.passwordHash,
        phone: payload.phone || null,
        role: 'RETAIL_CUSTOMER',
      },
    });

    await prisma.emailOtp.delete({ where: { id: record.id } });

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    notifyRetailWelcome(user);

    return res.status(201).json({
      success: true,
      message: 'Email verified and account created successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return handleServerError(res, error, 'OTP verification failed');
  }
};

export const registerRetail = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone,
        role: 'RETAIL_CUSTOMER',
      },
    });

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    notifyRetailWelcome(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return handleServerError(res, error, 'Registration failed');
  }
};

export const registerB2B = async (req, res) => {
  try {
    const { name, email, password, phone, companyName, gstNumber, businessType, expectedVolume, address } = req.body;

    if (!email || !password || !name || !companyName || !businessType) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, company name, and business type are required for wholesale registration',
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone,
        role: 'B2B_CUSTOMER',
        b2bApprovalStatus: 'PENDING',
        companyName,
        gstNumber,
        businessType,
        expectedVolume,
      },
    });

    // Record B2B application
    const application = await prisma.b2BApplication.create({
      data: {
        userId: user.id,
        companyName,
        gstNumber,
        businessType,
        expectedVolume,
        status: 'PENDING',
      },
    });

    if (address) {
      await prisma.address.create({
        data: {
          userId: user.id,
          addressType: 'Office',
          fullName: name,
          phone: phone || '',
          addressLine1: address.addressLine1 || '',
          addressLine2: address.addressLine2 || '',
          city: address.city || '',
          state: address.state || '',
          country: address.country || 'India',
          postalCode: address.postalCode || '',
          isDefault: true,
        },
      });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    notifyB2BRegistered(user, application);

    return res.status(201).json({
      success: true,
      message: 'B2B Wholesale registration submitted successfully. Account pending admin approval.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        b2bApprovalStatus: user.b2bApprovalStatus,
        companyName: user.companyName,
      },
    });
  } catch (error) {
    return handleServerError(res, error, 'B2B registration failed');
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        b2bApprovalStatus: user.b2bApprovalStatus,
        companyName: user.companyName,
      },
    });
  } catch (error) {
    return handleServerError(res, error, 'Login failed');
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        b2bApprovalStatus: true,
        companyName: true,
        gstNumber: true,
        businessType: true,
        expectedVolume: true,
        addresses: true,
        createdAt: true,
      },
    });

    return res.json({ success: true, user });
  } catch (error) {
    return handleServerError(res, error, 'Error fetching profile');
  }
};

export const getAddresses = async (req, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { isDefault: 'desc' },
    });

    return res.json({ success: true, addresses });
  } catch (error) {
    return handleServerError(res, error, 'Error fetching addresses');
  }
};

export const addAddress = async (req, res) => {
  try {
    const { addressType, fullName, phone, addressLine1, addressLine2, city, state, country, postalCode, isDefault } =
      req.body;

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        addressType: addressType || 'Home',
        fullName,
        phone,
        addressLine1,
        addressLine2,
        city,
        state,
        country: country || 'India',
        postalCode,
        isDefault: isDefault || false,
      },
    });

    return res.status(201).json({ success: true, message: 'Address saved successfully', address });
  } catch (error) {
    return handleServerError(res, error, 'Error saving address');
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    await prisma.address.deleteMany({
      where: { id: addressId, userId: req.user.id },
    });
    return res.json({ success: true, message: 'Address deleted' });
  } catch (error) {
    return handleServerError(res, error, 'Error deleting address');
  }
};
