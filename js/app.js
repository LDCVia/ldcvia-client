/**
 * Main Application Controller
 * Handles application initialization, event binding, and core functionality
 */

class LDCViaApp {
    constructor() {
        this.isInitialized = false;
        this.config = {
            baseUrl: '',
            apiKey: ''
        };
    }

    /**
     * Initialize the application
     */
    async init() {
        if (this.isInitialized) return;

        this.loadConfig();
        this.bindEvents();
        this.updateConnectionStatus();
        
        // Show appropriate screen based on configuration
        if (this.config.baseUrl && this.config.apiKey) {
            await this.testAndConnect();
        } else {
            this.showWelcomeScreen();
        }

        this.isInitialized = true;
    }

    /**
     * Load configuration from localStorage
     */
    loadConfig() {
        const savedConfig = localStorage.getItem('ldcvia-config');
        if (savedConfig) {
            this.config = JSON.parse(savedConfig);
            apiClient.configure(this.config.baseUrl, this.config.apiKey);
        }
    }

    /**
     * Save configuration to localStorage
     */
    saveConfig() {
        localStorage.setItem('ldcvia-config', JSON.stringify(this.config));
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Settings modal
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.showSettings();
        });

        document.getElementById('setupBtn').addEventListener('click', () => {
            this.showSettings();
        });

        // API configuration form
        document.getElementById('apiConfigForm').addEventListener('submit', async (e) => {
            await this.handleConfigSubmit(e);
        });

        document.getElementById('testConnection').addEventListener('click', async () => {
            await this.testConnection();
        });

        // Modal close buttons
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    ui.hideModal(modal.id);
                }
            });
        });

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    ui.hideModal(modal.id);
                }
            });
        });

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                this.navigateToSection(section);
            });
        });

        // Breadcrumb navigation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('breadcrumb-link')) {
                e.preventDefault();
                const href = e.target.getAttribute('href');
                this.handleBreadcrumbClick(href);
            }
        });

        // Refresh buttons
        document.getElementById('refreshDatabases').addEventListener('click', async () => {
            await this.loadDatabases();
        });

        document.getElementById('refreshCollections').addEventListener('click', async () => {
            if (ui.currentDatabase) {
                await ui.loadCollections(ui.currentDatabase);
            }
        });

        document.getElementById('refreshDocuments').addEventListener('click', async () => {
            if (ui.currentDatabase && ui.currentCollection) {
                await ui.loadDocuments(ui.currentDatabase, ui.currentCollection);
            }
        });

        document.getElementById('refreshUser').addEventListener('click', async () => {
            await this.loadUserDetails();
        });

        // Document actions
        document.getElementById('addDocument').addEventListener('click', () => {
            if (ui.currentDatabase && ui.currentCollection) {
                ui.showDocumentEditor(ui.currentDatabase, ui.currentCollection, null);
            }
        });

        // Advanced Search
        document.getElementById('advancedSearch').addEventListener('click', () => {
            if (ui.currentDatabase && ui.currentCollection) {
                this.showAdvancedSearch();
            }
        });

        // Document form submission
        document.getElementById('documentForm').addEventListener('submit', async (e) => {
            await this.handleDocumentSubmit(e);
        });

        document.getElementById('cancelDocument').addEventListener('click', () => {
            ui.hideModal('documentModal');
        });

        // Advanced Search form handling
        document.getElementById('advancedSearchForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.executeAdvancedSearch();
        });

        document.getElementById('validateQuery').addEventListener('click', () => {
            this.validateQuery();
        });

        document.getElementById('cancelAdvancedSearch').addEventListener('click', () => {
            ui.hideModal('advancedSearchModal');
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape key closes modals
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(modal => {
                    if (modal.style.display === 'block') {
                        ui.hideModal(modal.id);
                    }
                });
            }
        });
    }

    /**
     * Show settings modal with current configuration
     */
    showSettings() {
        document.getElementById('apiBaseUrl').value = this.config.baseUrl;
        document.getElementById('apiKey').value = this.config.apiKey;
        ui.showModal('settingsModal');
    }

    /**
     * Handle configuration form submission
     * @param {Event} e - Form submit event
     */
    async handleConfigSubmit(e) {
        e.preventDefault();
        
        const baseUrl = document.getElementById('apiBaseUrl').value.trim();
        const apiKey = document.getElementById('apiKey').value.trim();

        if (!baseUrl || !apiKey) {
            alert('Please provide both base URL and API key');
            return;
        }

        ui.showLoading('Saving configuration...');

        try {
            // Configure API client
            apiClient.configure(baseUrl, apiKey);
            
            // Test connection
            await apiClient.testConnection();
            
            // Save configuration
            this.config.baseUrl = baseUrl;
            this.config.apiKey = apiKey;
            this.saveConfig();
            
            // Update UI
            this.updateConnectionStatus(true);
            ui.hideModal('settingsModal');
            
            // Load initial data
            await this.loadInitialData();
            
        } catch (error) {
            console.error('Configuration error:', error);
            alert(`Configuration failed: ${error.message}`);
            this.updateConnectionStatus(false);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Test API connection
     */
    async testConnection() {
        const baseUrl = document.getElementById('apiBaseUrl').value.trim();
        const apiKey = document.getElementById('apiKey').value.trim();

        if (!baseUrl || !apiKey) {
            alert('Please provide both base URL and API key');
            return;
        }

        ui.showLoading('Testing connection...');

        try {
            // Temporarily configure API client for testing
            const originalConfig = { baseUrl: apiClient.baseUrl, apiKey: apiClient.apiKey };
            apiClient.configure(baseUrl, apiKey);
            
            await apiClient.testConnection();
            alert('Connection successful!');
            
        } catch (error) {
            console.error('Connection test failed:', error);
            alert(`Connection failed: ${error.message}`);
            
            // Restore original configuration
            apiClient.configure(originalConfig.baseUrl, originalConfig.apiKey);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Test and connect with saved configuration
     */
    async testAndConnect() {
        if (!this.config.baseUrl || !this.config.apiKey) {
            this.showWelcomeScreen();
            return;
        }

        ui.showLoading('Connecting to API...');

        try {
            await apiClient.testConnection();
            this.updateConnectionStatus(true);
            await this.loadInitialData();
        } catch (error) {
            console.error('Connection failed:', error);
            this.updateConnectionStatus(false);
            this.showWelcomeScreen();
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Update connection status indicator
     * @param {boolean} connected - Connection status
     */
    updateConnectionStatus(connected = apiClient.isConnected) {
        const statusElement = document.getElementById('connectionStatus');
        
        if (connected) {
            statusElement.className = 'connection-status connected';
            statusElement.innerHTML = '<i class="fas fa-circle"></i> Connected';
        } else {
            statusElement.className = 'connection-status disconnected';
            statusElement.innerHTML = '<i class="fas fa-circle"></i> Disconnected';
        }
    }

    /**
     * Show welcome screen
     */
    showWelcomeScreen() {
        document.getElementById('welcomeScreen').style.display = 'flex';
        document.getElementById('mainInterface').style.display = 'none';
    }

    /**
     * Show main interface
     */
    showMainInterface() {
        document.getElementById('welcomeScreen').style.display = 'none';
        document.getElementById('mainInterface').style.display = 'grid';
    }

    /**
     * Load initial data after successful connection
     */
    async loadInitialData() {
        this.showMainInterface();
        await this.loadDatabases();
    }

    /**
     * Navigate to a specific section
     * @param {string} section - Section name
     */
    async navigateToSection(section) {
        ui.switchSection(section);
        
        switch (section) {
            case 'databases':
                await this.loadDatabases();
                break;
            case 'user':
                await this.loadUserDetails();
                break;
            case 'loadtest':
                // Initialize load testing if not already done
                if (!this.loadTestInitialized) {
                    ui.initializeLoadTesting();
                    this.loadTestInitialized = true;
                }
                break;
        }
    }

    /**
     * Handle breadcrumb navigation
     * @param {string} href - Navigation target
     */
    handleBreadcrumbClick(href) {
        switch (href) {
            case '#databases':
                ui.switchSection('databases');
                break;
            case '#collections':
                if (ui.currentDatabase) {
                    ui.switchSection('collections');
                }
                break;
        }
    }

    /**
     * Load databases list
     */
    async loadDatabases() {
        if (!apiClient.isConnected) {
            ui.switchSection('databases');
            return;
        }

        ui.showLoading('Loading databases...');
        
        try {
            const databases = await apiClient.getDatabases();
            console.log('API returned databases:', databases); // Debug logging
            ui.renderDatabases(databases);
            ui.switchSection('databases');
        } catch (error) {
            console.error('Error loading databases:', error);
            const container = document.getElementById('databasesList');
            ui.showError(error.message, container);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Load user details
     */
    async loadUserDetails() {
        if (!apiClient.isConnected) {
            return;
        }

        ui.showLoading('Loading user details...');
        
        try {
            const user = await apiClient.getUserDetails();
            ui.renderUserDetails(user);
        } catch (error) {
            console.error('Error loading user details:', error);
            const container = document.getElementById('userDetails');
            ui.showError(error.message, container);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Handle document form submission
     * @param {Event} e - Form submit event
     */
    async handleDocumentSubmit(e) {
        e.preventDefault();
        
        const modal = document.getElementById('documentModal');
        const database = modal.getAttribute('data-database');
        const collection = modal.getAttribute('data-collection');
        const documentId = modal.getAttribute('data-document-id');
        const isNew = modal.getAttribute('data-is-new') === 'true';

        // Collect form data
        const formData = this.collectDocumentFormData();
        
        if (!formData.__form) {
            alert('Form field is required');
            return;
        }

        ui.showLoading(isNew ? 'Creating document...' : 'Updating document...');

        try {
            const finalDocumentId = isNew ? document.getElementById('docId').value : documentId;
            
            if (isNew) {
                await apiClient.createDocument(database, collection, finalDocumentId, formData);
            } else {
                await apiClient.updateDocument(database, collection, finalDocumentId, formData);
            }

            ui.hideModal('documentModal');
            ui.showSuccess(`Document ${isNew ? 'created' : 'updated'} successfully`, 
                          document.getElementById('documentsList'));
            
            // Reload documents list
            await ui.loadDocuments(database, collection);
            
        } catch (error) {
            console.error('Error saving document:', error);
            alert(`Error saving document: ${error.message}`);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Collect data from document form
     * @returns {Object} Document data
     */
    collectDocumentFormData() {
        const data = {};
        
        // Get form field
        const formField = document.getElementById('docForm');
        if (formField) {
            data.__form = formField.value;
        }

        // Get all field inputs
        const fieldInputs = document.querySelectorAll('#documentFields [data-field]');
        fieldInputs.forEach(input => {
            const fieldName = input.getAttribute('data-field');
            let value = input.value;
            
            // Handle different input types
            if (input.type === 'checkbox') {
                value = input.checked;
            } else if (input.type === 'number') {
                value = parseFloat(value) || 0;
            }
            
            data[fieldName] = value;
        });

        // Get custom fields
        const customFields = document.querySelectorAll('.custom-field');
        customFields.forEach(fieldGroup => {
            const nameInput = fieldGroup.querySelector('.field-name');
            const valueInput = fieldGroup.querySelector('.field-value');
            
            if (nameInput && valueInput && nameInput.value.trim()) {
                data[nameInput.value.trim()] = valueInput.value;
            }
        });

        return data;
    }

    /**
     * Show advanced search modal
     */
    showAdvancedSearch() {
        // Preserve the last query if it exists
        if (!this.lastAdvancedQuery) {
            document.getElementById('mongoQuery').value = '';
            document.getElementById('searchLimit').value = '20';
        }
        document.getElementById('queryError').style.display = 'none';
        ui.showModal('advancedSearchModal');
    }

    /**
     * Validate JSON query
     */
    validateQuery() {
        const queryText = document.getElementById('mongoQuery').value.trim();
        const errorDiv = document.getElementById('queryError');
        
        if (!queryText) {
            errorDiv.textContent = 'Query cannot be empty';
            errorDiv.style.display = 'block';
            return false;
        }
        
        try {
            JSON.parse(queryText);
            errorDiv.style.display = 'none';
            return true;
        } catch (e) {
            errorDiv.textContent = 'Invalid JSON: ' + e.message;
            errorDiv.style.display = 'block';
            return false;
        }
    }

    /**
     * Execute advanced search
     */
    async executeAdvancedSearch() {
        if (!this.validateQuery()) {
            return;
        }
        
        const queryText = document.getElementById('mongoQuery').value.trim();
        const limit = parseInt(document.getElementById('searchLimit').value) || 20;
        
        ui.showLoading('Executing search...');
        
        try {
            const query = JSON.parse(queryText);
            
            // Save the query for next time
            this.lastAdvancedQuery = queryText;
            this.lastAdvancedLimit = limit;
            
            const results = await apiClient.advancedSearch(
                ui.currentDatabase,
                ui.currentCollection,
                query,
                limit,
                0
            );
            
            ui.hideModal('advancedSearchModal');
            
            // Display results in the documents list
            ui.renderDocuments(results, ui.currentDatabase, ui.currentCollection);
            
            // Show search indicator below the header instead of inside it
            const documentsSection = document.querySelector('#documents');
            const headerElement = documentsSection.querySelector('.section-header');
            
            // Remove existing indicator if present
            const existing = documentsSection.querySelector('.search-indicator');
            if (existing) existing.remove();
            
            // Create indicator and insert it after the header
            const searchIndicator = document.createElement('div');
            searchIndicator.className = 'search-indicator';
            searchIndicator.innerHTML = `
                <div class="indicator-content">
                    <i class="fas fa-filter"></i> 
                    <span>Filtered by advanced search (${results.count || 0} results)</span>
                </div>
                <button class="btn btn-sm btn-secondary" onclick="app.clearAdvancedSearch()">
                    <i class="fas fa-times"></i> Clear Filter
                </button>
            `;
            
            // Insert after header, before documentsList
            headerElement.insertAdjacentElement('afterend', searchIndicator);
            
        } catch (error) {
            console.error('Advanced search error:', error);
            alert(`Search failed: ${error.message}`);
        } finally {
            ui.hideLoading();
        }
    }
    
    /**
     * Clear advanced search and reload normal documents
     */
    clearAdvancedSearch() {
        // Clear saved query
        this.lastAdvancedQuery = null;
        this.lastAdvancedLimit = null;
        document.getElementById('mongoQuery').value = '';
        document.getElementById('searchLimit').value = '20';
        
        // Remove indicator
        const indicator = document.querySelector('#documents .search-indicator');
        if (indicator) indicator.remove();
        
        // Reload normal documents
        ui.loadDocuments(ui.currentDatabase, ui.currentCollection);
    }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    window.app = new LDCViaApp();
    await app.init();
});

// Handle page refresh/close
window.addEventListener('beforeunload', () => {
    if (window.app) {
        app.saveConfig();
    }
});