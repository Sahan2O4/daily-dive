// The only file that talks to Google. The browser gives us a login signed by Google; we check it before trusting it.
import { createRemoteJWKSet, jwtVerify, errors } from 'jose';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Google's public keys, downloaded when first needed and then remembered.
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'), { timeoutDuration: 6000 });

/** Returns Google's permanent id for the person. We do not read or keep their name or email. */
export async function verifyGoogleLogin(credential) {
  if (!config.googleClientId) throw new AppError(503, 'Google login is not set up on this server.');
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      algorithms: ['RS256'],
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: config.googleClientId,            // a login made for another website is refused
      requiredClaims: ['sub', 'exp']
    });
    return String(payload.sub);
  } catch (err) {
    if (err instanceof errors.JWTExpired) throw new AppError(401, 'That Google login has expired. Please press the Google button again.');
    // jose uses its own error types for a bad login; anything else means we could not reach Google
    if (err instanceof errors.JOSEError && !(err instanceof errors.JWKSTimeout) && err.code !== 'ERR_JOSE_GENERIC') throw new AppError(401, 'Google login failed. Please try again.');
    console.error('[google]', err.message);
    throw new AppError(502, 'Google did not respond. Please try again.');
  }
}
