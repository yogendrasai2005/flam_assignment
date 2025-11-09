/**
 * Room Manager
 * Manages multiple drawing rooms and user sessions
 */

const DrawingState = require('./drawing-state');

class RoomManager {
  constructor() {
    // Map of roomId -> Room object
    this.rooms = new Map();
    // Map of clientId -> Room object (for quick lookup)
    this.clientRooms = new Map();
    // User counter for generating unique user IDs
    this.userCounter = 0;
  }

  /**
   * Get or create a room
   * @param {string} roomId - Room identifier
   * @returns {Object} Room object
   */
  getOrCreateRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        id: roomId,
        drawingState: new DrawingState(),
        users: new Map(), // userId -> user object
        createdAt: Date.now()
      });
    }
    return this.rooms.get(roomId);
  }

  /**
   * Add a user to a room
   * @param {string} roomId - Room identifier
   * @param {Object} ws - WebSocket connection
   * @param {string} username - User's display name
   * @returns {Object} User object
   */
  addUser(roomId, ws, username) {
    const room = this.getOrCreateRoom(roomId);
    const userId = `user_${++this.userCounter}`;
    
    // Assign a color to the user
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
      '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
      '#F8B739', '#52B788', '#E63946', '#A8DADC'
    ];
    const color = colors[this.userCounter % colors.length];

    const user = {
      id: userId,
      username: username || `User ${this.userCounter}`,
      color: color,
      ws: ws,
      roomId: roomId,
      joinedAt: Date.now(),
      cursor: { x: 0, y: 0 }
    };

    room.users.set(userId, user);
    this.clientRooms.set(ws, room);

    return user;
  }

  /**
   * Remove a user from their room
   * @param {Object} ws - WebSocket connection
   * @returns {Object|null} Removed user object or null
   */
  removeUser(ws) {
    const room = this.clientRooms.get(ws);
    if (!room) return null;

    // Find and remove the user
    let removedUser = null;
    for (const [userId, user] of room.users.entries()) {
      if (user.ws === ws) {
        removedUser = user;
        room.users.delete(userId);
        break;
      }
    }

    this.clientRooms.delete(ws);

    // Clean up empty rooms after a delay
    if (room.users.size === 0) {
      setTimeout(() => {
        if (room.users.size === 0) {
          this.rooms.delete(room.id);
        }
      }, 60000); // Keep room for 1 minute after last user leaves
    }

    return removedUser;
  }

  /**
   * Get room for a WebSocket connection
   * @param {Object} ws - WebSocket connection
   * @returns {Object|null} Room object or null
   */
  getRoomByClient(ws) {
    return this.clientRooms.get(ws);
  }

  /**
   * Get user for a WebSocket connection
   * @param {Object} ws - WebSocket connection
   * @returns {Object|null} User object or null
   */
  getUserByClient(ws) {
    const room = this.clientRooms.get(ws);
    if (!room) return null;

    for (const user of room.users.values()) {
      if (user.ws === ws) {
        return user;
      }
    }
    return null;
  }

  /**
   * Broadcast a message to all users in a room except sender
   * @param {Object} room - Room object
   * @param {Object} senderWs - Sender's WebSocket connection
   * @param {Object} message - Message to broadcast
   */
  broadcastToRoom(room, senderWs, message) {
    const messageStr = JSON.stringify(message);
    
    for (const user of room.users.values()) {
      if (user.ws !== senderWs && user.ws.readyState === 1) { // 1 = OPEN
        try {
          user.ws.send(messageStr);
        } catch (error) {
          console.error('Error broadcasting to user:', error);
        }
      }
    }
  }

  /**
   * Broadcast a message to all users in a room including sender
   * @param {Object} room - Room object
   * @param {Object} message - Message to broadcast
   */
  broadcastToAll(room, message) {
    const messageStr = JSON.stringify(message);
    
    for (const user of room.users.values()) {
      if (user.ws.readyState === 1) { // 1 = OPEN
        try {
          user.ws.send(messageStr);
        } catch (error) {
          console.error('Error broadcasting to user:', error);
        }
      }
    }
  }

  /**
   * Get list of users in a room (without WebSocket objects)
   * @param {Object} room - Room object
   * @returns {Array} List of user objects
   */
  getRoomUsers(room) {
    return Array.from(room.users.values()).map(user => ({
      id: user.id,
      username: user.username,
      color: user.color,
      cursor: user.cursor
    }));
  }

  /**
   * Update user's cursor position
   * @param {Object} ws - WebSocket connection
   * @param {Object} cursor - Cursor position {x, y}
   */
  updateUserCursor(ws, cursor) {
    const user = this.getUserByClient(ws);
    if (user) {
      user.cursor = cursor;
    }
  }
}

module.exports = RoomManager;
