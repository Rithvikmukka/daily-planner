// =================== CONNECTION STATE MANAGER ===================

class ConnectionManager {
  constructor(safeRequest) {
    this.safeRequest = safeRequest;
    this.state = 'DISCONNECTED';
    this.healthCheckInterval = null;
    this.listeners = {
      onConnect: [],
      onDisconnect: [],
      onReconnect: []
    };
  }

  // Connection states
  STATES = {
    CONNECTED: 'CONNECTED',
    DISCONNECTED: 'DISCONNECTED',
    RECONNECTING: 'RECONNECTING'
  };

  // Event management
  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  off(event, callback) {
    if (this.listeners[event]) {
      const index = this.listeners[event].indexOf(callback);
      if (index > -1) {
        this.listeners[event].splice(index, 1);
      }
    }
  }

  emit(event, data = {}) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  // State management
  setState(newState) {
    const oldState = this.state;
    this.state = newState;
    
    console.log(`Connection state: ${oldState} → ${newState}`);
    
    if (oldState !== newState) {
      if (newState === this.STATES.CONNECTED) {
        if (oldState === this.STATES.DISCONNECTED) {
          this.emit('onConnect');
        } else if (oldState === this.STATES.RECONNECTING) {
          this.emit('onReconnect');
        }
      } else if (newState === this.STATES.DISCONNECTED) {
        this.emit('onDisconnect');
      }
    }
  }

  // Health check
  async performHealthCheck() {
    try {
      await this.safeRequest.request('/projects');
      this.setState(this.STATES.CONNECTED);
      return true;
    } catch (error) {
      this.setState(this.STATES.DISCONNECTED);
      return false;
    }
  }

  // Start health monitoring
  startHealthChecks(intervalMs = 20000) {
    // Stop any existing health checks
    this.stopHealthChecks();
    
    // Initial health check
    this.performHealthCheck();
    
    // Set up periodic health checks
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, intervalMs);
  }

  // Stop health monitoring
  stopHealthChecks() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  // Manual connection check
  async checkConnection() {
    return await this.performHealthCheck();
  }

  // Get current state
  getState() {
    return this.state;
  }

  isConnected() {
    return this.state === this.STATES.CONNECTED;
  }

  isDisconnected() {
    return this.state === this.STATES.DISCONNECTED;
  }

  isReconnecting() {
    return this.state === this.STATES.RECONNECTING;
  }
}

let connectionManager = null;

function initConnectionManager(safeRequestInstance) {
  if (!connectionManager) {
    connectionManager = new ConnectionManager(safeRequestInstance);
  }
  return connectionManager;
}

// Export initializer globally
window.initConnectionManager = initConnectionManager;
