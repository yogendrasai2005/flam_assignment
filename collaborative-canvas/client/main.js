/**
 * Main Application
 * Initializes and coordinates all components
 */

class CollaborativeCanvas {
  constructor() {
    this.canvasManager = null;
    this.wsClient = null;
    this.currentUser = null;
    this.users = new Map();
    this.cursors = new Map();
    
    // Cursor throttling
    this.lastCursorSend = 0;
    this.cursorThrottle = 50; // Send cursor updates every 50ms
    
    this.init();
  }

  /**
   * Initialize the application
   */
  async init() {
    // Get DOM elements
    this.canvas = document.getElementById('canvas');
    this.usersList = document.getElementById('users-list');
    this.statusIndicator = document.getElementById('status');
    this.roomIdDisplay = document.getElementById('room-id');
    
    // Initialize canvas manager
    this.canvasManager = new CanvasManager(this.canvas);
    
    // Setup canvas event handlers
    this.canvasManager.onDrawEnd = (drawData) => {
      // Send the complete draw data (handles paths, shapes, and text)
      console.log('Sending draw data:', drawData);
      this.wsClient.sendDraw(drawData);
    };
    
    this.canvasManager.onCursorMove = (point) => {
      this.handleCursorMove(point);
    };
    
    // Initialize WebSocket client
    this.wsClient = new WebSocketClient();
    
    // Setup WebSocket event handlers
    this.wsClient.onInit = (data) => this.handleInit(data);
    this.wsClient.onDraw = (operation) => this.handleDraw(operation);
    this.wsClient.onUndo = (operationId) => this.handleUndo(operationId);
    this.wsClient.onRedo = (operationId) => this.handleRedo(operationId);
    this.wsClient.onClear = () => this.handleClear();
    this.wsClient.onUserJoined = (user, users) => this.handleUserJoined(user, users);
    this.wsClient.onUserLeft = (userId, users) => this.handleUserLeft(userId, users);
    this.wsClient.onCursor = (userId, x, y) => this.handleCursor(userId, x, y);
    this.wsClient.onConnectionChange = (connected) => this.handleConnectionChange(connected);
    
    // Setup UI event handlers
    this.setupUIHandlers();
    
    // Get room ID from URL or use default
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room') || 'default';
    const username = this.promptUsername();
    
    this.roomIdDisplay.textContent = roomId;
    
    // Connect to server
    try {
      await this.wsClient.connect(roomId, username);
      console.log('Connected to room:', roomId);
    } catch (error) {
      console.error('Failed to connect:', error);
      this.showError('Failed to connect to server. Please refresh the page.');
    }
  }

  /**
   * Prompt user for username
   */
  promptUsername() {
    const username = prompt('Enter your username:', `User${Math.floor(Math.random() * 1000)}`);
    return username || `User${Math.floor(Math.random() * 1000)}`;
  }

