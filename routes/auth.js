const express = require('express');
const { randomBytes, scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const { sendOtp, verifyOtp, consumeSignupProof } = require('../functions/mailauth');
const {
  sendCodeLimiter,
  verifyCodeLimiter,
  signupLimiter,
} = require('../functions/limit');

const router = express.Router();
const scryptAsync = promisify(scrypt);
const users = new Map();

router.post('/send-code', sendCodeLimiter, async (req, res) => {
  try {
    await sendOtp(req.body.email);
    return res.status(200).json({ message: 'Verification code sent successfully.' });
  } catch (error) {
    if (error.appCode === 'OTP_REQUEST_COOLDOWN') {
      return res.status(429).json({
        message: `Please wait ${error.retryAfterSeconds} seconds before requesting another code.`,
      });
    }
    if (error.appCode === 'INVALID_EMAIL') {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }

    console.error('Failed to send verification code:', error);
    return res.status(500).json({ message: 'Failed to send verification code.' });
  }
});

router.post('/verify-code', verifyCodeLimiter, (req, res) => {
  try {
    const signupProof = verifyOtp(req.body.email, req.body.otp);
    if (!signupProof) {
      return res.status(400).json({ message: 'Invalid or expired verification code.' });
    }

    return res.status(200).json({
      message: 'Verification code is valid.',
      signupProof,
    });
  } catch (error) {
    if (error.appCode === 'INVALID_EMAIL') {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }

    console.error('Failed to verify verification code:', error);
    return res.status(500).json({ message: 'Failed to verify verification code.' });
  }
});

router.post('/signup', signupLimiter, async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const username = body.username;
  const password = body.password;
  const signupProof = body.signupProof;

  if (typeof username !== 'string' || !username.trim() || username.trim().length > 40) {
    return res.status(400).json({ message: 'Enter a username of up to 40 characters.' });
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ message: 'Password must be between 8 and 128 characters.' });
  }

  const email = consumeSignupProof(signupProof);
  if (!email) {
    return res.status(403).json({ message: 'Invalid or expired signup proof.' });
  }
  if (users.has(email)) {
    return res.status(409).json({ message: 'An account already exists for this email.' });
  }

  try {
    const salt = randomBytes(16);
    const passwordHash = await scryptAsync(password, salt, 64);
    const user = {
      username: username.trim(),
      email,
      passwordHash: `${salt.toString('hex')}:${passwordHash.toString('hex')}`,
    };

    users.set(email, user);

    return res.status(201).json({
      message: 'Account created in temporary server memory; database storage is not connected yet.',
      user: { username: user.username, email: user.email },
    });
  } catch (error) {
    console.error('Failed to create signup account:', error);
    return res.status(500).json({ message: 'Failed to create account.' });
  }
});

module.exports = router;
