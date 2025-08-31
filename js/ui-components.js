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
     * Render documents list
     * @param {Object} response - Documents response with count and data
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     */
    renderDocuments(response, database, collection) {
        const container = document.getElementById('documentsList');
        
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
        container.innerHTML = `
            <div class="documents-header">
                <p>Showing ${documents.length} of ${response.count} documents</p>
            </div>
            <div class="documents-grid">
                ${documents.map(doc => {
                    const docId = doc.__unid || doc._id || 'Unknown';
                    const form = doc.__form || 'Document';
                    const preview = this.getDocumentPreview(doc);
                    
                    return `
                        <div class="card document-card">
                            <div class="document-header">
                                <h3><i class="fas fa-file-alt"></i> ${this.escapeHtml(docId)}</h3>
                                <div class="document-actions">
                                    <button class="btn btn-secondary btn-sm" onclick="ui.showDocumentEditor('${database}', '${collection}', '${docId}')">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-danger btn-sm" onclick="ui.deleteDocument('${database}', '${collection}', '${docId}')">
                                        <i class="fas fa-trash"></i>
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
            metadata.fields.forEach(field => {
                const value = documentData[field.fieldname] || '';
                fields += this.renderFormField(field, value);
            });
        } else {
            // Add existing document fields
            Object.keys(documentData).forEach(key => {
                if (!key.startsWith('__') && key !== '_id') {
                    const value = documentData[key];
                    // Handle different value types
                    const displayValue = value !== null && value !== undefined ? String(value) : '';
                    fields += `
                        <div class="form-group">
                            <label for="field_${key}">${this.escapeHtml(key)}:</label>
                            <input type="text" id="field_${key}" value="${this.escapeHtml(displayValue)}" data-field="${key}">
                        </div>
                    `;
                }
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
     * Load documents for a collection
     * @param {string} database - Database name
     * @param {string} collection - Collection name
     */
    async loadDocuments(database, collection) {
        this.showLoading('Loading documents...');
        this.currentDatabase = database;
        this.currentCollection = collection;
        
        try {
            const documents = await apiClient.getDocuments(database, collection);
            this.renderDocuments(documents, database, collection);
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
}

// Create global UI instance
window.ui = new UIComponents();