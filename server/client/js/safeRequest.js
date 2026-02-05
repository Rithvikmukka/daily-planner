// =================== SAFE REQUEST WRAPPER ===================

class SafeRequest {
  constructor(timeout = 8000) {
    this.timeout = timeout;
    this.deviceId = this.getDeviceId();
  }

  getDeviceId() {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("device_id", id);
    }
    return id;
  }

  async fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-Device-ID": this.deviceId,
          ...(options.headers || {})
        }
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  async request(path, options = {}) {
    const url = `/api${path}`;
    const method = (options.method || 'GET').toUpperCase();
    
    // Retry logic for GET requests only
    if (method === 'GET') {
      return this.retryRequest(url, options, 2);
    } else {
      return this.singleRequest(url, options);
    }
  }

  async singleRequest(url, options) {
    try {
      const response = await this.fetchWithTimeout(url, options);
      return await this.handleResponse(response);
    } catch (error) {
      throw this.createError(error, 'REQUEST_FAILED');
    }
  }

  async retryRequest(url, options, maxRetries) {
    let lastError;
    const delays = [500, 1500]; // Exponential backoff

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, options);
        return await this.handleResponse(response);
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          await this.delay(delays[attempt]);
        }
      }
    }

    throw this.createError(lastError, 'RETRY_EXHAUSTED');
  }

  async handleResponse(response) {
    if (!response.ok) {
      const errorText = await response.text();
      throw this.createError(
        new Error(`HTTP ${response.status}: ${errorText}`),
        'HTTP_ERROR',
        response.status
      );
    }
    
    try {
      return await response.json();
    } catch (error) {
      throw this.createError(error, 'JSON_PARSE_ERROR');
    }
  }

  createError(originalError, type, statusCode = null) {
    const error = new Error(originalError.message);
    error.type = type;
    error.statusCode = statusCode;
    error.originalError = originalError;
    return error;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Create singleton instance
const safeRequest = new SafeRequest();

// Export globally for vanilla JS usage
window.safeRequest = safeRequest;
