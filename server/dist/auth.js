"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt = __importStar(require("bcryptjs"));
const jwt = __importStar(require("jsonwebtoken"));
const dotenv = __importStar(require("dotenv"));
dotenv.config();
// Ensure JWT secret is set
const JWT_SECRET = process.env.JWT_SECRET || 'blood_frontier_super_secret_dev_key_' + Math.random().toString(36).substring(2, 9);
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
exports.authService = {
    // Password hashing utilities
    async hashPassword(password) {
        const salt = await bcrypt.genSalt(10);
        return bcrypt.hash(password, salt);
    },
    async comparePassword(password, hash) {
        return bcrypt.compare(password, hash);
    },
    // JWT Token utilities
    generateToken(userId, email) {
        return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '7d' });
    },
    verifyToken(token) {
        try {
            return jwt.verify(token, JWT_SECRET);
        }
        catch (err) {
            return null;
        }
    },
    // Authoritative Google ID Token Verification
    async verifyGoogleToken(idToken) {
        try {
            // Query Google Auth tokeninfo endpoint
            const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
            if (!response.ok) {
                throw new Error('Google token validation failed');
            }
            const payload = (await response.json());
            // Verify audience match (if Client ID is set)
            if (GOOGLE_CLIENT_ID && payload.aud !== GOOGLE_CLIENT_ID) {
                console.warn('Google client ID mismatch audience check');
                return null;
            }
            return {
                email: payload.email,
                name: payload.name || payload.email.split('@')[0]
            };
        }
        catch (err) {
            console.error('Google token verification failed:', err);
            return null;
        }
    }
};
exports.default = exports.authService;
