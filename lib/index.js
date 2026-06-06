const crypto = require('crypto');

/**
 * Kinetics SDK
 * Enterprise-grade Node.js client library for api.armesbilisim.com API Gateway
 */
class Kinetics {
  #apiKey;
  #apiSecret;
  #baseUrl;

  /**
   * Initializes the Kinetics SDK instance.
   * @param {Object} options - Configuration options
   * @param {string} options.apiKey - Your API Key
   * @param {string} options.apiSecret - Your API Secret
   * @param {string} [options.baseUrl] - Optional custom API Gateway URL (defaults to https://api.armesbilisim.com)
   */
  constructor({ apiKey, apiSecret, baseUrl } = {}) {
    if (!apiKey) {
      throw new Error('Kinetics SDK Error: apiKey parameter is required.');
    }
    if (!apiSecret) {
      throw new Error('Kinetics SDK Error: apiSecret parameter is required.');
    }

    this.#apiKey = apiKey;
    this.#apiSecret = apiSecret;
    // Standardize URL by removing trailing slash if present
    this.#baseUrl = (baseUrl || 'https://api.armesbilisim.com').replace(/\/$/, '');
  }

  /**
   * Generates HMAC-SHA256 signature for the request.
   * Format: HMAC-SHA256(timestamp + apiKey, apiSecret) -> hex digest
   * @param {number|string} timestamp - Current Unix timestamp
   * @returns {string} Hex encoded signature
   */
  #generateSignature(timestamp) {
    const message = timestamp.toString() + this.#apiKey;
    return crypto
      .createHmac('sha256', this.#apiSecret)
      .update(message)
      .digest('hex');
  }

  /**
   * Internal request sender wrapper with auto signature & timestamp injection
   * @param {string} path - Request endpoint path (e.g. '/apis/v1/foods/search')
   * @param {Object} queryParams - Query parameters
   * @returns {Promise<any>} Response JSON data
   */
  async #request(path, queryParams = {}) {
    // 1. Construct URL with query parameters
    const url = new URL(this.#baseUrl + path);
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value.toString());
      }
    }

    // 2. Generate Security Headers
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = this.#generateSignature(timestamp);

    const headers = {
      'Accept': 'application/json',
      'X-Api-Key': this.#apiKey,
      'X-Timestamp': timestamp,
      'X-Sign': signature
    };

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: headers
      });

      let responseData;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }

      if (!response.ok) {
        // Build detailed, context-aware API errors
        const errorMsg = responseData?.message || responseData?.error || response.statusText || 'API Request Failed';
        const error = new Error(`Kinetics SDK API Error [${response.status}]: ${errorMsg}`);
        error.status = response.status;
        error.response = responseData;
        throw error;
      }

      return responseData;
    } catch (error) {
      // Retain custom SDK/API error details, wrap network/fetch errors
      if (error.status) {
        throw error;
      }
      throw new Error(`Kinetics SDK Connection Error: ${error.message}`);
    }
  }

  /**
   * Searches for foods matching the query.
   * @param {string} query - The food query term
   * @returns {Promise<Array<Object>>} List of food objects
   */
  async searchFood(query) {
    if (!query || typeof query !== 'string' || query.trim() === '') {
      throw new Error('Kinetics SDK Error: Query parameter must be a non-empty string.');
    }
    return this.#request('/apis/v1/foods/search', { q: query.trim() });
  }

  /**
   * Searches for exercises matching the query.
   * @param {string} query - The exercise query term
   * @returns {Promise<Array<Object>>} List of exercise objects (including GIF URLs)
   */
  async searchExercise(query) {
    if (!query || typeof query !== 'string' || query.trim() === '') {
      throw new Error('Kinetics SDK Error: Query parameter must be a non-empty string.');
    }
    return this.#request('/apis/v1/exercises/search', { q: query.trim() });
  }
}

module.exports = Kinetics;
