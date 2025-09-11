/**
 * LDC Via API Client
 * Handles all API communication with the LDC Via server
 */

class LDCViaAPIClient {
    constructor() {
        this.baseUrl = '';
        this.apiKey = '';
        this.isConnected = false;
    }

    /**
     * Configure API connection
     * @param {string} baseUrl - Base URL for the API
     * @param {string} apiKey - API key for authentication
     */
    configure(baseUrl, apiKey) {
        this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
        this.apiKey = apiKey;
        this.isConnected = false;
    }

    /**
     * Test API connection
     * @returns {Promise<boolean>} Connection status
     */
    async testConnection() {
        try {
            const response = await this.makeRequest('/databases', 'GET');
            this.isConnected = true;
            return true;
        } catch (error) {
            this.isConnected = false;
            throw error;
        }
    }

    /**
     * Make HTTP request to API
     * @param {string} endpoint - API endpoint
     * @param {string} method - HTTP method
     * @param {Object} data - Request body data
     * @returns {Promise<Object>} API response
     */
    async makeRequest(endpoint, method = 'GET', data = null) {
        if (!this.baseUrl || !this.apiKey) {
            throw new Error('API not configured. Please set base URL and API key.');
        }

        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'apikey': this.apiKey,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };

        const options = {
            method,
            headers,
            mode: 'cors'
        };

        if (data && (method === 'POST' || method === 'PUT')) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
            }

            // Handle empty responses
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            } else {
                return await response.text();
            }
        } catch (error) {
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Network error: Unable to connect to API. Please check the URL and CORS settings.');
            }
            throw error;
        }
    }

    /**
     * Get list of databases
     * @returns {Promise<Array>} List of database names
     */
    async getDatabases() {
        return await this.makeRequest('/databases');
    }

    /**
     * Get collections in a database
     * @param {string} database - Database name
     * @returns {Promise<Array>} List of collections
     */
    async getCollections(database) {
        return await this.makeRequest(`/collections/${encodeURIComponent(database)}`);
    }

    /**
     * Get documents in a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {number} limit - Number of documents to retrieve
     * @param {number} offset - Offset for pagination
     * @returns {Promise<Object>} Documents response with count and data
     */
    async getDocuments(database, collection, limit = 20, offset = 0) {
        const endpoint = `/collections/${encodeURIComponent(database)}/${encodeURIComponent(collection)}`;
        const params = new URLSearchParams();
        if (limit) params.append('count', limit.toString());
        if (offset) params.append('start', offset.toString());
        
        const url = params.toString() ? `${endpoint}?${params}` : endpoint;
        return await this.makeRequest(url);
    }

    /**
     * Search documents in a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} searchTerm - Search term for full-text search
     * @param {number} limit - Number of documents to retrieve
     * @param {number} offset - Offset for pagination
     * @returns {Promise<Object>} Search results with count and data
     */
    async searchDocuments(database, collection, searchTerm, limit = 20, offset = 0) {
        const endpoint = `/search/${encodeURIComponent(database)}/${encodeURIComponent(collection)}`;
        const params = new URLSearchParams();
        params.append('count', limit.toString());
        params.append('start', offset.toString());
        
        // Build search body according to API documentation
        const searchBody = {};
        
        // If searchTerm is provided, use MongoDB full-text search
        if (searchTerm && searchTerm.trim()) {
            searchBody.fulltext = searchTerm.trim();
        }
        
        const url = `${endpoint}?${params}`;
        
        // Always send POST request with JSON body (even if empty)
        return await this.makeRequest(url, 'POST', searchBody);
    }

    /**
     * Get a specific document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @returns {Promise<Object>} Document data
     */
    async getDocument(database, collection, documentId) {
        const endpoint = `/document/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(documentId)}`;
        return await this.makeRequest(endpoint);
    }

    /**
     * Create a new document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @param {Object} data - Document data
     * @returns {Promise<Object>} Created document
     */
    async createDocument(database, collection, documentId, data) {
        const endpoint = `/document/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(documentId)}`;
        return await this.makeRequest(endpoint, 'PUT', data);
    }

    /**
     * Update an existing document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @param {Object} data - Document data
     * @returns {Promise<Object>} Updated document
     */
    async updateDocument(database, collection, documentId, data) {
        const endpoint = `/document/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(documentId)}`;
        return await this.makeRequest(endpoint, 'POST', data);
    }

    /**
     * Delete a document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @returns {Promise<Object>} Deletion response
     */
    async deleteDocument(database, collection, documentId) {
        const endpoint = `/document/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(documentId)}`;
        return await this.makeRequest(endpoint, 'DELETE');
    }


    /**
     * Get user details
     * @param {string} email - User email (optional, gets current user if not provided)
     * @returns {Promise<Object>} User details
     */
    async getUserDetails(email = null) {
        const endpoint = email ? `/userdetails/${encodeURIComponent(email)}` : '/userdetails';
        return await this.makeRequest(endpoint);
    }

    /**
     * Get metadata for a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @returns {Promise<Object>} Collection metadata
     */
    async getMetadata(database, collection) {
        const endpoint = `/metadata/${encodeURIComponent(database)}/${encodeURIComponent(collection)}`;
        return await this.makeRequest(endpoint);
    }

    /**
     * Update metadata for a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {Object} metadata - Metadata object
     * @returns {Promise<Object>} Updated metadata
     */
    async updateMetadata(database, collection, metadata) {
        const endpoint = `/metadata/${encodeURIComponent(database)}/${encodeURIComponent(collection)}`;
        return await this.makeRequest(endpoint, 'POST', metadata);
    }

    /**
     * Delete a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @returns {Promise<Object>} Deletion response
     */
    async deleteCollection(database, collection) {
        const endpoint = `/collections/${encodeURIComponent(database)}/${encodeURIComponent(collection)}`;
        return await this.makeRequest(endpoint, 'DELETE');
    }

    /**
     * Delete a database
     * @param {string} database - Database name
     * @returns {Promise<Object>} Deletion response
     */
    async deleteDatabase(database) {
        const endpoint = `/databases/${encodeURIComponent(database)}`;
        return await this.makeRequest(endpoint, 'DELETE');
    }

    /**
     * Get field list for a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} field - Field name
     * @returns {Promise<Array>} List of field values
     */
    async getFieldList(database, collection, field) {
        const endpoint = `/list/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(field)}`;
        return await this.makeRequest(endpoint);
    }

    /**
     * Get responses for a document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @returns {Promise<Array>} List of responses
     */
    async getResponses(database, collection, documentId) {
        const endpoint = `/responses/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(documentId)}`;
        return await this.makeRequest(endpoint);
    }
}

// Create global API client instance
window.apiClient = new LDCViaAPIClient();