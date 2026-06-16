document.addEventListener('DOMContentLoaded', () => {
    // --- STATE MANAGEMENT ---
    let appState = {
        updates: [],
        filteredUpdates: [],
        searchQuery: '',
        activeFilter: 'all',
        lastUpdated: null,
        selectedUpdate: null
    };

    // --- DOM ELEMENTS ---
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshSpinner = document.getElementById('refresh-spinner');
    const retryBtn = document.getElementById('retry-btn');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const filterPills = document.querySelectorAll('.filter-pill');
    const resultsCount = document.getElementById('results-count');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    
    // States
    const updatesGrid = document.getElementById('updates-grid');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const emptyState = document.getElementById('empty-state');
    
    // Modal
    const tweetModal = document.getElementById('tweet-modal');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalShareBtn = document.getElementById('modal-share-btn');
    const modalUpdateType = document.getElementById('modal-update-type');
    const modalUpdateDate = document.getElementById('modal-update-date');
    const modalUpdateContent = document.getElementById('modal-update-content');
    const modalPreviewBox = document.querySelector('.update-preview-box');

    // --- API CALLS ---
    async function fetchReleaseNotes(showLoading = true) {
        if (showLoading) {
            setViewState('loading');
        }
        refreshSpinner.classList.add('spinning');
        refreshBtn.disabled = true;

        try {
            const response = await fetch('/api/notes');
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Server returned error status');
            }
            const data = await response.json();
            
            appState.updates = data.updates;
            appState.lastUpdated = new Date();
            
            // Render
            applyFiltersAndRender();
            
            // Update timestamp
            updateLastUpdatedDisplay();
            showToast('Release notes updated successfully!', 'success');
            
        } catch (error) {
            console.error('Fetch error:', error);
            errorMessage.textContent = error.message || 'Failed to connect to feed service.';
            if (appState.updates.length === 0) {
                setViewState('error');
            } else {
                showToast('Refresh failed: ' + error.message, 'error');
            }
        } finally {
            refreshSpinner.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    // --- RENDER & VIEWS ---
    function setViewState(state) {
        loadingState.style.display = state === 'loading' ? 'flex' : 'none';
        errorState.style.display = state === 'error' ? 'flex' : 'none';
        emptyState.style.display = state === 'empty' ? 'flex' : 'none';
        updatesGrid.style.display = state === 'grid' ? 'grid' : 'none';
    }

    function updateLastUpdatedDisplay() {
        if (!appState.lastUpdated) return;
        const timeStr = appState.lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        lastUpdatedTime.textContent = `Last updated: Today at ${timeStr}`;
    }

    function applyFiltersAndRender() {
        const query = appState.searchQuery.toLowerCase().trim();
        const filter = appState.activeFilter;

        appState.filteredUpdates = appState.updates.filter(update => {
            // Category filter check
            let matchesCategory = true;
            if (filter !== 'all') {
                if (filter === 'Other') {
                    // Match any update type that isn't Feature, Issue, or Deprecation
                    matchesCategory = !['Feature', 'Issue', 'Deprecation'].includes(update.type);
                } else {
                    matchesCategory = update.type.toLowerCase() === filter.toLowerCase();
                }
            }

            // Search query check
            let matchesSearch = true;
            if (query) {
                // Strip HTML tags for clean text search
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = update.content;
                const plainContent = (tempDiv.textContent || tempDiv.innerText || '').toLowerCase();
                
                matchesSearch = 
                    update.type.toLowerCase().includes(query) ||
                    update.date.toLowerCase().includes(query) ||
                    plainContent.includes(query);
            }

            return matchesCategory && matchesSearch;
        });

        // Update results counter
        resultsCount.textContent = `Showing ${appState.filteredUpdates.length} update${appState.filteredUpdates.length === 1 ? '' : 's'}`;

        // Render Cards
        renderCards();
    }

    function renderCards() {
        updatesGrid.innerHTML = '';
        
        if (appState.filteredUpdates.length === 0) {
            setViewState(appState.updates.length === 0 ? 'empty' : 'empty');
            return;
        }

        setViewState('grid');

        appState.filteredUpdates.forEach((update, index) => {
            const card = document.createElement('div');
            
            // Class list based on type
            let typeClass = 'type-other';
            const cleanType = update.type.toLowerCase();
            if (cleanType === 'feature') typeClass = 'type-feature';
            else if (cleanType === 'issue') typeClass = 'type-issue';
            else if (cleanType === 'deprecation') typeClass = 'type-deprecation';
            
            card.className = `update-card ${typeClass}`;
            card.style.animationDelay = `${Math.min(index * 0.05, 0.8)}s`;

            // Card HTML
            card.innerHTML = `
                <div class="card-header">
                    <span class="type-badge">${update.type}</span>
                    <span class="card-date">${update.date}</span>
                </div>
                <div class="card-content">${update.content}</div>
                <div class="card-footer">
                    <button class="btn-twitter share-btn" aria-label="Share update on Twitter">
                        <!-- Twitter/X SVG logo -->
                        <svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;

            // Tweet Share Button event listener
            const shareBtn = card.querySelector('.share-btn');
            shareBtn.addEventListener('click', () => openTweetModal(update));

            updatesGrid.appendChild(card);
        });
    }

    // --- TWEET COMPOSE MODAL ---
    function openTweetModal(update) {
        appState.selectedUpdate = update;
        
        // Setup class on preview box in modal
        modalPreviewBox.className = 'update-preview-box';
        let typeClass = 'preview-other';
        const cleanType = update.type.toLowerCase();
        if (cleanType === 'feature') typeClass = 'preview-feature';
        else if (cleanType === 'issue') typeClass = 'preview-issue';
        else if (cleanType === 'deprecation') typeClass = 'preview-deprecation';
        modalPreviewBox.classList.add(typeClass);

        // Prepopulate text
        modalUpdateType.textContent = update.type;
        modalUpdateDate.textContent = update.date;
        
        // Strip tags for preview body
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = update.content;
        modalUpdateContent.textContent = tempDiv.textContent || tempDiv.innerText || '';

        // Generate draft text
        let rawDesc = tempDiv.textContent || tempDiv.innerText || '';
        rawDesc = rawDesc.replace(/\s+/g, ' ').trim();
        
        // Calculate max description length to fit tweet constraints (280 chars total)
        // Format: "BigQuery Feature (June 15, 2026): "Desc..." #BigQuery #GoogleCloud Link"
        const tweetTags = " #BigQuery #GoogleCloud";
        const prefix = `BigQuery ${update.type} (${update.date}): `;
        const suffix = `\n\nRead more: ${update.link}${tweetTags}`;
        
        const remainingLength = 280 - prefix.length - suffix.length - 5; // offset buffer
        
        let desc = rawDesc;
        if (desc.length > remainingLength) {
            desc = desc.substring(0, remainingLength - 3) + "...";
        }
        
        const defaultTweet = `${prefix}"${desc}"${suffix}`;
        
        tweetTextarea.value = defaultTweet;
        updateCharCount();

        // Show Modal
        tweetModal.style.display = 'flex';
        // Trigger reflow for transition
        void tweetModal.offsetWidth;
        tweetModal.classList.add('active');
        document.body.style.overflow = 'hidden'; // Lock background scrolling
    }

    function closeTweetModal() {
        tweetModal.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => {
            tweetModal.style.display = 'none';
            appState.selectedUpdate = null;
        }, 300); // match transition duration
    }

    function updateCharCount() {
        const len = tweetTextarea.value.length;
        charCounter.textContent = `${len} / 280`;
        
        // Update color indicators based on length
        charCounter.className = 'char-counter';
        if (len > 280) {
            charCounter.classList.add('danger');
            modalShareBtn.disabled = true;
        } else if (len > 250) {
            charCounter.classList.add('warning');
            modalShareBtn.disabled = false;
        } else {
            modalShareBtn.disabled = false;
        }
    }

    function sendTweet() {
        const text = tweetTextarea.value;
        if (text.length > 280) {
            showToast("Tweet exceeds the 280 character limit!", "error");
            return;
        }
        
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
        showToast("Opened Twitter composer in a new tab!", "info");
    }

    // --- EVENT LISTENERS SETUP ---
    function setupEventListeners() {
        // Refresh & Retry
        refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
        retryBtn.addEventListener('click', () => fetchReleaseNotes(true));

        // Search inputs
        searchInput.addEventListener('input', (e) => {
            appState.searchQuery = e.target.value;
            clearSearchBtn.style.display = appState.searchQuery ? 'flex' : 'none';
            applyFiltersAndRender();
        });

        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            appState.searchQuery = '';
            clearSearchBtn.style.display = 'none';
            applyFiltersAndRender();
            searchInput.focus();
        });

        // Category Filter pills
        filterPills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                // Toggle active states
                filterPills.forEach(p => {
                    p.classList.remove('active');
                    p.setAttribute('aria-selected', 'false');
                });
                
                pill.classList.add('active');
                pill.setAttribute('aria-selected', 'true');
                
                appState.activeFilter = pill.dataset.filter;
                applyFiltersAndRender();
            });
        });

        // Modal triggers
        closeModalBtn.addEventListener('click', closeTweetModal);
        modalCancelBtn.addEventListener('click', closeTweetModal);
        modalShareBtn.addEventListener('click', sendTweet);
        
        // Close modal on click outside container
        tweetModal.addEventListener('click', (e) => {
            if (e.target === tweetModal) {
                closeTweetModal();
            }
        });

        // Textarea counting
        tweetTextarea.addEventListener('input', updateCharCount);
    }

    // --- TOAST NOTIFICATIONS ---
    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // SVGs for toast states
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
        } else if (type === 'error') {
            iconSvg = `<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
        } else {
            iconSvg = `<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
        }

        toast.innerHTML = `
            ${iconSvg}
            <span class="toast-message">${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Trigger show animation
        void toast.offsetWidth;
        toast.classList.add('show');
        
        // Auto remove
        setTimeout(() => {
            toast.classList.remove('show');
            toast.addEventListener('transitionend', () => {
                toast.remove();
            });
        }, 3500);
    }

    // --- INITIALIZE ---
    setupEventListeners();
    fetchReleaseNotes(true);
});
