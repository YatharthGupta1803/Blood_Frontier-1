import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import * as dotenv from 'dotenv';
dotenv.config();

// Ensure JWT secret is set
const JWT_SECRET = process.env.JWT_SECRET || 'blood_frontier_super_secret_dev_key_' + Math.random().toString(36).substring(2, 9);
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

export interface TokenPayload {
  userId: string;
  email: string;
}

export const authService = {
  // Password hashing utilities
  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  },

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  },

  // JWT Token utilities
  generateToken(userId: string, email: string): string {
    return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '7d' });
  },

  verifyToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET) as TokenPayload;
    } catch (err) {
      return null;
    }
  },

  // Authoritative Google ID Token Verification
  async verifyGoogleToken(idToken: string): Promise<{ email: string; name: string } | null> {
    try {
      // Query Google Auth tokeninfo endpoint
      const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      if (!response.ok) {
        throw new Error('Google token validation failed');
      }

      const payload = (await response.json()) as any;
      
      // Verify audience match (if Client ID is set)
      if (GOOGLE_CLIENT_ID && payload.aud !== GOOGLE_CLIENT_ID) {
        console.warn('Google client ID mismatch audience check');
        return null;
      }

      return {
        email: payload.email,
        name: payload.name || payload.email.split('@')[0]
      };
    } catch (err) {
      console.error('Google token verification failed:', err);
      return null;
    }
  }
};
export default authService;
