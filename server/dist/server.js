"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = require("http");
const ws_1 = require("ws");
const db_1 = require("./db");
const auth_1 = require("./auth");
const game_1 = require("./game");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Initialize global game room session
const activeGame = new game_1.GameSession('red-valley-arena');
activeGame.start(); // Start matchmaking countdown and bot routines
// Broadcast bot gunshots to all clients (bullets "coming towards you"!)
activeGame.onBotShootCallback = (botId, weapon, origin, dir, hit, targetId) => {
    broadcast({
        event: 'shot_fired',
        payload: {
            attackerId: botId,
            weapon,
            origin,
            dir
        }
    });
    if (hit) {
        const victim = activeGame.players.get(targetId);
        broadcast({
            event: 'hit_confirmed',
            payload: {
                attackerId: botId,
                victimId: targetId,
                damage: weapon === 'shotgun' ? 30 : 45,
                headshot: false,
                victimName: victim?.username || 'Unknown',
                victimHealth: victim?.health || 0
            }
        });
    }
};
// Send ammo collected notification to specific player
activeGame.onAmmoCollectedCallback = (playerId) => {
    let foundClient = null;
    for (const client of connectedClients.values()) {
        if (client.playerId === playerId) {
            foundClient = client;
            break;
        }
    }
    if (foundClient && foundClient.ws.readyState === ws_1.WebSocket.OPEN) {
        foundClient.ws.send(JSON.stringify({
            event: 'ammo_collected',
            payload: {}
        }));
    }
};
// ---------------- REST ENDPOINTS ----------------
// 1. Password Signup
app.post('/api/auth/register', async (req, res) => {
    const { email, username, password } = req.body;
    if (!email || !username || !password) {
        return res.status(400).json({ status: 'error', message: 'Missing fields' });
    }
    try {
        const existing = await db_1.db.getUserByEmail(email);
        if (existing) {
            return res.status(400).json({ status: 'error', message: 'Telegraph Email already registered' });
        }
        const passwordHash = await auth_1.authService.hashPassword(password);
        const user = await db_1.db.createUser(email, username, passwordHash);
        const token = auth_1.authService.generateToken(user.id, user.email);
        res.status(201).json({ status: 'success', token, user });
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// 2. Password Signin
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ status: 'error', message: 'Missing fields' });
    }
    try {
        const user = await db_1.db.getUserByEmail(email);
        if (!user) {
            return res.status(400).json({ status: 'error', message: 'Invalid credentials' });
        }
        // Verify Password hash matches
        const match = await auth_1.authService.comparePassword(password, user.passwordHash);
        if (!match) {
            return res.status(400).json({ status: 'error', message: 'Invalid credentials' });
        }
        const token = auth_1.authService.generateToken(user.id, user.email);
        res.json({
            status: 'success',
            token,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                level: user.level,
                silver: user.silver,
                reputation: user.reputation,
                kills: user.kills,
                deaths: user.deaths,
                wins: user.wins
            }
        });
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// 3. Real Google OAuth tokeninfo validation endpoint
app.post('/api/auth/google', async (req, res) => {
    const { credential } = req.body;
    if (!credential) {
        return res.status(400).json({ status: 'error', message: 'Missing Google credential token' });
    }
    try {
        const googleUser = await auth_1.authService.verifyGoogleToken(credential);
        if (!googleUser) {
            return res.status(401).json({ status: 'error', message: 'Invalid Google authentication token' });
        }
        let user = await db_1.db.getUserByEmail(googleUser.email);
        if (!user) {
            // Auto-register new Google user securely
            const username = googleUser.name + '_' + Math.random().toString(36).substring(2, 6);
            const randomPassword = Math.random().toString(36).substring(2, 12);
            const passwordHash = await auth_1.authService.hashPassword(randomPassword);
            user = await db_1.db.createUser(googleUser.email, username, passwordHash);
        }
        const token = auth_1.authService.generateToken(user.id, user.email);
        res.json({
            status: 'success',
            token,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                level: user.level,
                silver: user.silver,
                reputation: user.reputation,
                kills: user.kills,
                deaths: user.deaths,
                wins: user.wins
            }
        });
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// Authentication verification middleware
const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ status: 'error', message: 'No authorization header provided' });
    }
    const token = authHeader.split(' ')[1];
    const payload = auth_1.authService.verifyToken(token);
    if (!payload) {
        return res.status(401).json({ status: 'error', message: 'Invalid or expired token session' });
    }
    req.user = payload;
    next();
};
// Profile Lookup (Protected)
app.get('/api/profile/:email', requireAuth, async (req, res) => {
    try {
        const user = await db_1.db.getUserByEmail(req.params.email);
        if (!user) {
            return res.status(404).json({ status: 'error', message: 'User not found' });
        }
        res.json(user);
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// Leaderboard lookup (Public)
app.get('/api/leaderboard', async (req, res) => {
    try {
        const records = await db_1.db.getLeaderboard();
        res.json(records);
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// ---------------- WEBSOCKETS ORCHESTRATION ----------------
const server = (0, http_1.createServer)(app);
const wss = new ws_1.WebSocketServer({ server });
const connectedClients = new Map(); // connection session ID -> metadata
wss.on('connection', (ws, req) => {
    // Parse JWT token from query parameters: ws://localhost:8080?token=<token>
    const urlObj = new URL(req.url || '', 'http://localhost');
    const token = urlObj.searchParams.get('token');
    if (!token) {
        console.log('Rejected WebSocket: Missing authentication token');
        ws.close(4001, 'Missing token');
        return;
    }
    const payload = auth_1.authService.verifyToken(token);
    if (!payload) {
        console.log('Rejected WebSocket: Invalid/expired token');
        ws.close(4001, 'Invalid token');
        return;
    }
    console.log(`Secure WebSocket connected: ${payload.email} (${payload.userId})`);
    const sessionId = 'session_' + Math.random().toString(36).substring(2, 9);
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            const { event, payload } = data;
            switch (event) {
                case 'join': {
                    const { id, username } = payload;
                    // Set player metadata
                    connectedClients.set(sessionId, { ws, playerId: id, username });
                    // Spawn player in active session at the village gate
                    activeGame.players.set(id, {
                        id,
                        username,
                        x: -55,
                        y: 0,
                        z: -25,
                        rx: 0,
                        ry: -Math.PI / 2,
                        health: 100,
                        score: 0,
                        silverCollected: 0,
                        kills: 0,
                        deaths: 0,
                        bounty: 0,
                        isSprinting: false,
                        isBot: false,
                        selectedWeapon: 'revolver',
                        lastShotTime: 0,
                        hasDiedThisTick: false,
                        immunityTimer: 5.0
                    });
                    // Confirm join back to player
                    ws.send(JSON.stringify({
                        event: 'joined',
                        payload: { roomId: activeGame.roomId, selfId: id }
                    }));
                    break;
                }
                case 'move': {
                    const clientMeta = connectedClients.get(sessionId);
                    if (clientMeta) {
                        activeGame.handlePlayerMove(clientMeta.playerId, payload);
                    }
                    break;
                }
                case 'shoot': {
                    const clientMeta = connectedClients.get(sessionId);
                    if (clientMeta) {
                        const hitResult = activeGame.handlePlayerShoot(clientMeta.playerId, payload);
                        // Broadcast gun shot visual
                        broadcast({
                            event: 'shot_fired',
                            payload: {
                                attackerId: clientMeta.playerId,
                                weapon: payload.weapon,
                                origin: payload.origin,
                                dir: payload.dir
                            }
                        });
                        if (hitResult) {
                            // Target is hit, broadcast confirmation
                            const victim = activeGame.players.get(hitResult.targetId);
                            broadcast({
                                event: 'hit_confirmed',
                                payload: {
                                    attackerId: clientMeta.playerId,
                                    victimId: hitResult.targetId,
                                    damage: hitResult.damage,
                                    headshot: hitResult.headshot,
                                    victimName: victim?.username || 'Unknown',
                                    victimHealth: victim?.health || 0
                                }
                            });
                        }
                    }
                    break;
                }
                case 'weapon_select': {
                    const clientMeta = connectedClients.get(sessionId);
                    if (clientMeta) {
                        const player = activeGame.players.get(clientMeta.playerId);
                        if (player) {
                            player.selectedWeapon = payload.weapon;
                        }
                    }
                    break;
                }
            }
        }
        catch (e) {
            console.error('Failed to parse socket frame', e);
        }
    });
    ws.on('close', () => {
        const clientMeta = connectedClients.get(sessionId);
        if (clientMeta) {
            activeGame.players.delete(clientMeta.playerId);
            connectedClients.delete(sessionId);
            console.log(`Player disconnected: ${clientMeta.username}`);
        }
    });
});
// Broadcast helper
function broadcast(data) {
    const message = JSON.stringify(data);
    connectedClients.forEach(client => {
        if (client.ws.readyState === ws_1.WebSocket.OPEN) {
            client.ws.send(message);
        }
    });
}
// Tick Game Physics loop and broadcast state at 30Hz
const tickRateMs = 1000 / 30; // 33.3ms
let lastTime = Date.now();
setInterval(() => {
    const now = Date.now();
    const deltaTime = (now - lastTime) / 1000;
    lastTime = now;
    // Process physics step
    activeGame.update(deltaTime);
    // Send state update
    broadcast({
        event: 'state_update',
        payload: activeGame.getState()
    });
}, tickRateMs);
// Start listening
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
    console.log(`Blood Frontier MVP server listening on port ${PORT}`);
});
