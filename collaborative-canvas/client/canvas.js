/**
 * Canvas Drawing Manager
 * Handles all canvas drawing operations with optimized rendering
 */

class CanvasManager {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { 
      willReadFrequently: false
    });
    
    // Drawing state
    this.isDrawing = false;
    this.currentPath = [];
    this.tool = 'brush'; // 'brush', 'pencil', 'marker', 'spray', 'calligraphy', 'eraser', 'rectangle', 'circle', 'line', 'arrow', 'text'
    this.color = '#000000';
    this.lineWidth = 2;
    this.fillShape = false;
    
    // Shape drawing
    this.shapeStart = null;
    this.shapeEnd = null;
    
    // Text tool
    this.fontSize = 20;
    this.fontFamily = 'Arial';
    
    // Operation history for local rendering
    this.operations = [];
    this.operationMap = new Map(); // operationId -> operation
    
    // Performance optimization
    this.lastPoint = null;
    this.pathBuffer = [];
    this.drawThrottle = 16; // ~60fps
    this.lastDrawTime = 0;
    
    // Setup canvas
    this.setupCanvas();
    this.setupEventListeners();
    
    // Create preview layer for shapes
    this.previewCanvas = document.createElement('canvas');
    this.previewCtx = this.previewCanvas.getContext('2d');
    this.previewCanvas.style.position = 'absolute';
    this.previewCanvas.style.pointerEvents = 'none';
    this.previewCanvas.style.zIndex = '10';
    this.canvas.parentElement.appendChild(this.previewCanvas);
    this.updatePreviewCanvas();
  }

  /**
   * Update preview canvas size
   */
  updatePreviewCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    this.previewCanvas.width = rect.width;
    this.previewCanvas.height = rect.height;
    this.previewCanvas.style.left = rect.left + 'px';
    this.previewCanvas.style.top = rect.top + 'px';
    this.previewCanvas.style.width = rect.width + 'px';
    this.previewCanvas.style.height = rect.height + 'px';
  }

  /**
   * Setup canvas size and properties
   */
  setupCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Set actual canvas size (accounting for device pixel ratio)
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    
    // Scale context to match device pixel ratio
    this.ctx.scale(dpr, dpr);
    
    // Set canvas display size
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    
    // Set default canvas properties
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.imageSmoothingEnabled = true;
    
    // Fill with white background
    this.clearCanvas();
  }

  /**
   * Setup mouse and touch event listeners
   */
  setupEventListeners() {
    // Mouse events
    this.canvas.addEventListener('mousedown', this.handleStart.bind(this));
    this.canvas.addEventListener('mousemove', this.handleMove.bind(this));
    this.canvas.addEventListener('mouseup', this.handleEnd.bind(this));
    this.canvas.addEventListener('mouseleave', this.handleEnd.bind(this));
    
    // Touch events for mobile support
    this.canvas.addEventListener('touchstart', this.handleStart.bind(this), { passive: false });
    this.canvas.addEventListener('touchmove', this.handleMove.bind(this), { passive: false });
    this.canvas.addEventListener('touchend', this.handleEnd.bind(this));
    this.canvas.addEventListener('touchcancel', this.handleEnd.bind(this));
    
    // Window resize
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  /**
   * Get coordinates from mouse or touch event
   */
  getCoordinates(event) {
    event.preventDefault();
    
    const rect = this.canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if (event.type.startsWith('touch')) {
      const touch = event.touches[0] || event.changedTouches[0];
      clientX = touch.clientX;
      clientY = touch.clientY;
    } else {
      clientX = event.clientX;
      clientY = event.clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  /**
   * Handle drawing start
   */
  handleStart(event) {
    this.isDrawing = true;
    const point = this.getCoordinates(event);
    
    // Shape tools
    if (this.isShapeTool()) {
      this.shapeStart = point;
      this.shapeEnd = point;
      return;
    }
    
    // Text tool
    if (this.tool === 'text') {
      this.handleTextInput(point);
      this.isDrawing = false;
      return;
    }
    
    // Regular drawing tools
    this.lastPoint = point;
    this.currentPath = [point];
    
    // Notify listeners (for cursor tracking)
    if (this.onDrawStart) {
      this.onDrawStart(point);
    }
  }
  
  /**
   * Check if current tool is a shape tool
   */
  isShapeTool() {
    return ['rectangle', 'circle', 'line', 'arrow'].includes(this.tool);
  }

  /**
   * Handle drawing move
   */
  handleMove(event) {
    const point = this.getCoordinates(event);
    
    // Always notify cursor movement
    if (this.onCursorMove) {
      this.onCursorMove(point);
    }
    
    if (!this.isDrawing) {
      return;
    }
    
    // Shape tools - update preview
    if (this.isShapeTool()) {
      this.shapeEnd = point;
      this.drawShapePreview();
      return;
    }
    
    // Throttle drawing for performance
    const now = Date.now();
    if (now - this.lastDrawTime < this.drawThrottle) {
      this.pathBuffer.push(point);
      return;
    }
    
    // Add buffered points
    if (this.pathBuffer.length > 0) {
      this.currentPath.push(...this.pathBuffer);
      this.pathBuffer = [];
    }
    
    this.currentPath.push(point);
    
    // Draw line segment
    this.drawLineSegment(this.lastPoint, point, this.color, this.lineWidth, this.tool);
    
    this.lastPoint = point;
    this.lastDrawTime = now;
  }

  /**
   * Handle drawing end
   */
  handleEnd(event) {
    if (!this.isDrawing) {
      return;
    }
    
    this.isDrawing = false;
    
    // Shape tools - finalize shape
    if (this.isShapeTool() && this.shapeStart && this.shapeEnd) {
      this.clearPreview();
      
      // Draw shape on main canvas immediately
      this.ctx.save();
      this.ctx.strokeStyle = this.color;
      this.ctx.fillStyle = this.color;
      this.ctx.lineWidth = this.lineWidth;
      this.ctx.globalAlpha = 1;
      this.drawShapeOnContext(this.ctx, this.tool, this.shapeStart, this.shapeEnd, this.fillShape);
      this.ctx.restore();
      
      // Send to server
      if (this.onDrawEnd) {
        this.onDrawEnd({
          type: 'shape',
          tool: this.tool,
          start: this.shapeStart,
          end: this.shapeEnd,
          color: this.color,
          lineWidth: this.lineWidth,
          filled: this.fillShape
        });
      }
      this.shapeStart = null;
      this.shapeEnd = null;
      return;
    }
    
    // Add any remaining buffered points
    if (this.pathBuffer.length > 0) {
      this.currentPath.push(...this.pathBuffer);
      this.pathBuffer = [];
    }
    
    // Only send if we have a valid path
    if (this.currentPath.length > 0) {
      // Notify listeners (for sending to server)
      if (this.onDrawEnd) {
        this.onDrawEnd({
          type: 'path',
          points: this.currentPath,
          tool: this.tool,
          color: this.color,
          lineWidth: this.lineWidth
        });
      }
    }
    
    this.currentPath = [];
    this.lastPoint = null;
  }

  /**
   * Handle window resize
   */
  handleResize() {
    // Save current canvas content
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    
    // Resize canvas
    this.setupCanvas();
    
    // Restore content
    this.ctx.putImageData(imageData, 0, 0);
    
    // Redraw all operations for safety
    this.redrawAll();
  }

  /**
   * Draw a line segment between two points
   */
  drawLineSegment(from, to, color, lineWidth, tool) {
    this.ctx.save();
    this.applyToolStyle(tool, color, lineWidth);
    
    this.ctx.beginPath();
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(to.x, to.y);
    this.ctx.stroke();
    
    this.ctx.restore();
  }
  
  /**
   * Apply tool-specific styling
   */
  applyToolStyle(tool, color, lineWidth) {
    switch(tool) {
      case 'eraser':
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.strokeStyle = 'rgba(0,0,0,1)';
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.globalAlpha = 1;
        break;
        
      case 'pencil':
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = Math.max(1, lineWidth * 0.5); // Thinner
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.globalAlpha = 0.8;
        break;
        
      case 'marker':
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth * 1.5; // Thicker
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.globalAlpha = 0.6; // Semi-transparent
        break;
        
      case 'spray':
        // Spray is handled differently in drawPath
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = 0.1;
        break;
        
      case 'calligraphy':
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'square'; // Angular ends
        this.ctx.lineJoin = 'miter';
        this.ctx.globalAlpha = 1;
        break;
        
      case 'brush':
      default:
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.globalAlpha = 1;
        break;
    }
  }

  /**
   * Draw a complete path (array of points)
   */
  drawPath(points, color, lineWidth, tool) {
    if (!points || points.length === 0) {
      return;
    }
    
    this.ctx.save();
    
    // Special handling for spray tool
    if (tool === 'spray') {
      this.applyToolStyle(tool, color, lineWidth);
      for (const point of points) {
        this.drawSpray(point.x, point.y, lineWidth, color);
      }
      this.ctx.restore();
      return;
    }
    
    // Standard path drawing for other tools
    this.applyToolStyle(tool, color, lineWidth);
    
    this.ctx.beginPath();
    this.ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length; i++) {
      this.ctx.lineTo(points[i].x, points[i].y);
    }
    
    this.ctx.stroke();
    this.ctx.restore();
  }
  
  /**
   * Draw spray effect at a point
   */
  drawSpray(x, y, size, color) {
    const density = 10;
    const radius = size;
    
    this.ctx.fillStyle = color;
    
    for (let i = 0; i < density; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * radius;
      const sprayX = x + Math.cos(angle) * distance;
      const sprayY = y + Math.sin(angle) * distance;
      
      this.ctx.beginPath();
      this.ctx.arc(sprayX, sprayY, 1, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  /**
   * Add an operation to history and render it
   */
  addOperation(operation) {
    console.log('Adding operation to canvas:', operation);
    this.operations.push(operation);
    this.operationMap.set(operation.id, operation);
    
    if (!operation.undone) {
      this.renderOperation(operation);
    }
  }
  
  /**
   * Render a single operation
   */
  renderOperation(operation) {
    console.log('Rendering operation:', operation.type, operation);
    
    if (operation.type === 'shape') {
      this.ctx.save();
      this.ctx.strokeStyle = operation.color;
      this.ctx.fillStyle = operation.color;
      this.ctx.lineWidth = operation.lineWidth;
      this.ctx.globalAlpha = 1;
      this.drawShapeOnContext(this.ctx, operation.tool, operation.start, operation.end, operation.filled);
      this.ctx.restore();
    } else if (operation.type === 'text') {
      this.ctx.save();
      this.ctx.fillStyle = operation.color;
      this.ctx.font = `${operation.fontSize}px ${operation.fontFamily}`;
      this.ctx.fillText(operation.text, operation.x, operation.y);
      this.ctx.restore();
    } else if (operation.points && operation.points.length > 0) {
      // Regular path drawing (brush, pencil, etc.)
      this.drawPath(operation.points, operation.color, operation.lineWidth, operation.tool);
    } else {
      console.warn('Unknown operation type or missing points:', operation);
    }
  }

  /**
   * Mark an operation as undone
   */
  undoOperation(operationId) {
    const operation = this.operationMap.get(operationId);
    if (operation) {
      operation.undone = true;
      this.redrawAll();
    }
  }

  /**
   * Mark an operation as redone
   */
  redoOperation(operationId) {
    const operation = this.operationMap.get(operationId);
    if (operation) {
      operation.undone = false;
      this.redrawAll();
    }
  }

  /**
   * Redraw all non-undone operations
   */
  redrawAll() {
    this.clearCanvas();
    
    for (const operation of this.operations) {
      if (!operation.undone) {
        this.renderOperation(operation);
      }
    }
  }

  /**
   * Clear the entire canvas
   */
  clearCanvas() {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  /**
   * Clear all operations and canvas
   */
  clearAll() {
    this.operations = [];
    this.operationMap.clear();
    this.clearCanvas();
  }

  /**
   * Set drawing tool
   */
  setTool(tool) {
    this.tool = tool;
  }

  /**
   * Set drawing color
   */
  setColor(color) {
    this.color = color;
  }

  /**
   * Set line width
   */
  setLineWidth(width) {
    this.lineWidth = width;
  }

  /**
   * Load initial operations (for new clients)
   */
  loadOperations(operations) {
    this.operations = operations;
    this.operationMap.clear();
    
    for (const op of operations) {
      this.operationMap.set(op.id, op);
    }
    
    this.redrawAll();
  }
  
  /**
   * Draw shape preview
   */
  drawShapePreview() {
    this.clearPreview();
    if (!this.shapeStart || !this.shapeEnd) return;
    
    this.previewCtx.save();
    this.previewCtx.strokeStyle = this.color;
    this.previewCtx.fillStyle = this.color;
    this.previewCtx.lineWidth = this.lineWidth;
    this.previewCtx.globalAlpha = 0.7;
    
    this.drawShapeOnContext(this.previewCtx, this.tool, this.shapeStart, this.shapeEnd, this.fillShape);
    
    this.previewCtx.restore();
  }
  
  /**
   * Clear preview canvas
   */
  clearPreview() {
    this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
  }
  
  /**
   * Draw shape on a context
   */
  drawShapeOnContext(ctx, tool, start, end, filled) {
    switch(tool) {
      case 'rectangle':
        const width = end.x - start.x;
        const height = end.y - start.y;
        if (filled) {
          ctx.globalAlpha = 0.3;
          ctx.fillRect(start.x, start.y, width, height);
          ctx.globalAlpha = 0.7;
        }
        ctx.strokeRect(start.x, start.y, width, height);
        break;
        
      case 'circle':
        const radiusX = Math.abs(end.x - start.x) / 2;
        const radiusY = Math.abs(end.y - start.y) / 2;
        const centerX = start.x + (end.x - start.x) / 2;
        const centerY = start.y + (end.y - start.y) / 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, Math.abs(radiusX), Math.abs(radiusY), 0, 0, Math.PI * 2);
        if (filled) {
          ctx.globalAlpha = 0.3;
          ctx.fill();
          ctx.globalAlpha = 0.7;
        }
        ctx.stroke();
        break;
        
      case 'line':
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        break;
        
      case 'arrow':
        const headLength = Math.max(10, this.lineWidth * 3);
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - headLength * Math.cos(angle - Math.PI / 6),
          end.y - headLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          end.x - headLength * Math.cos(angle + Math.PI / 6),
          end.y - headLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fill();
        break;
    }
  }
  
  /**
   * Handle text input
   */
  handleTextInput(point) {
    const text = prompt('Enter text:');
    if (text && text.trim()) {
      // Draw text on canvas immediately
      this.ctx.save();
      this.ctx.fillStyle = this.color;
      this.ctx.font = `${this.fontSize}px ${this.fontFamily}`;
      this.ctx.fillText(text, point.x, point.y);
      this.ctx.restore();
      
      // Send to server
      if (this.onDrawEnd) {
        this.onDrawEnd({
          type: 'text',
          text: text,
          x: point.x,
          y: point.y,
          color: this.color,
          fontSize: this.fontSize,
          fontFamily: this.fontFamily
        });
      }
    }
  }
  
  /**
   * Set fill mode for shapes
   */
  setFillShape(fill) {
    this.fillShape = fill;
  }
  
  /**
   * Export canvas as PNG
   */
  exportAsPNG() {
    const link = document.createElement('a');
    link.download = `canvas-${Date.now()}.png`;
    link.href = this.canvas.toDataURL();
    link.click();
  }
  
  /**
   * Export canvas as JSON
   */
  exportAsJSON() {
    const data = {
      operations: this.operations,
      timestamp: Date.now(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = `canvas-${Date.now()}.json`;
    link.href = URL.createObjectURL(blob);
    link.click();
  }
}
