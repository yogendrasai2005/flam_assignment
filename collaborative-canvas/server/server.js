/**
 * WebSocket Server for Collaborative Drawing Canvas
 * Handles real-time communication between clients
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const RoomManager = require('./rooms');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const roomManager = new RoomManager();

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    rooms: roomManager.rooms.size,
    timestamp: Date.now()
  });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('New client connected');

  // Handle incoming messages
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      handleMessage(ws, message);
    } catch (error) {
      console.error('Error parsing message:', error);
      ws.send(JSON.stringify({ 
        type: 'error', 
        message: 'Invalid message format' 
      }));
    }
  });

  // Handle client disconnect
  ws.on('close', () => {
    const user = roomManager.getUserByClient(ws);
    const room = roomManager.getRoomByClient(ws);
    
    if (user && room) {
      console.log(`User ${user.username} disconnected from room ${room.id}`);
      
      // Remove user and notify others
      roomManager.removeUser(ws);
      roomManager.broadcastToRoom(room, ws, {
        type: 'user_left',
        userId: user.id,
        users: roomManager.getRoomUsers(room)
      });
    }
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

/**
 * Handle incoming WebSocket messages
 * @param {Object} ws - WebSocket connection
 * @param {Object} message - Parsed message object
 */
function handleMessage(ws, message) {
  const { type } = message;

  switch (type) {
    case 'join':
      handleJoin(ws, message);
      break;
    
    case 'draw':
      handleDraw(ws, message);
      break;
    
    case 'undo':
      handleUndo(ws, message);
      break;
    
    case 'redo':
      handleRedo(ws, message);
      break;
    
    case 'clear':
      handleClear(ws, message);
      break;
    
    case 'cursor':
      handleCursor(ws, message);
      break;
    
    default:
      console.warn('Unknown message type:', type);
  }
}

/**
 * Handle user joining a room
 */
function handleJoin(ws, message) {
  const { roomId, username } = message;
  const room = roomManager.getOrCreateRoom(roomId || 'default');
  const user = roomManager.addUser(roomId || 'default', ws, username);

  console.log(`User ${user.username} joined room ${room.id}`);

  // Send initial state to the new user
  ws.send(JSON.stringify({
    type: 'init',
    userId: user.id,
    user: {
      id: user.id,
      username: user.username,
      color: user.color
    },
    users: roomManager.getRoomUsers(room),
    operations: room.drawingState.getActiveOperations()
  }));

  // Notify other users about the new user
  roomManager.broadcastToRoom(room, ws, {
    type: 'user_joined',
    user: {
      id: user.id,
      username: user.username,
      color: user.color,
      cursor: user.cursor
    },
    users: roomManager.getRoomUsers(room)
  });
}

/**
 * Handle drawing operation
 */
function handleDraw(ws, message) {
  const room = roomManager.getRoomByClient(ws);
  const user = roomManager.getUserByClient(ws);
  
  if (!room || !user) {
    console.log('❌ No room or user found for draw operation');
    return;
  }

  const payload = message.operation || {};

  if (!payload || Object.keys(payload).length === 0) {
    console.warn('⚠️ Received draw message without operation payload');
    return;
  }

  // Handle different operation types
  let operationData = {
    userId: user.id,
    ...payload
  };
  
  console.log(`📝 User ${user.username} drawing:`, operationData.type || 'path', operationData.tool);

  // Add operation to drawing state
  const operation = room.drawingState.addOperation(operationData);
  
  console.log(`✅ Operation added with ID: ${operation.id}, broadcasting to room...`);

  // Broadcast to other users
  roomManager.broadcastToRoom(room, ws, {
    type: 'draw',
    operation
  });
  
  console.log(`📤 Broadcasted to ${room.users.size - 1} other users`);
}

/**
 * Handle undo operation
 */
function handleUndo(ws, message) {
  const room = roomManager.getRoomByClient(ws);
  const user = roomManager.getUserByClient(ws);
  
  if (!room || !user) {
    return;
  }

  const undoneOp = room.drawingState.undo();
  
  if (undoneOp) {
    // Broadcast undo to all users (including sender)
    roomManager.broadcastToAll(room, {
      type: 'undo',
      operationId: undoneOp.id,
      userId: user.id
    });
  }
}

/**
 * Handle redo operation
 */
function handleRedo(ws, message) {
  const room = roomManager.getRoomByClient(ws);
  const user = roomManager.getUserByClient(ws);
  
  if (!room || !user) {
    return;
  }

  const redoneOp = room.drawingState.redo();
  
  if (redoneOp) {
    // Broadcast redo to all users (including sender)
    roomManager.broadcastToAll(room, {
      type: 'redo',
      operationId: redoneOp.id,
      userId: user.id
    });
  }
}

/**
 * Handle clear canvas operation
 */
function handleClear(ws, message) {
  const room = roomManager.getRoomByClient(ws);
  const user = roomManager.getUserByClient(ws);
  
  if (!room || !user) {
    return;
  }

  room.drawingState.clear();

  // Broadcast clear to all users (including sender)
  roomManager.broadcastToAll(room, {
    type: 'clear',
    userId: user.id
  });
}

/**
 * Handle cursor position update
 */
function handleCursor(ws, message) {
  const room = roomManager.getRoomByClient(ws);
  const user = roomManager.getUserByClient(ws);
  
  if (!room || !user) {
    return;
  }

  const { x, y } = message;
  roomManager.updateUserCursor(ws, { x, y });

  // Broadcast cursor position to other users
  roomManager.broadcastToRoom(room, ws, {
    type: 'cursor',
    userId: user.id,
    x,
    y
  });
}

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
