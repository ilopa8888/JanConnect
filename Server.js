process.loadEnvFile(); // Loads environment variables from .env file
const exrpess= require('express');
const { randomBytes, scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const {sendOtp, verifyOtp, consumeSignupProof} = require('./functions/mailAuth.JS');
const cors = require('cors');
const { createUser, getUserByEmail } = require('./db/userQueries');
const app= exrpess();
const scryptAsync = promisify(scrypt);
const users = new Map();
const blockedSignupIps = new Map();
const SIGNUP_IP_BLOCK_MS = process.env.SIGNUP_IP_BLOCK_MS ? Number(process.env.SIGNUP_IP_BLOCK_MS) : 15 * 60 * 1000; // Default to 15 minutes if not set

app.use(exrpess.json())
app.use(cors({ origin: 'http://localhost:5173' }))

app.post('/api/auth/send-code', async (req, res) => {
console.log('SEND OTP ROUTE REACHED');

    try{
      await sendOtp(req.body.email);
      res.status(200).json({message: 'Verification code sent successfully.'});
    } catch (error) {
     console.error('OTP email error:', error);
      if (error.appCode === 'OTP_REQUEST_COOLDOWN') {
        return res.status(429).json({
          message: `Please wait ${error.retryAfterSeconds} seconds before requesting another code.`,
        });
      }
      res.status(500).json({message: 'Failed to send verification code.', error: error.message});
    }
})
app.post('/api/auth/verify-code', (req, res) => {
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
    return res.status(500).json({
      message: 'Failed to verify verification code.',
      error: error.message,
    });
  }
})

app.post('/api/auth/signup', async (req, res) => {
  const ipAddress = req.ip;
  const blockedUntil = blockedSignupIps.get(ipAddress);
  if (blockedUntil && Date.now() < blockedUntil) {
    return res.status(429).json({ message: 'Signup is temporarily blocked from this IP.' });
  }
  if (blockedUntil) {
    blockedSignupIps.delete(ipAddress);
  }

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
    blockedSignupIps.set(ipAddress, Date.now() + SIGNUP_IP_BLOCK_MS);
    return res.status(403).json({ message: 'Invalid or expired signup proof. Signup from this IP is blocked for 15 minutes.' });
  }
const existingUser = await getUserByEmail(email);

if (existingUser) {
    return res.status(409).json({
        message: 'An account already exists for this email.'
    });
}
  try {
    const salt = randomBytes(16);
    const passwordHash = await scryptAsync(password, salt, 64);

const user = {
    username: username.trim(),
    email,
    passwordHash: `${salt.toString('hex')}:${passwordHash.toString('hex')}`,
};

const savedUser = await createUser(
    user.username,
    user.email,
    user.passwordHash
);

return res.status(201).json({
    message: 'Account created successfully.',
    user: {
        id: savedUser.id,
        username: savedUser.username,
        email: savedUser.email
    },
});

  } catch (error) {

    console.error('Failed to create signup account:', error);
    return res.status(500).json({ message: 'Failed to create account.' });
  }
})

app.listen(3000, () => {
  console.log('Server is running on port 3000');
});
