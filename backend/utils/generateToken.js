const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for an authenticated user.
 */
const generateToken = (user, rememberMe = false) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }

  const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRE || '7d';

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn }
  );
};

module.exports = generateToken;
