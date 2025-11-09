# 🚀 Quick Start Guide

## Installation & Running

```bash
# Install dependencies
npm install

# Start the server
npm start
```

Server will start on `http://localhost:3000`

## Testing Multi-User Collaboration

### Option 1: Multiple Browser Windows
1. Open `http://localhost:3000` in Chrome
2. Open `http://localhost:3000` in another Chrome window/tab
3. Enter different usernames when prompted
4. Start drawing in one window - you'll see it appear in the other!

### Option 2: Different Browsers
1. Open `http://localhost:3000` in Chrome
2. Open `http://localhost:3000` in Firefox
3. Draw in either browser and watch real-time sync

### Option 3: Multiple Devices
1. Find your local IP address:
   - Windows: `ipconfig` (look for IPv4 Address)
   - Mac/Linux: `ifconfig` (look for inet)
2. Open `http://YOUR_IP:3000` on your phone/tablet
3. Open `http://localhost:3000` on your computer
4. Draw on either device!

## Testing Different Rooms

Open these URLs in different windows:
- `http://localhost:3000?room=team-a`
- `http://localhost:3000?room=team-b`
- `http://localhost:3000?room=design`

Each room has its own isolated canvas.

## Features to Test

### ✅ Basic Drawing
- [x] Click and drag to draw
- [x] Change colors using color picker or presets
- [x] Adjust brush size with slider
- [x] Switch between brush and eraser

### ✅ Real-Time Sync
- [x] Open two windows and draw in one - appears in other instantly
- [x] Watch other users' cursor positions (colored cursor with username)
- [x] See user list update when people join/leave

### ✅ Global Undo/Redo
- [x] Press Ctrl+Z to undo last operation (from any user)
- [x] Press Ctrl+Y to redo
- [x] Verify undo/redo works across all connected clients

### ✅ Collaboration
- [x] Multiple users can draw simultaneously
- [x] Overlapping strokes render correctly
- [x] User colors are visible in user list
- [x] Connection status indicator shows "Connected"

### ✅ Room Sharing
- [x] Click "Share" button to copy room URL
- [x] Share URL with others to join same canvas

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Z` / `Cmd+Z` | Undo last operation |
| `Ctrl+Y` / `Cmd+Y` | Redo last undone operation |
| `Ctrl+Shift+Z` / `Cmd+Shift+Z` | Alternative redo |

## Troubleshooting

### "Cannot connect to server"
- Ensure server is running (`npm start`)
- Check that port 3000 is not in use
- Try refreshing the page

### "Drawings not syncing"
- Check connection status (top right)
- Verify both windows are in the same room
- Check browser console for errors

### "Cursor not showing"
- Cursors only show for other users, not yourself
- Cursors hide after 2 seconds of inactivity
- Move mouse over canvas to trigger cursor updates

## Demo Scenario

**Perfect for showcasing the app:**

1. Open two browser windows side-by-side
2. Enter "Alice" in first window, "Bob" in second
3. In Alice's window:
   - Select red color
   - Draw a circle
4. In Bob's window:
   - Watch the red circle appear in real-time
   - Select blue color
   - Draw inside Alice's circle
5. In Alice's window:
   - Press Ctrl+Z (Bob's blue drawing disappears in both windows)
   - Press Ctrl+Z again (Alice's red circle disappears)
6. Press Ctrl+Y twice to restore both drawings

This demonstrates:
- ✅ Real-time synchronization
- ✅ Multi-user drawing
- ✅ Global undo/redo
- ✅ Cursor tracking
- ✅ User management

## Performance Tips

- **Smooth Drawing**: Keep stroke count reasonable (< 1000 operations)
- **Network**: Works best on local network or good internet connection
- **Browser**: Use modern browsers (Chrome, Firefox, Safari, Edge)
- **Canvas Size**: Automatically adjusts to window size

## Next Steps

- Read `README.md` for detailed documentation
- Read `ARCHITECTURE.md` for technical deep dive
- Experiment with different brush sizes and colors
- Try the eraser tool
- Test with 3+ users simultaneously

Enjoy your collaborative drawing experience! 🎨
