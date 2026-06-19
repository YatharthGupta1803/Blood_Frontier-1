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
exports.db = void 0;
const pg_1 = require("pg");
// Load env variables
const dotenv = __importStar(require("dotenv"));
dotenv.config();
const isProduction = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL;
let pool = null;
const usePostgres = !!connectionString;
if (usePostgres) {
    console.log('Connecting to PostgreSQL database...');
    pool = new pg_1.Pool({
        connectionString,
        ssl: isProduction ? { rejectUnauthorized: false } : false
    });
}
else {
    console.log('No DATABASE_URL found. Running with local memory/file-based database.');
}
// In-memory data store for fallback
const memoryDb = new Map();
const memoryEmails = new Map(); // email -> userId
// Seed standard bots and some default test users in memory
const seedFallbackDb = () => {
    const testUsers = [
        { id: 'bot-sheriff', username: 'Sheriff_AI', email: 'bot1@frontier.com' },
        { id: 'bot-outlaw', username: 'Outlaw_AI', email: 'bot2@frontier.com' },
        { id: 'bot-bounty', username: 'BountyHunter_AI', email: 'bot3@frontier.com' },
        { id: 'test-player', username: 'Desperado_Pete', email: 'pete@frontier.com' }
    ];
    testUsers.forEach(u => {
        const user = {
            id: u.id,
            email: u.email,
            passwordHash: 'hashed_pw_placeholder',
            username: u.username,
            level: 1,
            experience: 100,
            silver: 1000,
            gold: 50,
            reputation: 500,
            kills: 0,
            deaths: 0,
            wins: 0
        };
        memoryDb.set(user.id, user);
        memoryEmails.set(user.email, user.id);
    });
};
seedFallbackDb();
exports.db = {
    async query(text, params) {
        if (pool) {
            return pool.query(text, params);
        }
        throw new Error('Postgres pool is not initialized');
    },
    async getUserByEmail(email) {
        if (usePostgres && pool) {
            const res = await pool.query('SELECT * FROM users u JOIN profiles p ON u.id = p.user_id WHERE u.email = $1', [email]);
            if (res.rows.length === 0)
                return null;
            const row = res.rows[0];
            return {
                id: row.user_id,
                email: row.email,
                passwordHash: row.password_hash,
                username: row.username,
                level: row.level,
                experience: row.experience,
                silver: row.silver,
                gold: row.gold,
                reputation: row.reputation,
                kills: row.kills,
                deaths: row.deaths,
                wins: row.wins
            };
        }
        else {
            const id = memoryEmails.get(email);
            if (!id)
                return null;
            return memoryDb.get(id) || null;
        }
    },
    async createUser(email, username, passwordHash) {
        const userId = 'usr_' + Math.random().toString(36).substring(2, 11);
        if (usePostgres && pool) {
            const client = await pool.connect();
            try {
                await client.query('BEGIN');
                const userRes = await client.query('INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3) RETURNING id', [userId, email, passwordHash]);
                const pid = userRes.rows[0].id;
                await client.query('INSERT INTO profiles (user_id, username, level, experience, silver, gold, reputation) VALUES ($1, $2, 1, 0, 1000, 0, 0)', [pid, username]);
                await client.query('COMMIT');
            }
            catch (err) {
                await client.query('ROLLBACK');
                throw err;
            }
            finally {
                client.release();
            }
        }
        // Always insert to fallback if running locally
        const newUser = {
            id: userId,
            email,
            passwordHash,
            username,
            level: 1,
            experience: 0,
            silver: 1000,
            gold: 0,
            reputation: 0,
            kills: 0,
            deaths: 0,
            wins: 0
        };
        memoryDb.set(userId, newUser);
        memoryEmails.set(email, userId);
        return newUser;
    },
    async updateStats(userId, kills, deaths, silverEarned, reputationEarned, won) {
        if (usePostgres && pool) {
            await pool.query(`UPDATE profiles SET 
          kills = kills + $2, 
          deaths = deaths + $3, 
          silver = silver + $4, 
          reputation = reputation + $5,
          wins = wins + $6,
          experience = experience + $7,
          level = LEAST(50, 1 + FLOOR(POWER((experience + $7) / 1000.0, 0.66)))
         WHERE user_id = $1`, [userId, kills, deaths, silverEarned, reputationEarned, won ? 1 : 0, silverEarned * 2]);
        }
        // Update local memory cache anyway
        const user = memoryDb.get(userId);
        if (user) {
            user.kills += kills;
            user.deaths += deaths;
            user.silver += silverEarned;
            user.reputation += reputationEarned;
            if (won)
                user.wins += 1;
            user.experience += silverEarned * 2;
            // Formula: XP = 1000 * L^1.5 => L = (XP / 1000)^(1/1.5) = (XP/1000)^(2/3)
            user.level = Math.min(50, Math.max(1, Math.floor(Math.pow(user.experience / 1000, 2 / 3))));
            memoryDb.set(userId, user);
        }
    },
    async getLeaderboard() {
        if (usePostgres && pool) {
            const res = await pool.query('SELECT username, reputation, level, kills FROM profiles ORDER BY reputation DESC LIMIT 10');
            return res.rows;
        }
        else {
            return Array.from(memoryDb.values())
                .map(u => ({ username: u.username, reputation: u.reputation, level: u.level, kills: u.kills }))
                .sort((a, b) => b.reputation - a.reputation)
                .slice(0, 10);
        }
    }
};
