/**
 * Drawing State Manager
 * Manages the global drawing state including operation history for undo/redo
 */

class DrawingState {
  constructor() {
    // Global operation history - ordered list of all drawing operations
    this.operations = [];
    // Operation counter for generating unique IDs
    this.operationCounter = 0;
    // Maximum operations to keep in history (prevent memory overflow)
    this.maxOperations = 10000;
  }

  /**
   * Add a new drawing operation to the history
   * @param {Object} operation - Drawing operation data
   * @returns {Object} Operation with assigned ID
   */
  addOperation(operation) {
    const op = {
      ...operation,
      id: ++this.operationCounter,
      timestamp: Date.now()
    };

    this.operations.push(op);

    // Trim history if it exceeds max size
    if (this.operations.length > this.maxOperations) {
      this.operations.shift();
    }

    return op;
  }

  /**
   * Undo the last operation
   * @returns {Object|null} The undone operation or null if nothing to undo
   */
  undo() {
    if (this.operations.length === 0) {
      return null;
    }

    // Find the last non-undone operation
    for (let i = this.operations.length - 1; i >= 0; i--) {
      if (!this.operations[i].undone) {
        this.operations[i].undone = true;
        return this.operations[i];
      }
    }

    return null;
  }

  /**
   * Redo the last undone operation
   * @returns {Object|null} The redone operation or null if nothing to redo
   */
  redo() {
    // Find the first undone operation from the end
    for (let i = this.operations.length - 1; i >= 0; i--) {
      if (this.operations[i].undone) {
        this.operations[i].undone = false;
        return this.operations[i];
      }
    }

    return null;
  }

  /**
   * Get all active (non-undone) operations
   * @returns {Array} List of active operations
   */
  getActiveOperations() {
    return this.operations.filter(op => !op.undone);
  }

  /**
   * Get the full state for new clients
   * @returns {Object} Complete drawing state
   */
  getFullState() {
    return {
      operations: this.operations,
      operationCounter: this.operationCounter
    };
  }

  /**
   * Clear all operations (reset canvas)
   */
  clear() {
    this.operations = [];
  }

  /**
   * Get operations after a specific ID (for incremental sync)
   * @param {number} afterId - Get operations after this ID
   * @returns {Array} Operations after the specified ID
   */
  getOperationsAfter(afterId) {
    return this.operations.filter(op => op.id > afterId);
  }
}

module.exports = DrawingState;
