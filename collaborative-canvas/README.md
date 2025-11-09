# 🎨 Collaborative Drawing Canvas

A real-time multi-user drawing application built with vanilla JavaScript and WebSockets. Multiple users can draw simultaneously on the same canvas with instant synchronization, global undo/redo, and live cursor tracking.

## ✨ Features

### Core Functionality
- **Real-time Drawing Synchronization**: See other users' strokes as they draw (not after completion)
- **Drawing Tools**: Brush and eraser with adjustable stroke width (1-50px)
- **Color Selection**: Color picker + 8 preset colors
- **Global Undo/Redo**: Works across all users with conflict resolution
- **User Management**: See who's online with assigned colors
- **Cursor Tracking**: View other users' cursor positions in real-time
- **Room System**: Multiple isolated drawing sessions via URL parameters
- **Mobile Support**: Touch events for drawing on mobile devices

### Technical Highlights
- **Vanilla JavaScript**: No frontend frameworks - pure DOM/Canvas API
- **Native WebSockets**: Using `ws` library on backend
- **Optimized Canvas Operations**: 
  - Path batching for smooth drawing
  - Efficient redrawing strategies
  - Device pixel ratio support for crisp rendering
- **Event Throttling**: Cursor updates throttled to 50ms, drawing to 16ms (~60fps)
- **Automatic Reconnection**: Client automatically reconnects on connection loss
- **Memory Management**: Operation history capped at 10,000 operations

## 🚀 Quick Start

### Prerequisites
- Node.js >= 14.0.0
- npm or yarn

### Installation

```bash
# Clone the repository
cd collaborative-canvas

# Install dependencies
npm install

# Start the server
npm start
```

The server will start on `http://localhost:3000`

### Testing with Multiple Users

1. Open `http://localhost:3000` in your first browser window
2. Enter a username when prompted
3. Open `http://localhost:3000` in another browser window/tab (or different browser)
4. Enter a different username
5. Start drawing in either window - you'll see the drawings appear in both!

### Using Different Rooms

Add `?room=roomname` to the URL to create/join different rooms:
- `http://localhost:3000?room=team-a`
- `http://localhost:3000?room=design-review`
- `http://localhost:3000?room=brainstorm`

Each room maintains its own independent canvas and user list.

## 🎮 Usage

### Drawing
- **Mouse**: Click and drag to draw
- **Touch**: Touch and drag on mobile devices
- **Tool Selection**: Click Brush or Eraser buttons
- **Color**: Use color picker or click preset colors
- **Brush Size**: Adjust slider (1-50px)

### Keyboard Shortcuts
- `Ctrl+Z` / `Cmd+Z`: Undo last operation
- `Ctrl+Y` / `Cmd+Y`: Redo last undone operation
- `Ctrl+Shift+Z` / `Cmd+Shift+Z`: Alternative redo

### Actions
- **Undo**: Removes the last drawing operation globally
- **Redo**: Restores the last undone operation globally
- **Clear All**: Clears the entire canvas for all users (confirmation required)
- **Share**: Copies room URL to clipboard for easy sharing

## 📁 Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html          # Main HTML structure
│   ├── style.css           # Styling and responsive design
│   ├── canvas.js           # Canvas drawing logic and operations
│   ├── websocket.js        # WebSocket client and message handling
│   └── main.js             # Application initialization and coordination
├── server/
│   ├── server.js           # Express + WebSocket server
│   ├── rooms.js            # Room and user management
│   └── drawing-state.js    # Canvas state and operation history
├── package.json
├── README.md
└── ARCHITECTURE.md
```

## 🔧 Configuration

### Server Port
Change the port in `server/server.js`:
```javascript
const PORT = process.env.PORT || 3000;
```

Or set environment variable:
```bash
PORT=8080 npm start
```

### Operation History Limit
Adjust in `server/drawing-state.js`:
```javascript
this.maxOperations = 10000; // Change this value
```

### Cursor Update Throttle
Adjust in `client/main.js`:
```javascript
this.cursorThrottle = 50; // milliseconds
```

## 🐛 Known Limitations

1. **Canvas Persistence**: Drawings are not saved to disk. When the server restarts, all canvases are cleared. Rooms persist for 1 minute after the last user leaves.

2. **Scalability**: Current implementation stores all operations in memory. For production use with many users, consider:
   - Database persistence
   - Operation history pruning strategies
   - Canvas snapshots instead of full operation replay

3. **Network Latency**: On high-latency connections, there may be a slight delay in seeing other users' drawings. Client-side prediction is not implemented.

4. **Browser Compatibility**: Tested on modern browsers (Chrome, Firefox, Safari, Edge). IE11 not supported.

5. **Large Canvases**: Very large canvases or complex drawings may impact performance on lower-end devices.

## 📊 Performance Considerations

- **Drawing Throttle**: 16ms (~60fps) to balance smoothness and network load
- **Cursor Throttle**: 50ms to reduce WebSocket traffic
- **Canvas Optimization**: Uses `willReadFrequently: false` for better performance
- **Device Pixel Ratio**: Automatically adjusts for high-DPI displays
- **Path Batching**: Multiple points batched before sending to reduce messages

## 🔒 Security Notes

This is a demonstration project. For production use, consider:
- Input validation and sanitization
- Rate limiting on WebSocket messages
- User authentication
- Room access control
- XSS protection
- CORS configuration

## 🚢 Deployment

### Heroku
```bash
# Login to Heroku
heroku login

# Create app
heroku create your-app-name

# Deploy
git push heroku main

# Open app
heroku open
```

### Vercel/Netlify
Not recommended for this project as it requires WebSocket support. Use platforms that support WebSocket connections (Heroku, Railway, Render, etc.)

## 🧪 Testing Checklist

- [ ] Multiple users can draw simultaneously
- [ ] Drawings appear in real-time (not after stroke completion)
- [ ] Undo removes the last operation for all users
- [ ] Redo restores the last undone operation for all users
- [ ] Cursor positions are visible for other users
- [ ] User list updates when users join/leave
- [ ] Different rooms are isolated from each other
- [ ] Reconnection works after network interruption
- [ ] Mobile touch drawing works
- [ ] Eraser tool removes strokes
- [ ] Color and brush size changes work correctly

## 📝 Time Spent

Approximately **4-5 hours** for complete implementation:
- Server architecture and WebSocket setup: 1 hour
- Canvas drawing logic and optimization: 1.5 hours
- Client-side integration and UI: 1 hour
- Testing and bug fixes: 0.5 hours
- Documentation: 1 hour

## 🤝 Contributing

This is a demonstration project for a technical assignment. Feel free to fork and modify for your own use.

## 📄 License

MIT License - feel free to use this code for learning or as a starting point for your own projects.

## 🙋 Support

For questions or issues, please refer to the ARCHITECTURE.md file for detailed technical information about the implementation.
