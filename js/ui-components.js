/**
 * UI Components and Utilities
 * Handles UI interactions, modal management, and component rendering
 */

class UIComponents {
    constructor() {
        this.currentDatabase = null;
        this.currentCollection = null;
        this.currentSection = 'databases';
        this.loadingOverlay = document.getElementById('loadingOverlay');
    }

    /**
     * Show loading overlay
     * @param {string} message - Loading message
     */
    showLoading(message = 'Loading...') {
        this.loadingOverlay.style.display = 'flex';
        const messageElement = this.loadingOverlay.querySelector('p');
        if (messageElement) {
            messageElement.textContent = message;
        }
    }

    /**
     * Hide loading overlay
     */
    hideLoading() {
        this.loadingOverlay.style.display = 'none';
    }

    /**
     * Show error message
     * @param {string} message - Error message
     * @param {HTMLElement} container - Container element
     */
    showError(message, container) {
        container.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>Error:</strong> ${message}
            </div>
        `;
    }

    /**
     * Show success message
     * @param {string} message - Success message
     * @param {HTMLElement} container - Container element
     */
    showSuccess(message, container) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            ${message}
        `;
        container.insertBefore(successDiv, container.firstChild);
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 3000);
    }

    /**
     * Show modal
     * @param {string} modalId - Modal element ID
     */
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    }

    /**
     * Hide modal
     * @param {string} modalId - Modal element ID
     */
    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    /**
     * Switch to a different section
     * @param {string} sectionId - Section ID to show
     */
    switchSection(sectionId) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        this.currentSection = sectionId;
    }

    /**
     * Render databases list
     * @param {Array} databases - List of database names or objects
     */
    renderDatabases(databases) {
        const container = document.getElementById('databasesList');
        
        if (!databases || databases.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <h3><i class="fas fa-info-circle"></i> No Databases</h3>
                    <p>No databases found or you don't have access to any databases.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = databases.map(database => {
            // Handle both string and object formats
            // API returns objects with 'name' and 'title' properties
            const dbName = typeof database === 'string' ? database : (database.name || database.dbname || database._id || 'Unknown');
            const dbTitle = typeof database === 'object' ? (database.title || dbName) : dbName;
            const dbDescription = typeof database === 'object' ? (database.description || 'Click to browse collections') : 'Click to browse collections';
            
            // Escape the database name for JavaScript string
            const escapedDbName = dbName.replace(/'/g, "\\'").replace(/"/g, '\\"');
            
            return `
                <div class="card" onclick="ui.loadCollections('${escapedDbName}')">
                    <h3><i class="fas fa-database"></i> ${this.escapeHtml(dbTitle)}</h3>
                    <p>${this.escapeHtml(dbDescription)}</p>
                </div>
            `;
        }).join('');
    }

    /**
     * Render collections list
     * @param {Array} collections - List of collections
     * @param {string} database - Database name
     */
    renderCollections(collections, database) {
        const container = document.getElementById('collectionsList');
        
        // Update breadcrumb
        document.getElementById('currentDatabase').textContent = database;

        if (!collections || collections.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <h3><i class="fas fa-info-circle"></i> No Collections</h3>
                    <p>No collections found in this database.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = collections.map(collection => {
            // Handle both string and object formats
            // API returns objects with 'collection' property for the name
            const collectionName = typeof collection === 'string' ? 
                collection : 
                (collection.collection || collection.name || collection._id || 'Unknown');
            const collectionTitle = typeof collection === 'object' ? 
                (collection.title || collectionName) : 
                collectionName;
            const collectionCount = typeof collection === 'object' && collection.count !== undefined ? 
                `${collection.count} document${collection.count !== 1 ? 's' : ''}` : 
                'Click to browse documents';
            
            return `
                <div class="card" onclick="ui.loadDocuments('${this.escapeHtml(database)}', '${this.escapeHtml(collectionName)}')">
                    <h3><i class="fas fa-table"></i> ${this.escapeHtml(collectionTitle)}</h3>
                    <p>${this.escapeHtml(collectionCount)}</p>
                </div>
            `;
        }).join('');

        this.switchSection('collections');
    }

    /**
     * Render documents list with pagination
     * @param {Object} response - Documents response with count and data
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {number} limit - Number of documents per page
     * @param {number} offset - Starting offset for pagination
     */
    renderDocuments(response, database, collection, limit = 20, offset = 0) {
        const container = document.getElementById('documentsList');
        
        // Store current context for search
        this.currentDatabase = database;
        this.currentCollection = collection;
        
        // Update breadcrumb
        document.getElementById('parentDatabase').textContent = database;
        document.getElementById('currentCollection').textContent = collection;

        if (!response.data || response.data.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <h3><i class="fas fa-info-circle"></i> No Documents</h3>
                    <p>No documents found in this collection.</p>
                    <button class="btn btn-primary" onclick="ui.showDocumentEditor('${database}', '${collection}', null)">
                        <i class="fas fa-plus"></i> Add First Document
                    </button>
                </div>
            `;
            return;
        }

        const documents = response.data;
        const currentPage = Math.floor(offset / limit) + 1;
        const totalPages = Math.ceil(response.count / limit);
        const startRecord = offset + 1;
        const endRecord = Math.min(offset + documents.length, response.count);

        container.innerHTML = `
            <div class="documents-header">
                <div class="documents-header-top">
                    <div class="collection-title">
                        <h3><i class="fas fa-folder-open"></i> ${collection}</h3>
                        <span class="collection-badge">${response.count} docs</span>
                    </div>
                    <div class="documents-actions">
                        <div class="search-input-wrapper">
                            <i class="fas fa-search search-icon"></i>
                            <input type="text" 
                                   id="documentSearchInput" 
                                   class="search-input" 
                                   placeholder="Search documents..." 
                                   onkeyup="ui.handleDocumentSearch(event)"
                                   oninput="ui.handleDocumentSearch(event)">
                            <button class="search-clear-btn" 
                                    id="searchClearBtn" 
                                    onclick="ui.clearDocumentSearch()" 
                                    style="display: none;">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="documents-header-bottom">
                    <div class="documents-info-redesigned">
                        <div class="info-item">
                            <i class="fas fa-file-alt"></i>
                            <span>Showing ${startRecord}-${endRecord} of ${response.count} documents</span>
                        </div>
                        ${totalPages > 1 ? `
                        <div class="info-item">
                            <i class="fas fa-layers"></i>
                            <span>Page ${currentPage} of ${totalPages}</span>
                        </div>
                        ` : ''}
                    </div>
                    ${totalPages > 1 ? `
                    <div class="pagination-controls-redesigned">
                        <button class="btn btn-secondary ${currentPage === 1 ? 'disabled' : ''}" 
                                onclick="ui.loadDocuments('${database}', '${collection}', ${limit}, ${Math.max(0, offset - limit)})"
                                ${currentPage === 1 ? 'disabled' : ''}>
                            <i class="fas fa-chevron-left"></i>
                        </button>
                        <div class="page-indicator">${currentPage} / ${totalPages}</div>
                        <button class="btn btn-secondary ${currentPage === totalPages ? 'disabled' : ''}" 
                                onclick="ui.loadDocuments('${database}', '${collection}', ${limit}, ${offset + limit})"
                                ${currentPage === totalPages ? 'disabled' : ''}>
                            <i class="fas fa-chevron-right"></i>
                        </button>
                    </div>
                    ` : ''}
                </div>
            </div>
            <div class="documents-grid">
                ${documents.map(doc => {
                    const docId = doc.__unid || doc._id || 'Unknown';
                    const form = doc.__form || 'Document';
                    const preview = this.getDocumentPreview(doc);
                    
                    return `
                        <div class="card document-card" onclick="ui.showDocumentViewer('${database}', '${collection}', '${docId}')">
                            <div class="document-header">
                                <h3><i class="fas fa-file-alt"></i> ${this.escapeHtml(docId)}</h3>
                                <div class="document-actions" onclick="event.stopPropagation()">
                                    <button class="btn btn-secondary btn-sm" onclick="ui.showDocumentEditor('${database}', '${collection}', '${docId}')">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-danger btn-sm" onclick="ui.deleteDocument('${database}', '${collection}', '${docId}')">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                    <button class="btn btn-primary btn-sm" onclick="ui.showResponseHierarchy('${database}', '${collection}', '${docId}')">
                                        <i class="fas fa-sitemap"></i>
                                    </button>
                                </div>
                            </div>
                            <p class="document-form">Form: ${this.escapeHtml(form)}</p>
                            <div class="document-preview">${preview}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        this.switchSection('documents');
    }

    /**
     * Render user details
     * @param {Object} user - User details object
     */
    renderUserDetails(user) {
        const container = document.getElementById('userDetails');
        
        container.innerHTML = `
            <div class="user-info">
                <div class="info-group">
                    <h4>Basic Information</h4>
                    <p><strong>Email:</strong> ${this.escapeHtml(user.email || 'N/A')}</p>
                    <p><strong>Name:</strong> ${this.escapeHtml(user.displayName || user.name || 'N/A')}</p>
                    <p><strong>API Key:</strong> ${user.apikey ? '••••••••' : 'N/A'}</p>
                </div>
                <div class="info-group">
                    <h4>Account Details</h4>
                    <p><strong>Organization:</strong> ${this.escapeHtml(user.organisation || 'N/A')}</p>
                    <p><strong>Role:</strong> ${this.escapeHtml(user.role || 'User')}</p>
                    <p><strong>Status:</strong> ${user.active ? 'Active' : 'Inactive'}</p>
                </div>
                ${user.permissions ? `
                <div class="info-group">
                    <h4>Permissions</h4>
                    <p><strong>Admin:</strong> ${user.permissions.admin ? 'Yes' : 'No'}</p>
                    <p><strong>Super User:</strong> ${user.permissions.superuser ? 'Yes' : 'No'}</p>
                </div>
                ` : ''}
                ${user.lastLogin ? `
                <div class="info-group">
                    <h4>Activity</h4>
                    <p><strong>Last Login:</strong> ${new Date(user.lastLogin).toLocaleString()}</p>
                </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * Generate document preview
     * @param {Object} doc - Document object
     * @returns {string} HTML preview
     */
    getDocumentPreview(doc) {
        const excludeFields = ['__unid', '_id', '__form', '__created', '__modified'];
        const fields = Object.keys(doc).filter(key => !excludeFields.includes(key));
        
        if (fields.length === 0) {
            return '<p class="text-muted">No additional fields</p>';
        }

        const preview = fields.slice(0, 3).map(field => {
            const value = doc[field];
            const displayValue = typeof value === 'object' ? '[Object]' : String(value).substring(0, 50);
            return `<p><strong>${this.escapeHtml(field)}:</strong> ${this.escapeHtml(displayValue)}</p>`;
        }).join('');

        const remaining = fields.length - 3;
        const moreText = remaining > 0 ? `<p class="text-muted">...and ${remaining} more fields</p>` : '';

        return `<div class="document-fields">${preview}${moreText}</div>`;
    }

    /**
     * Show document editor modal
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID (null for new document)
     */
    async showDocumentEditor(database, collection, documentId) {
        this.showLoading('Loading document...');
        
        try {
            let documentData = {};
            const isNew = !documentId;
            
            if (!isNew) {
                documentData = await apiClient.getDocument(database, collection, documentId);
            }

            // Get collection metadata for form fields
            let metadata = null;
            try {
                metadata = await apiClient.getMetadata(database, collection);
            } catch (error) {
                console.warn('Could not load metadata:', error);
            }

            this.renderDocumentEditor(documentData, database, collection, documentId, isNew, metadata);
            this.showModal('documentModal');
            
        } catch (error) {
            console.error('Error loading document:', error);
            alert(`Error loading document: ${error.message}`);
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Render document editor form
     * @param {Object} documentData - Document data
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     * @param {boolean} isNew - Whether this is a new document
     * @param {Object} metadata - Collection metadata
     */
    renderDocumentEditor(documentData, database, collection, documentId, isNew, metadata) {
        const modal = document.getElementById('documentModal');
        const title = modal.querySelector('#documentModalTitle');
        const fieldsContainer = modal.querySelector('#documentFields');
        
        title.textContent = isNew ? 'Create Document' : `Edit Document: ${documentId}`;
        
        // Ensure documentData is an object
        documentData = documentData || {};
        
        // Generate a default ID for new documents
        const defaultId = isNew ? `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : documentId;
        
        // Start with basic fields
        let fields = `
            <div class="form-group">
                <label for="docId">Document ID:</label>
                <input type="text" id="docId" value="${this.escapeHtml(defaultId || '')}" ${isNew ? '' : 'readonly'} required>
                ${isNew ? '<small class="help-text">You can change this ID or use the auto-generated one</small>' : ''}
            </div>
            <div class="form-group">
                <label for="docForm">Form:</label>
                <input type="text" id="docForm" value="${this.escapeHtml((documentData.__form || collection) || '')}" required>
                <small class="help-text">The form type for this document</small>
            </div>
        `;

        // Add fields from metadata if available
        if (metadata && metadata.fields) {
            // Sort metadata fields alphabetically
            const sortedMetadataFields = [...metadata.fields].sort((a, b) => 
                a.fieldname.toLowerCase().localeCompare(b.fieldname.toLowerCase())
            );
            
            sortedMetadataFields.forEach(field => {
                const value = documentData[field.fieldname] || '';
                fields += this.renderFormField(field, value);
            });
        } else {
            // Add existing document fields in alphabetical order
            const sortedFields = this.getSortedDocumentFields(documentData);
            
            sortedFields.forEach(key => {
                const value = documentData[key];
                // Handle different value types
                const displayValue = value !== null && value !== undefined ? String(value) : '';
                fields += `
                    <div class="form-group">
                        <label for="field_${key}">${this.escapeHtml(key)}:</label>
                        <input type="text" id="field_${key}" value="${this.escapeHtml(displayValue)}" data-field="${key}">
                    </div>
                `;
            });
        }

        // Add button to add custom fields
        fields += `
            <div class="form-group">
                <button type="button" class="btn btn-secondary" onclick="ui.addCustomField()">
                    <i class="fas fa-plus"></i> Add Field
                </button>
            </div>
        `;

        fieldsContainer.innerHTML = fields;

        // Store context data
        modal.setAttribute('data-database', database);
        modal.setAttribute('data-collection', collection);
        modal.setAttribute('data-document-id', documentId || '');
        modal.setAttribute('data-is-new', isNew.toString());
    }

    /**
     * Render form field based on metadata
     * @param {Object} field - Field metadata
     * @param {*} value - Current field value
     * @returns {string} HTML for form field
     */
    renderFormField(field, value) {
        const fieldId = `field_${field.fieldname}`;
        let input;

        switch (field.fieldtype) {
            case 'text':
            case 'string':
                input = `<input type="text" id="${fieldId}" value="${this.escapeHtml(String(value))}" data-field="${field.fieldname}">`;
                break;
            case 'number':
                input = `<input type="number" id="${fieldId}" value="${this.escapeHtml(String(value))}" data-field="${field.fieldname}">`;
                break;
            case 'date':
                const dateValue = value ? new Date(value).toISOString().split('T')[0] : '';
                input = `<input type="date" id="${fieldId}" value="${dateValue}" data-field="${field.fieldname}">`;
                break;
            case 'textarea':
                input = `<textarea id="${fieldId}" rows="3" data-field="${field.fieldname}">${this.escapeHtml(String(value))}</textarea>`;
                break;
            case 'boolean':
                const checked = value ? 'checked' : '';
                input = `<input type="checkbox" id="${fieldId}" ${checked} data-field="${field.fieldname}">`;
                break;
            default:
                input = `<input type="text" id="${fieldId}" value="${this.escapeHtml(String(value))}" data-field="${field.fieldname}">`;
        }

        return `
            <div class="form-group">
                <label for="${fieldId}">${this.escapeHtml(field.fieldlabel || field.fieldname)}:</label>
                ${input}
                ${field.fieldhelptext ? `<small class="help-text">${this.escapeHtml(field.fieldhelptext)}</small>` : ''}
            </div>
        `;
    }

    /**
     * Add custom field to document editor
     */
    addCustomField() {
        const fieldsContainer = document.getElementById('documentFields');
        const fieldId = `custom_${Date.now()}`;
        
        const fieldHtml = `
            <div class="form-group custom-field">
                <div style="display: grid; grid-template-columns: 1fr 2fr auto; gap: 0.5rem; align-items: end;">
                    <div>
                        <label>Field Name:</label>
                        <input type="text" class="field-name" placeholder="Field name" required>
                    </div>
                    <div>
                        <label>Field Value:</label>
                        <input type="text" class="field-value" placeholder="Field value">
                    </div>
                    <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.parentElement.remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
        
        // Insert before the "Add Field" button
        const addButton = fieldsContainer.querySelector('button[onclick="ui.addCustomField()"]').parentElement;
        addButton.insertAdjacentHTML('beforebegin', fieldHtml);
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped HTML
     */
    escapeHtml(text) {
        if (text === null || text === undefined) {
            return '';
        }
        const div = document.createElement('div');
        div.textContent = String(text);
        return div.innerHTML;
    }

    /**
     * Load collections for a database
     * @param {string} database - Database name
     */
    async loadCollections(database) {
        this.showLoading('Loading collections...');
        this.currentDatabase = database;
        
        try {
            console.log('Loading collections for database:', database); // Debug logging
            console.log('API URL will be:', `/collections/${encodeURIComponent(database)}`); // Debug API URL
            const collections = await apiClient.getCollections(database);
            console.log('API returned collections:', collections); // Debug logging
            this.renderCollections(collections, database);
        } catch (error) {
            console.error('Error loading collections:', error);
            console.error('Failed database name:', database);
            const container = document.getElementById('collectionsList');
            this.showError(error.message, container);
            this.switchSection('collections'); // Still switch to show the error
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Load documents for a collection with pagination
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {number} limit - Number of documents per page (default: 20)
     * @param {number} offset - Starting offset for pagination (default: 0)
     */
    async loadDocuments(database, collection, limit = 20, offset = 0) {
        this.showLoading('Loading documents...');
        this.currentDatabase = database;
        this.currentCollection = collection;
        this.currentLimit = limit;
        this.currentOffset = offset;
        
        try {
            const documents = await apiClient.getDocuments(database, collection, limit, offset);
            this.renderDocuments(documents, database, collection, limit, offset);
        } catch (error) {
            console.error('Error loading documents:', error);
            const container = document.getElementById('documentsList');
            this.showError(error.message, container);
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Delete a document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     */
    async deleteDocument(database, collection, documentId) {
        if (!confirm(`Are you sure you want to delete document "${documentId}"?`)) {
            return;
        }

        this.showLoading('Deleting document...');
        
        try {
            await apiClient.deleteDocument(database, collection, documentId);
            // Reload documents list
            await this.loadDocuments(database, collection);
        } catch (error) {
            console.error('Error deleting document:', error);
            alert(`Error deleting document: ${error.message}`);
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Handle document search input
     * @param {Event} event - Input event
     */
    handleDocumentSearch(event) {
        const searchTerm = event.target.value;
        const clearBtn = document.getElementById('searchClearBtn');
        
        // Store current database and collection for search
        const database = this.currentDatabase;
        const collection = this.currentCollection;
        
        if (!database || !collection) {
            console.error('No database or collection selected for search');
            return;
        }
        
        // Show/hide clear button
        if (searchTerm.length > 0) {
            clearBtn.style.display = 'inline-flex';
        } else {
            clearBtn.style.display = 'none';
        }
        
        // Debounce search for better performance
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(async () => {
            await this.performServerSearch(database, collection, searchTerm);
        }, 300);
    }

    /**
     * Clear document search
     */
    async clearDocumentSearch() {
        const searchInput = document.getElementById('documentSearchInput');
        const clearBtn = document.getElementById('searchClearBtn');
        
        searchInput.value = '';
        clearBtn.style.display = 'none';
        
        // Reload original documents
        const database = this.currentDatabase;
        const collection = this.currentCollection;
        
        if (database && collection) {
            await this.performServerSearch(database, collection, '');
        }
    }

    /**
     * Perform server-side search
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} searchTerm - Search term
     */
    async performServerSearch(database, collection, searchTerm) {
        this.showLoading('Searching documents...');
        
        try {
            let response;
            if (searchTerm && searchTerm.trim()) {
                // Use search API for filtered results
                response = await apiClient.searchDocuments(database, collection, searchTerm, 20, 0);
            } else {
                // Use regular documents API for unfiltered results
                response = await apiClient.getDocuments(database, collection, 20, 0);
            }
            
            // Render the search results
            this.renderSearchResults(response, database, collection, searchTerm);
        } catch (error) {
            console.error('Search failed:', error);
            this.showNotification('Search failed: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }
    
    /**
     * Render search results
     * @param {Object} response - Search response
     * @param {string} database - Database name  
     * @param {string} collection - Collection name
     * @param {string} searchTerm - Search term used
     */
    renderSearchResults(response, database, collection, searchTerm) {
        const container = document.getElementById('documentsList');
        if (!container) return;
        
        // Store current context
        this.currentDatabase = database;
        this.currentCollection = collection;
        
        const documents = response.data || [];
        const totalCount = response.count || 0;
        
        // Clear existing grid
        const existingGrid = container.querySelector('.documents-grid');
        if (existingGrid) {
            existingGrid.remove();
        }
        
        // Create documents grid
        const documentsGrid = document.createElement('div');
        documentsGrid.className = 'documents-grid';
        
        if (documents.length === 0) {
            documentsGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search fa-3x"></i>
                    <h3>No documents found</h3>
                    <p>${searchTerm ? `No documents matching "${this.escapeHtml(searchTerm)}"` : 'This collection is empty'}</p>
                </div>
            `;
        } else {
            documents.forEach(doc => {
                const card = this.createDocumentCard(doc, database, collection);
                documentsGrid.appendChild(card);
            });
        }
        
        container.appendChild(documentsGrid);
        
        // Update the count display
        const documentsInfo = container.querySelector('.documents-info');
        if (documentsInfo) {
            const infoP = documentsInfo.querySelector('p');
            if (infoP) {
                if (searchTerm) {
                    infoP.innerHTML = `Found ${totalCount} documents matching "<strong>${this.escapeHtml(searchTerm)}</strong>"`;
                } else {
                    const originalText = infoP.getAttribute('data-original-text');
                    if (originalText) {
                        infoP.innerHTML = originalText;
                    } else {
                        infoP.innerHTML = `Showing 1-${Math.min(20, totalCount)} of ${totalCount} documents`;
                    }
                }
            }
            
            // Hide pagination during search
            const paginationControls = container.querySelector('.pagination-controls');
            const pageInfo = documentsInfo.querySelector('.page-info');
            if (searchTerm) {
                if (paginationControls) paginationControls.style.display = 'none';
                if (pageInfo) pageInfo.style.display = 'none';
            } else {
                if (paginationControls) paginationControls.style.display = 'flex';
                if (pageInfo) pageInfo.style.display = 'block';
            }
        }
    }

    /**
     * Create a document card element
     * @param {Object} doc - Document data
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @returns {HTMLElement} Document card element
     */
    createDocumentCard(doc, database, collection) {
        const docId = doc.__unid || doc._id || 'Unknown';
        const form = doc.__form || 'Document';
        const preview = this.getDocumentPreview(doc);
        
        const cardElement = document.createElement('div');
        cardElement.className = 'card document-card';
        cardElement.onclick = () => this.showDocumentViewer(database, collection, docId);
        
        cardElement.innerHTML = `
            <div class="document-header">
                <h3><i class="fas fa-file-alt"></i> ${this.escapeHtml(docId)}</h3>
                <div class="document-actions" onclick="event.stopPropagation()">
                    <button class="btn btn-secondary btn-sm" onclick="ui.showDocumentEditor('${database}', '${collection}', '${docId}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="ui.deleteDocument('${database}', '${collection}', '${docId}')">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="ui.showResponseHierarchy('${database}', '${collection}', '${docId}')">
                        <i class="fas fa-sitemap"></i>
                    </button>
                </div>
            </div>
            <p class="document-form">Form: ${this.escapeHtml(form)}</p>
            <div class="document-preview">${preview}</div>
        `;
        
        return cardElement;
    }

    /**
     * Show response hierarchy for a document
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     */
    async showResponseHierarchy(database, collection, documentId) {
        this.showLoading('Loading response hierarchy...');
        
        try {
            console.log(`Loading responses for: ${database}/${collection}/${documentId}`);
            const responses = await apiClient.getResponses(database, collection, documentId);
            console.log('Responses received:', responses);
            
            // Extract the data array from the API response
            const responseData = responses && responses.data ? responses.data : responses;
            this.renderResponseHierarchy(responseData, database, collection, documentId);
        } catch (error) {
            console.error('Error loading response hierarchy:', error);
            console.error('Error details:', {
                database,
                collection,
                documentId,
                errorMessage: error.message,
                errorStack: error.stack
            });
            
            let errorMessage = `Error loading response hierarchy: ${error.message}`;
            if (error.message.includes('500')) {
                errorMessage += '\n\nThis might be because:\n- The document has no responses\n- There\'s an issue with the server-side response processing\n- Check browser console for more details';
            }
            alert(errorMessage);
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Render response hierarchy in a modal
     * @param {Array} responses - Array of response documents
     * @param {string} database - Database name
     * @param {string} collection - Collection name  
     * @param {string} documentId - Parent document ID
     */
    renderResponseHierarchy(responses, database, collection, documentId) {
        // Handle null, undefined, or error responses
        if (!responses) {
            responses = [];
        }
        
        // Handle case where responses is an error object
        if (responses.error) {
            console.error('Response hierarchy error:', responses);
            alert(`Error: ${responses.error}`);
            return;
        }
        
        // Ensure responses is an array
        if (!Array.isArray(responses)) {
            console.warn('Responses is not an array:', responses);
            responses = [];
        }
        const modalContent = `
            <div id="responseModal" class="modal" style="display: block;">
                <div class="modal-content modal-large">
                    <div class="modal-header">
                        <h2>Response Hierarchy - ${this.escapeHtml(documentId)}</h2>
                        <button class="close-btn" onclick="ui.hideModal('responseModal')">&times;</button>
                    </div>
                    <div class="modal-body">
                        ${responses && responses.length > 0 ? `
                            <div class="response-hierarchy">
                                <h3>Child Responses (${responses.length})</h3>
                                <div class="response-tree">
                                    ${responses.map(response => {
                                        const responseId = response.__unid || response._id || 'Unknown';
                                        const form = response.__form || 'Response';
                                        const preview = this.getDocumentPreview(response);
                                        return `
                                            <div class="response-item card">
                                                <div class="response-header">
                                                    <h4><i class="fas fa-reply"></i> ${this.escapeHtml(responseId)}</h4>
                                                    <div class="response-actions">
                                                        <button class="btn btn-secondary btn-sm" onclick="ui.showDocumentEditor('${database}', '${collection}', '${responseId}')">
                                                            <i class="fas fa-edit"></i> Edit
                                                        </button>
                                                    </div>
                                                </div>
                                                <p class="response-form">Form: ${this.escapeHtml(form)}</p>
                                                <div class="response-preview">${preview}</div>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        ` : `
                            <div class="no-responses">
                                <i class="fas fa-info-circle"></i>
                                <p>No child responses found for this document.</p>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if present
        const existingModal = document.getElementById('responseModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalContent);
        
        // Add close event handlers
        const modal = document.getElementById('responseModal');
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.hideModal('responseModal');
            }
        });
    }

    /**
     * Show document in read-only viewer modal
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     */
    async showDocumentViewer(database, collection, documentId) {
        this.showLoading('Loading document...');
        
        try {
            const documentData = await apiClient.getDocument(database, collection, documentId);
            this.renderDocumentViewer(documentData, database, collection, documentId);
        } catch (error) {
            console.error('Error loading document:', error);
            alert(`Error loading document: ${error.message}`);
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Render document in read-only viewer modal
     * @param {Object} documentData - Document data
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     */
    renderDocumentViewer(documentData, database, collection, documentId) {
        const sortedFields = this.getSortedDocumentFields(documentData);
        
        const modalContent = `
            <div id="documentViewerModal" class="modal" style="display: block;">
                <div class="modal-content modal-large">
                    <div class="modal-header">
                        <h2><i class="fas fa-file-alt"></i> Document: ${this.escapeHtml(documentId)}</h2>
                        <button class="close-btn" onclick="ui.hideModal('documentViewerModal')">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="document-viewer">
                            <div class="document-info">
                                <p><strong>Database:</strong> ${this.escapeHtml(database)}</p>
                                <p><strong>Collection:</strong> ${this.escapeHtml(collection)}</p>
                                <p><strong>Document ID:</strong> ${this.escapeHtml(documentId)}</p>
                                <p><strong>Form:</strong> ${this.escapeHtml(documentData.__form || 'Document')}</p>
                            </div>
                            <hr>
                            ${this.renderAttachmentSection(documentData, database, collection, documentId)}
                            <div class="document-fields">
                                <h3>Document Fields</h3>
                                ${sortedFields.map(field => {
                                    const value = documentData[field];
                                    const displayValue = this.formatFieldValue(value);
                                    return `
                                        <div class="field-row">
                                            <div class="field-label">${this.escapeHtml(field)}:</div>
                                            <div class="field-value">${displayValue}</div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                            <div class="document-actions-footer">
                                <button class="btn btn-primary" onclick="ui.hideModal('documentViewerModal'); ui.showDocumentEditor('${database}', '${collection}', '${documentId}')">
                                    <i class="fas fa-edit"></i> Edit Document
                                </button>
                                <button class="btn btn-secondary" onclick="ui.showResponseHierarchy('${database}', '${collection}', '${documentId}')">
                                    <i class="fas fa-sitemap"></i> View Responses
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if present
        const existingModal = document.getElementById('documentViewerModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalContent);
        
        // Add close event handlers
        const modal = document.getElementById('documentViewerModal');
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.hideModal('documentViewerModal');
            }
        });
    }

    /**
     * Render attachment section for document viewer
     * @param {Object} documentData - Document data
     * @param {string} database - Database name
     * @param {string} collection - Collection name  
     * @param {string} documentId - Document ID
     * @returns {string} HTML for attachment section
     */
    renderAttachmentSection(documentData, database, collection, documentId) {
        const attachments = apiClient.getAttachmentInfo(documentData);
        
        if (attachments.length === 0) {
            return '';
        }

        const attachmentHtml = attachments.map(attachment => {
            const sizeText = attachment.size ? this.formatFileSize(attachment.size) : '';
            const iconClass = this.getFileIcon(attachment.type);
            
            return `
                <div class="attachment-item" data-type="${attachment.type}">
                    <div class="attachment-info">
                        <div class="attachment-icon">
                            <i class="fas ${iconClass}"></i>
                        </div>
                        <div class="attachment-details">
                            <div class="attachment-name">${this.escapeHtml(attachment.filename)}</div>
                            <div class="attachment-meta">
                                ${sizeText ? `<span class="file-size">${sizeText}</span>` : ''}
                                ${attachment.description ? `<span class="file-description">${this.escapeHtml(attachment.description)}</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="attachment-actions">
                        <button class="btn btn-sm btn-primary" 
                                onclick="apiClient.downloadAttachment('${database}', '${collection}', '${documentId}', '${this.escapeHtml(attachment.filename)}')"
                                title="Download">
                            <i class="fas fa-download"></i> Download
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="document-attachments">
                <h3><i class="fas fa-paperclip"></i> Attachments (${attachments.length})</h3>
                <div class="attachments-list">
                    ${attachmentHtml}
                </div>
            </div>
            <hr>
        `;
    }

    /**
     * Format file size for display
     * @param {number} bytes - File size in bytes
     * @returns {string} Formatted file size
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    /**
     * Get Font Awesome icon class for file type
     * @param {string} type - File type
     * @returns {string} Font Awesome icon class
     */
    getFileIcon(type) {
        const iconMap = {
            'pdf': 'fa-file-pdf',
            'word': 'fa-file-word',
            'excel': 'fa-file-excel', 
            'powerpoint': 'fa-file-powerpoint',
            'image': 'fa-file-image',
            'text': 'fa-file-alt',
            'archive': 'fa-file-archive',
            'video': 'fa-file-video',
            'audio': 'fa-file-audio'
        };
        return iconMap[type] || 'fa-file';
    }

    /**
     * Get sorted document fields alphabetically (excluding system fields)
     * @param {Object} documentData - Document data
     * @returns {Array} Sorted field names
     */
    getSortedDocumentFields(documentData) {
        const excludeFields = ['__unid', '_id', '__form', '__created', '__modified'];
        const fields = Object.keys(documentData).filter(key => !excludeFields.includes(key));
        return fields.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    }

    /**
     * Format field value for display
     * @param {*} value - Field value
     * @returns {string} Formatted HTML string
     */
    formatFieldValue(value) {
        if (value === null || value === undefined) {
            return '<span class="null-value">null</span>';
        }
        
        if (typeof value === 'object') {
            if (Array.isArray(value)) {
                return `<span class="array-value">[${value.length} items] ${this.escapeHtml(JSON.stringify(value, null, 2))}</span>`;
            } else {
                return `<span class="object-value">${this.escapeHtml(JSON.stringify(value, null, 2))}</span>`;
            }
        }
        
        if (typeof value === 'boolean') {
            return `<span class="boolean-value">${value ? 'true' : 'false'}</span>`;
        }
        
        if (typeof value === 'number') {
            return `<span class="number-value">${value}</span>`;
        }
        
        return `<span class="string-value">${this.escapeHtml(String(value))}</span>`;
    }

    /**
     * Initialize load testing functionality
     */
    initializeLoadTesting() {
        // Populate database selector for load testing
        this.populateLoadTestDatabases();
        
        // Set up event listeners
        document.getElementById('testDatabase').addEventListener('change', (e) => {
            this.handleLoadTestDatabaseChange(e.target.value);
        });
        
        document.getElementById('testCollection').addEventListener('change', (e) => {
            this.handleLoadTestCollectionChange(e.target.value);
        });
        
        document.getElementById('startLoadTest').addEventListener('click', () => {
            this.startLoadTest();
        });
        
        document.getElementById('stopLoadTest').addEventListener('click', () => {
            this.stopLoadTest();
        });
        
        document.getElementById('clearLoadTestResults').addEventListener('click', () => {
            this.clearLoadTestResults();
        });
    }

    /**
     * Populate database selector for load testing
     */
    async populateLoadTestDatabases() {
        try {
            if (!this.cachedDatabases) {
                this.cachedDatabases = await apiClient.getDatabases();
            }
            
            const selector = document.getElementById('testDatabase');
            selector.innerHTML = '<option value="">Select a database</option>';
            
            this.cachedDatabases.forEach(db => {
                const option = document.createElement('option');
                // Handle both string and object formats
                const dbName = typeof db === 'string' ? db : (db.name || db.database || db);
                option.value = dbName;
                option.textContent = dbName;
                selector.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to populate databases for load testing:', error);
        }
    }

    /**
     * Handle database selection change for load testing
     */
    async handleLoadTestDatabaseChange(database) {
        const collectionSelector = document.getElementById('testCollection');
        const dbEndpoints = document.getElementById('databaseSpecificEndpoints');
        const collEndpoints = document.getElementById('collectionSpecificEndpoints');
        const docEndpoints = document.getElementById('documentSpecificEndpoints');
        const selectedDbName = document.getElementById('selectedDatabaseName');
        
        if (!database) {
            collectionSelector.disabled = true;
            collectionSelector.innerHTML = '<option value="">Select a collection</option>';
            dbEndpoints.style.display = 'none';
            collEndpoints.style.display = 'none';
            docEndpoints.style.display = 'none';
            return;
        }
        
        // Show database-specific endpoints
        selectedDbName.textContent = database;
        dbEndpoints.style.display = 'block';
        collEndpoints.style.display = 'none';
        docEndpoints.style.display = 'none';
        
        // Populate collections
        try {
            const collections = await apiClient.getCollections(database);
            collectionSelector.disabled = false;
            collectionSelector.innerHTML = '<option value="">Select a collection</option>';
            
            collections.forEach(collection => {
                const option = document.createElement('option');
                // Handle both string and object formats
                const collectionName = typeof collection === 'string' ? collection : (collection.name || collection.collection || collection);
                option.value = collectionName;
                option.textContent = collectionName;
                collectionSelector.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load collections for load testing:', error);
            collectionSelector.disabled = true;
        }
    }

    /**
     * Handle collection selection change for load testing
     */
    handleLoadTestCollectionChange(collection) {
        const collEndpoints = document.getElementById('collectionSpecificEndpoints');
        const docEndpoints = document.getElementById('documentSpecificEndpoints');
        const selectedCollName = document.getElementById('selectedCollectionName');
        
        if (!collection) {
            collEndpoints.style.display = 'none';
            docEndpoints.style.display = 'none';
            return;
        }
        
        selectedCollName.textContent = collection;
        collEndpoints.style.display = 'block';
        docEndpoints.style.display = 'block';
    }

    /**
     * Start load testing
     */
    async startLoadTest() {
        const database = document.getElementById('testDatabase').value;
        const collection = document.getElementById('testCollection').value;
        const iterations = parseInt(document.getElementById('loadTestIterations').value);
        const concurrent = parseInt(document.getElementById('loadTestConcurrent').value);
        const delay = parseInt(document.getElementById('loadTestDelay').value);
        
        // Get selected endpoints
        const selectedEndpoints = await this.getSelectedEndpoints(database, collection);
        
        if (selectedEndpoints.length === 0) {
            alert('Please select at least one endpoint to test');
            return;
        }
        
        // Initialize load test state
        this.loadTestState = {
            isRunning: true,
            stats: { total: 0, success: 0, errors: 0, times: [] },
            startTime: Date.now()
        };
        
        // Update UI
        document.getElementById('startLoadTest').disabled = true;
        document.getElementById('stopLoadTest').disabled = false;
        this.clearLoadTestResults();
        this.addLoadTestResult(`🚀 Starting load test with ${iterations} iterations, ${concurrent} concurrent requests`);
        
        try {
            const totalRequests = iterations * selectedEndpoints.length;
            let completedRequests = 0;
            
            for (let i = 0; i < iterations && this.loadTestState.isRunning; i++) {
                this.addLoadTestResult(`📍 Starting iteration ${i + 1} of ${iterations}`);
                
                for (let j = 0; j < selectedEndpoints.length && this.loadTestState.isRunning; j += concurrent) {
                    const batch = selectedEndpoints.slice(j, j + concurrent);
                    await this.runLoadTestBatch(batch);
                    completedRequests += batch.length;
                    this.updateLoadTestProgress(completedRequests, totalRequests);
                    
                    if (delay > 0 && this.loadTestState.isRunning) {
                        await new Promise(resolve => setTimeout(resolve, delay));
                    }
                }
            }
            
            const totalTime = Date.now() - this.loadTestState.startTime;
            const rps = (this.loadTestState.stats.total / (totalTime / 1000)).toFixed(2);
            this.addLoadTestResult(`✅ Load test completed! Total time: ${(totalTime / 1000).toFixed(2)}s, Requests/sec: ${rps}`);
            
        } catch (error) {
            this.addLoadTestResult(`❌ Load test failed: ${error.message}`, true);
        } finally {
            this.stopLoadTest();
        }
    }

    /**
     * Stop load testing
     */
    stopLoadTest() {
        if (this.loadTestState) {
            this.loadTestState.isRunning = false;
        }
        
        document.getElementById('startLoadTest').disabled = false;
        document.getElementById('stopLoadTest').disabled = true;
        
        if (this.loadTestState && this.loadTestState.stats.total > 0) {
            this.addLoadTestResult('⏹️ Load test stopped', true);
        }
    }

    /**
     * Get selected endpoints for load testing
     */
    async getSelectedEndpoints(database, collection) {
        const endpoints = [];
        const checkboxes = document.querySelectorAll('.endpoint-checkbox input[type="checkbox"]:checked');
        
        // Get sample document ID if needed for document-specific endpoints
        let sampleDocumentId = null;
        const needsDocumentId = Array.from(checkboxes).some(cb => ['document', 'responses'].includes(cb.value));
        
        if (needsDocumentId && database && collection) {
            try {
                const documentsResponse = await apiClient.getDocuments(database, collection, 1, 0);
                const documents = documentsResponse.data || documentsResponse;
                if (documents && documents.length > 0 && documents[0].__unid) {
                    sampleDocumentId = documents[0].__unid;
                }
            } catch (error) {
                console.warn('Failed to fetch sample document ID:', error);
            }
        }
        
        checkboxes.forEach(checkbox => {
            const endpointType = checkbox.value;
            
            switch (endpointType) {
                case 'databases':
                    endpoints.push({ method: 'GET', url: '/databases', name: 'Databases' });
                    break;
                case 'collections':
                    if (database) {
                        endpoints.push({ 
                            method: 'GET', 
                            url: `/collections/${encodeURIComponent(database)}`, 
                            name: `Collections: ${database}` 
                        });
                    }
                    break;
                case 'documents':
                    if (database && collection) {
                        endpoints.push({ 
                            method: 'GET', 
                            url: `/collections/${encodeURIComponent(database)}/${encodeURIComponent(collection)}?count=20`, 
                            name: `Documents: ${database}/${collection}` 
                        });
                    }
                    break;
                case 'documents_paginated':
                    if (database && collection) {
                        endpoints.push({ 
                            method: 'GET', 
                            url: `/collections/${encodeURIComponent(database)}/${encodeURIComponent(collection)}?count=20&start=20`, 
                            name: `Documents Paginated: ${database}/${collection}` 
                        });
                    }
                    break;
                case 'search':
                    if (database && collection) {
                        endpoints.push({ 
                            method: 'POST', 
                            url: `/search/${encodeURIComponent(database)}/${encodeURIComponent(collection)}?count=20&start=0`,
                            body: { fulltext: 'test' },
                            name: `Search: ${database}/${collection}` 
                        });
                    }
                    break;
                case 'document':
                    if (database && collection && sampleDocumentId) {
                        endpoints.push({ 
                            method: 'GET', 
                            url: `/document/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(sampleDocumentId)}`, 
                            name: `Document: ${database}/${collection}/${sampleDocumentId.substring(0, 8)}...` 
                        });
                    }
                    break;
                case 'responses':
                    if (database && collection && sampleDocumentId) {
                        endpoints.push({ 
                            method: 'GET', 
                            url: `/responses/${encodeURIComponent(database)}/${encodeURIComponent(collection)}/${encodeURIComponent(sampleDocumentId)}`, 
                            name: `Responses: ${database}/${collection}/${sampleDocumentId.substring(0, 8)}...` 
                        });
                    }
                    break;
            }
        });
        
        return endpoints;
    }

    /**
     * Run a batch of load test requests
     */
    async runLoadTestBatch(endpoints) {
        const promises = endpoints.map(endpoint => this.makeLoadTestRequest(endpoint));
        return Promise.all(promises);
    }

    /**
     * Make a single load test request
     */
    async makeLoadTestRequest(endpoint) {
        const startTime = performance.now();
        
        try {
            const response = await apiClient.makeRequest(endpoint.url, endpoint.method, endpoint.body);
            const duration = performance.now() - startTime;
            
            this.loadTestState.stats.total++;
            this.loadTestState.stats.success++;
            this.loadTestState.stats.times.push(duration);
            
            this.addLoadTestResult(`✅ ${endpoint.method} ${endpoint.name} - ${Math.round(duration)}ms`);
            this.updateLoadTestStats();
            
            return { success: true, duration };
        } catch (error) {
            const duration = performance.now() - startTime;
            
            this.loadTestState.stats.total++;
            this.loadTestState.stats.errors++;
            this.loadTestState.stats.times.push(duration);
            
            this.addLoadTestResult(`❌ ${endpoint.method} ${endpoint.name} - Error: ${error.message}`, true);
            this.updateLoadTestStats();
            
            return { success: false, duration };
        }
    }

    /**
     * Update load test statistics display
     */
    updateLoadTestStats() {
        const stats = this.loadTestState.stats;
        
        document.getElementById('loadTestTotal').textContent = stats.total;
        document.getElementById('loadTestSuccess').textContent = stats.success;
        document.getElementById('loadTestErrors').textContent = stats.errors;
        
        if (stats.times.length > 0) {
            const avg = Math.round(stats.times.reduce((a, b) => a + b, 0) / stats.times.length);
            const min = Math.round(Math.min(...stats.times));
            const max = Math.round(Math.max(...stats.times));
            
            document.getElementById('loadTestAvgTime').textContent = avg + 'ms';
            document.getElementById('loadTestMinTime').textContent = min + 'ms';
            document.getElementById('loadTestMaxTime').textContent = max + 'ms';
        }
    }

    /**
     * Update load test progress bar
     */
    updateLoadTestProgress(current, total) {
        const percent = Math.round((current / total) * 100);
        const progressFill = document.querySelector('#loadTestProgressBar .progress-fill');
        progressFill.style.width = percent + '%';
        progressFill.textContent = percent + '%';
    }

    /**
     * Add result to load test log
     */
    addLoadTestResult(message, isError = false) {
        const container = document.getElementById('loadTestResults');
        const noResults = container.querySelector('.no-results');
        if (noResults) {
            noResults.remove();
        }
        
        const item = document.createElement('div');
        item.className = `result-item ${isError ? 'result-error' : 'result-success'}`;
        const timestamp = new Date().toISOString();
        item.textContent = `[${timestamp}] ${message}`;
        container.insertBefore(item, container.firstChild);
        
        // Keep only last 50 results
        while (container.children.length > 50) {
            container.removeChild(container.lastChild);
        }
    }

    /**
     * Clear load test results
     */
    clearLoadTestResults() {
        const container = document.getElementById('loadTestResults');
        container.innerHTML = '<div class="no-results">No test results yet. Click "Start Test" to begin.</div>';
        
        // Reset stats
        if (this.loadTestState) {
            this.loadTestState.stats = { total: 0, success: 0, errors: 0, times: [] };
        }
        
        document.getElementById('loadTestTotal').textContent = '0';
        document.getElementById('loadTestSuccess').textContent = '0';
        document.getElementById('loadTestErrors').textContent = '0';
        document.getElementById('loadTestAvgTime').textContent = '0ms';
        document.getElementById('loadTestMinTime').textContent = '0ms';
        document.getElementById('loadTestMaxTime').textContent = '0ms';
        
        const progressFill = document.querySelector('#loadTestProgressBar .progress-fill');
        progressFill.style.width = '0%';
        progressFill.textContent = '0%';
    }
}

// Create global UI instance
window.ui = new UIComponents();