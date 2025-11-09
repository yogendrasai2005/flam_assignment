/**
 * WebSocket Client Manager
 * Handles real-time communication with the server
 */

class WebSocketClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.messageQueue = [];
    
    // Event handlers
    this.onInit = null;
    this.onDraw = null;
    this.onUndo = null;
    this.onRedo = null;
    this.onClear = null;
    this.onUserJoined = null;
    this.onUserLeft = null;
    this.onCursor = null;
    this.onConnectionChange = null;
  }

  /**
   * Connect to WebSocket server
   */
  connect(roomId, username) {
    return new Promise((resolve, reject) => {
      try {
        // Determine WebSocket URL
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}`;
        
        console.log('Connecting to WebSocket:', wsUrl);
        this.ws = new WebSocket(wsUrl);
        
        // Connection opened
        this.ws.onopen = () => {
          console.log('WebSocket connected');
          this.connected = true;
          this.reconnectAttempts = 0;
          
          if (this.onConnectionChange) {
            this.onConnectionChange(true);
          }
          
          // Send join message
          this.send({
            type: 'join',
            roomId: roomId,
            username: username
          });
          
          // Send any queued messages
          this.flushMessageQueue();
          
          resolve();
        };
        
        // Listen for messages
        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('Error parsing message:', error);
          }
        };
        
        // Connection closed
        this.ws.onclose = () => {
          console.log('WebSocket disconnected');
          this.connected = false;
          
          if (this.onConnectionChange) {
            this.onConnectionChange(false);
          }
          
          // Attempt to reconnect
          this.attemptReconnect(roomId, username);
        };
        
        // Connection error
        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };
        
      } catch (error) {
        console.error('Error creating WebSocket:', error);
        reject(error);
      }
    });
  }

  /**
   * Attempt to reconnect to the server
   */
  attemptReconnect(roomId, username) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }
    
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;
    
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      this.connect(roomId, username).catch(error => {
        console.error('Reconnection failed:', error);
      });
    }, delay);
  }

  /**
   * Handle incoming messages from server
   */
  handleMessage(message) {
    const { type } = message;
    
    switch (type) {
      case 'init':
        if (this.onInit) {
          this.onInit(message);
        }
        break;
      
      case 'draw':
        if (this.onDraw) {
          this.onDraw(message.operation);
        }
        break;
      
      case 'undo':
        if (this.onUndo) {
          this.onUndo(message.operationId);
        }
        break;
      
      case 'redo':
        if (this.onRedo) {
          this.onRedo(message.operationId);
        }
        break;
      
      case 'clear':
        if (this.onClear) {
          this.onClear();
        }
        break;
      
      case 'user_joined':
        if (this.onUserJoined) {
          this.onUserJoined(message.user, message.users);
        }
        break;
      
      case 'user_left':
        if (this.onUserLeft) {
          this.onUserLeft(message.userId, message.users);
        }
        break;
      
      case 'cursor':
        if (this.onCursor) {
          this.onCursor(message.userId, message.x, message.y);
        }
        break;
      
      case 'error':
        console.error('Server error:', message.message);
        break;
      
      default:
        console.warn('Unknown message type:', type);
    }
  }

  /**
   * Send a message to the server
   */
  send(message) {
    if (this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Queue message if not connected
      this.messageQueue.push(message);
    }
  }

  /**
   * Flush queued messages
   */
  flushMessageQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message);
    }
  }

  /**
   * Send drawing operation
   */
  sendDraw(drawData) {
    this.send({
      type: 'draw',
      operation: drawData
    });
  }

  /**
   * Send undo request
   */
  sendUndo() {
    this.send({
      type: 'undo'
    });
  }

  /**
   * Send redo request
   */
  sendRedo() {
    this.send({
      type: 'redo'
    });
  }

  /**
   * Send clear canvas request
   */
  sendClear() {
    this.send({
      type: 'clear'
    });
  }

  /**
   * Send cursor position
   */
  sendCursor(x, y) {
    this.send({
      type: 'cursor',
      x,
      y
    });
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }
}
