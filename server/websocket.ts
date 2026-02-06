import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { log } from './index';

interface AuthenticatedWebSocket extends WebSocket {
    userId?: string;
    userRole?: 'user' | 'nurse' | 'admin';
    nurseId?: string;
}

let wss: WebSocketServer;
const clients = new Map<string, Set<AuthenticatedWebSocket>>();

export function setupWebSocket(httpServer: Server) {
    wss = new WebSocketServer({
        server: httpServer,
        path: '/ws'
    });

    wss.on('connection', (ws: AuthenticatedWebSocket, req) => {
        log('WebSocket client connected', 'websocket');

        ws.on('message', (message: string) => {
            try {
                const data = JSON.parse(message.toString());

                // Handle authentication
                if (data.type === 'auth') {
                    ws.userId = data.userId;
                    ws.userRole = data.userRole;
                    ws.nurseId = data.nurseId;

                    // Store connection by role
                    const roleKey = data.userRole === 'nurse' ? `nurse:${data.nurseId}` : `user:${data.userId}`;
                    if (!clients.has(roleKey)) {
                        clients.set(roleKey, new Set());
                    }
                    clients.get(roleKey)!.add(ws);

                    // Also store all nurses in a general 'nurses' group
                    if (data.userRole === 'nurse') {
                        if (!clients.has('nurses:all')) {
                            clients.set('nurses:all', new Set());
                        }
                        clients.get('nurses:all')!.add(ws);
                    }

                    log(`Client authenticated: ${roleKey}`, 'websocket');

                    ws.send(JSON.stringify({
                        type: 'auth_success',
                        message: 'WebSocket authenticated'
                    }));
                }

                // Handle ping/pong for keep-alive
                if (data.type === 'ping') {
                    ws.send(JSON.stringify({ type: 'pong' }));
                }
            } catch (error) {
                log(`WebSocket message error: ${error}`, 'websocket');
            }
        });

        ws.on('close', () => {
            // Remove from all client groups
            for (const [key, clientSet] of clients.entries()) {
                clientSet.delete(ws);
                if (clientSet.size === 0) {
                    clients.delete(key);
                }
            }
            log('WebSocket client disconnected', 'websocket');
        });

        ws.on('error', (error) => {
            log(`WebSocket error: ${error}`, 'websocket');
        });
    });

    log('WebSocket server initialized on /ws', 'websocket');
}

// Broadcast to all nurses
export function broadcastToNurses(event: string, data: any) {
    const nursesGroup = clients.get('nurses:all');
    if (!nursesGroup || nursesGroup.size === 0) {
        log(`No nurses connected to broadcast ${event}`, 'websocket');
        return;
    }

    const message = JSON.stringify({
        type: event,
        data,
        timestamp: new Date().toISOString()
    });

    let sentCount = 0;
    nursesGroup.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(message);
            sentCount++;
        }
    });

    log(`Broadcasted ${event} to ${sentCount} nurses`, 'websocket');
}

// Send to specific nurse
export function sendToNurse(nurseId: string, event: string, data: any) {
    const nurseClients = clients.get(`nurse:${nurseId}`);
    if (!nurseClients || nurseClients.size === 0) {
        log(`Nurse ${nurseId} not connected`, 'websocket');
        return false;
    }

    const message = JSON.stringify({
        type: event,
        data,
        timestamp: new Date().toISOString()
    });

    nurseClients.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(message);
        }
    });

    log(`Sent ${event} to nurse ${nurseId}`, 'websocket');
    return true;
}

// Send to specific user
export function sendToUser(userId: string, event: string, data: any) {
    const userClients = clients.get(`user:${userId}`);
    if (!userClients || userClients.size === 0) {
        log(`User ${userId} not connected`, 'websocket');
        return false;
    }

    const message = JSON.stringify({
        type: event,
        data,
        timestamp: new Date().toISOString()
    });

    userClients.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(message);
        }
    });

    log(`Sent ${event} to user ${userId}`, 'websocket');
    return true;
}

// Get connection stats
export function getConnectionStats() {
    const stats = {
        totalConnections: 0,
        nurses: 0,
        users: 0
    };

    for (const [key, clientSet] of clients.entries()) {
        stats.totalConnections += clientSet.size;
        if (key.startsWith('nurse:')) {
            stats.nurses += clientSet.size;
        } else if (key.startsWith('user:')) {
            stats.users += clientSet.size;
        }
    }

    return stats;
}