  /**
   * Setup UI event handlers
   */
  setupUIHandlers() {
    // Tool buttons
    document.getElementById('brush-btn').addEventListener('click', () => {
      this.setTool('brush');
    });
    
    document.getElementById('pencil-btn').addEventListener('click', () => {
      this.setTool('pencil');
    });
    
    document.getElementById('marker-btn').addEventListener('click', () => {
      this.setTool('marker');
    });
    
    document.getElementById('spray-btn').addEventListener('click', () => {
      this.setTool('spray');
    });
    
    document.getElementById('calligraphy-btn').addEventListener('click', () => {
      this.setTool('calligraphy');
    });
    
    document.getElementById('eraser-btn').addEventListener('click', () => {
      this.setTool('eraser');
    });
    
    document.getElementById('rectangle-btn').addEventListener('click', () => {
      this.setTool('rectangle');
    });
    
    document.getElementById('circle-btn').addEventListener('click', () => {
      this.setTool('circle');
    });
    
    document.getElementById('line-btn').addEventListener('click', () => {
      this.setTool('line');
    });
    
    document.getElementById('arrow-btn').addEventListener('click', () => {
      this.setTool('arrow');
    });
    
    document.getElementById('text-btn').addEventListener('click', () => {
      this.setTool('text');
    });
    
    // Fill shape toggle
    document.getElementById('fill-shape').addEventListener('change', (e) => {
      this.canvasManager.setFillShape(e.target.checked);
    });
    
    // Color picker
    document.getElementById('color-picker').addEventListener('change', (e) => {
      this.canvasManager.setColor(e.target.value);
      this.updateToolButtons();
    });
    
    // Line width slider
    document.getElementById('line-width').addEventListener('input', (e) => {
      this.canvasManager.setLineWidth(parseInt(e.target.value));
      document.getElementById('line-width-value').textContent = e.target.value;
    });
    
    // Action buttons
    document.getElementById('undo-btn').addEventListener('click', () => {
      this.wsClient.sendUndo();
    });
    
    document.getElementById('redo-btn').addEventListener('click', () => {
      this.wsClient.sendRedo();
    });
    
    document.getElementById('clear-btn').addEventListener('click', () => {
      if (confirm('Clear the entire canvas? This will affect all users.')) {
        this.wsClient.sendClear();
      }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          this.wsClient.sendUndo();
        } else if (e.key === 'z' && e.shiftKey || e.key === 'y') {
          e.preventDefault();
          this.wsClient.sendRedo();
        }
      }
    });
    
    // Share button
    document.getElementById('share-btn').addEventListener('click', () => {
      this.shareRoom();
    });
    
    // Export buttons
    document.getElementById('export-png-btn').addEventListener('click', () => {
      this.canvasManager.exportAsPNG();
      this.showNotification('Canvas exported as PNG!');
    });
    
    document.getElementById('export-json-btn').addEventListener('click', () => {
      this.canvasManager.exportAsJSON();
      this.showNotification('Canvas exported as JSON!');
    });
  }

  /**
   * Set drawing tool
   */
  setTool(tool) {
    this.canvasManager.setTool(tool);
    this.updateToolButtons();
  }

  /**
   * Update tool button states
   */
  updateToolButtons() {
    const tools = ['brush', 'pencil', 'marker', 'spray', 'calligraphy', 'eraser', 'rectangle', 'circle', 'line', 'arrow', 'text'];
    
    tools.forEach(tool => {
      const btn = document.getElementById(`${tool}-btn`);
      if (btn) {
        btn.classList.toggle('active', this.canvasManager.tool === tool);
      }
    });
  }

  /**
   * Handle cursor movement with throttling
   */
  handleCursorMove(point) {
    const now = Date.now();
    if (now - this.lastCursorSend >= this.cursorThrottle) {
      this.wsClient.sendCursor(point.x, point.y);
      this.lastCursorSend = now;
    }
  }

  /**
   * Handle initialization message from server
   */
  handleInit(data) {
    this.currentUser = data.user;
    this.users = new Map(data.users.map(u => [u.id, u]));
    
    // Load initial operations
    this.canvasManager.loadOperations(data.operations);
    
    // Update users list
    this.updateUsersList();
    
    console.log('Initialized as:', this.currentUser);
  }

  /**
   * Handle drawing operation from another user
   */
  handleDraw(operation) {
    console.log('Received draw operation:', operation);
    this.canvasManager.addOperation(operation);
  }

  /**
   * Handle undo operation
   */
  handleUndo(operationId) {
    this.canvasManager.undoOperation(operationId);
  }

  /**
   * Handle redo operation
   */
  handleRedo(operationId) {
    this.canvasManager.redoOperation(operationId);
  }

  /**
   * Handle clear canvas
   */
  handleClear() {
    this.canvasManager.clearAll();
  }

  /**
   * Handle user joined
   */
  handleUserJoined(user, users) {
    this.users = new Map(users.map(u => [u.id, u]));
    this.updateUsersList();
    this.showNotification(`${user.username} joined`);
  }

  /**
   * Handle user left
   */
  handleUserLeft(userId, users) {
    const user = this.users.get(userId);
    this.users = new Map(users.map(u => [u.id, u]));
    
    // Remove cursor
    this.removeCursor(userId);
    
    this.updateUsersList();
    
    if (user) {
      this.showNotification(`${user.username} left`);
    }
  }

  /**
   * Handle cursor position update
   */
  handleCursor(userId, x, y) {
    const user = this.users.get(userId);
    if (!user) return;
    
    this.updateCursor(userId, x, y, user.color, user.username);
  }

  /**
   * Handle connection state change
   */
  handleConnectionChange(connected) {
    this.statusIndicator.textContent = connected ? 'Connected' : 'Disconnected';
    this.statusIndicator.className = 'status ' + (connected ? 'connected' : 'disconnected');
  }

  /**
   * Update users list display
   */
  updateUsersList() {
    this.usersList.innerHTML = '';
    
    for (const user of this.users.values()) {
      const userItem = document.createElement('div');
      userItem.className = 'user-item';
      
      const colorDot = document.createElement('span');
      colorDot.className = 'user-color';
      colorDot.style.backgroundColor = user.color;
      
      const username = document.createElement('span');
      username.textContent = user.username;
      
      if (user.id === this.currentUser?.id) {
        username.textContent += ' (You)';
        userItem.classList.add('current-user');
      }
      
      userItem.appendChild(colorDot);
      userItem.appendChild(username);
      this.usersList.appendChild(userItem);
    }
  }

  /**
   * Update or create cursor for a user
   */
  updateCursor(userId, x, y, color, username) {
    let cursor = this.cursors.get(userId);
    
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'remote-cursor';
      cursor.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 20 20">
          <path d="M0 0 L0 16 L5 11 L8 18 L10 17 L7 10 L13 10 Z" fill="${color}"/>
        </svg>
        <span class="cursor-label">${username}</span>
      `;
      document.body.appendChild(cursor);
      this.cursors.set(userId, cursor);
    }
    
    // Update position relative to canvas
    const rect = this.canvas.getBoundingClientRect();
    cursor.style.left = (rect.left + x) + 'px';
    cursor.style.top = (rect.top + y) + 'px';
    cursor.style.display = 'block';
    
    // Hide cursor after inactivity
    clearTimeout(cursor.hideTimeout);
    cursor.hideTimeout = setTimeout(() => {
      cursor.style.display = 'none';
    }, 2000);
  }

  /**
   * Remove cursor for a user
   */
  removeCursor(userId) {
    const cursor = this.cursors.get(userId);
    if (cursor) {
      cursor.remove();
      this.cursors.delete(userId);
    }
  }

  /**
   * Show notification
   */
  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  /**
   * Show error message
   */
  showError(message) {
    alert(message);
  }

  /**
   * Share room URL
   */
  shareRoom() {
    const url = window.location.href;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        this.showNotification('Room URL copied to clipboard!');
      }).catch(() => {
        this.showShareDialog(url);
      });
    } else {
      this.showShareDialog(url);
    }
  }

  /**
   * Show share dialog
   */
  showShareDialog(url) {
    const dialog = prompt('Share this URL with others:', url);
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new CollaborativeCanvas();
  });
} else {
  new CollaborativeCanvas();
}
