// State Management
let releasesData = [];
let currentCategoryFilter = 'all';
let currentSearchQuery = '';
let selectedUpdateItem = null;

// DOM Elements
const themeToggleInput = document.getElementById('theme-toggle-input');
const exportCsvBtn = document.getElementById('export-csv-btn');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const categoryTabs = document.querySelectorAll('.category-tab');
const skeletonLoader = document.getElementById('skeleton-loader');
const releasesContent = document.getElementById('releases-content');
const emptyState = document.getElementById('empty-state');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Stats Elements
const statFeatures = document.getElementById('stat-features');
const statChanges = document.getElementById('stat-changes');
const statDeprecations = document.getElementById('stat-deprecations');
const statLastUpdate = document.getElementById('stat-last-update');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalUpdateBadge = document.getElementById('modal-update-badge');
const modalUpdateDate = document.getElementById('modal-update-date');
const modalUpdateText = document.getElementById('modal-update-text');
const tweetTextarea = document.getElementById('tweet-textarea');
const templateChips = document.querySelectorAll('.template-chip');
const charCount = document.getElementById('char-count');
const charCounter = document.getElementById('char-counter');
const charWarning = document.getElementById('char-warning');
const modalCopyBtn = document.getElementById('modal-copy-btn');
const modalTweetBtn = document.getElementById('modal-tweet-btn');

// ==========================================================================
// Application Core Initialization
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-mode');
        themeToggleInput.checked = true;
    }
    fetchReleases();
    setupEventListeners();
});

function setupEventListeners() {
    // Theme toggle
    themeToggleInput.addEventListener('change', () => {
        const isLight = themeToggleInput.checked;
        document.body.classList.toggle('light-mode', isLight);
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
    });

    // Export CSV
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Refresh action
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search action
    searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value.toLowerCase().trim();
        filterAndRenderReleases();
    });
    
    searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        filterAndRenderReleases();
    });
    
    // Category selection
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            categoryTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentCategoryFilter = tab.getAttribute('data-category');
            filterAndRenderReleases();
        });
    });

    // Reset Filters button in Empty State
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        currentCategoryFilter = 'all';
        categoryTabs.forEach(t => {
            if (t.getAttribute('data-category') === 'all') {
                t.classList.add('active');
            } else {
                t.classList.remove('active');
            }
        });
        filterAndRenderReleases();
    });

    // Modal Close
    modalCloseBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });

    // Template Chip Selection
    templateChips.forEach(chip => {
        chip.addEventListener('click', () => {
            templateChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            const templateType = chip.getAttribute('data-template');
            generateTweetDraft(templateType);
        });
    });

    // Character Counter Validator
    tweetTextarea.addEventListener('input', updateCharCount);

    // Share & Copy triggers
    modalCopyBtn.addEventListener('click', copyTweetText);
    modalTweetBtn.addEventListener('click', shareOnTwitter);
}

// ==========================================================================
// API Interaction & Fetching
// ==========================================================================
async function fetchReleases(forceRefresh = false) {
    showLoading(true);
    
    let url = '/api/releases';
    if (forceRefresh) {
        url += '?refresh=true';
    }
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        releasesData = data.releases || [];
        
        if (data.warning) {
            showToast(data.warning, 'error');
        } else if (forceRefresh) {
            showToast('Release notes successfully refreshed!', 'success');
        }
        
        updateStats();
        filterAndRenderReleases();
    } catch (error) {
        console.error('Failed to fetch release notes:', error);
        showToast(`Failed to load release notes: ${error.message}`, 'error');
        // Handle initial load error
        if (releasesData.length === 0) {
            releasesContent.innerHTML = '';
            emptyState.querySelector('h2').textContent = 'Loading Failed';
            emptyState.querySelector('p').textContent = 'Please check your connection and click refresh.';
            emptyState.classList.remove('hidden');
        }
    } finally {
        showLoading(false);
    }
}

function showLoading(isLoading) {
    if (isLoading) {
        refreshIcon.classList.add('spinning');
        refreshBtn.disabled = true;
        skeletonLoader.classList.remove('hidden');
        releasesContent.classList.add('hidden');
        emptyState.classList.add('hidden');
    } else {
        refreshIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
        skeletonLoader.classList.add('hidden');
        releasesContent.classList.remove('hidden');
    }
}

// ==========================================================================
// Statistics Hub
// ==========================================================================
function updateStats() {
    let features = 0;
    let changes = 0;
    let deprecations = 0;
    let latestDate = '-';
    
    if (releasesData.length > 0) {
        latestDate = releasesData[0].date;
        
        releasesData.forEach(entry => {
            entry.items.forEach(item => {
                const type = item.type.toLowerCase();
                if (type.includes('feature') || type.includes('new')) {
                    features++;
                } else if (type.includes('change') || type.includes('update')) {
                    changes++;
                } else if (type.includes('deprecation') || type.includes('deprecated')) {
                    deprecations++;
                }
            });
        });
    }
    
    statFeatures.textContent = features;
    statChanges.textContent = changes;
    statDeprecations.textContent = deprecations;
    statLastUpdate.textContent = latestDate;
}

// ==========================================================================
// Filtering & Rendering Engine
// ==========================================================================
function filterAndRenderReleases() {
    releasesContent.innerHTML = '';
    let visibleEntriesCount = 0;
    
    releasesData.forEach(entry => {
        // Filter items in the current entry
        const filteredItems = entry.items.filter(item => {
            // Category filter check
            const type = item.type.toLowerCase();
            let categoryMatch = false;
            
            if (currentCategoryFilter === 'all') {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'feature' && (type.includes('feature') || type.includes('new'))) {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'change' && (type.includes('change') || type.includes('update'))) {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'deprecation' && (type.includes('deprecation') || type.includes('deprecated'))) {
                categoryMatch = true;
            }
            
            if (!categoryMatch) return false;
            
            // Search query check
            if (currentSearchQuery) {
                const textMatch = item.plain_text.toLowerCase().includes(currentSearchQuery);
                const typeMatch = item.type.toLowerCase().includes(currentSearchQuery);
                const dateMatch = entry.date.toLowerCase().includes(currentSearchQuery);
                return textMatch || typeMatch || dateMatch;
            }
            
            return true;
        });
        
        if (filteredItems.length > 0) {
            visibleEntriesCount++;
            
            // Create DOM Date Group elements
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';
            
            const node = document.createElement('div');
            node.className = 'date-group-node';
            dateGroup.appendChild(node);
            
            const header = document.createElement('div');
            header.className = 'date-header';
            header.innerHTML = `
                <i class="fa-regular fa-calendar"></i>
                <span>${entry.date}</span>
                <span class="date-badge">${filteredItems.length} ${filteredItems.length === 1 ? 'update' : 'updates'}</span>
            `;
            dateGroup.appendChild(header);
            
            const container = document.createElement('div');
            container.className = 'cards-container';
            
            filteredItems.forEach(item => {
                const card = createReleaseCard(item, entry.date, entry.link);
                container.appendChild(card);
            });
            
            dateGroup.appendChild(container);
            releasesContent.appendChild(dateGroup);
        }
    });
    
    // Toggle Empty state view
    if (visibleEntriesCount === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

function createReleaseCard(item, date, releaseLink) {
    const card = document.createElement('article');
    card.className = 'release-card';
    
    const typeClass = getCategoryClass(item.type);
    const badgeIcon = getCategoryIcon(item.type);
    
    // Anchor link for specific header on the release notes page
    // The link in the xml feeds usually is like: .../release-notes#June_25_2026
    const linkAnchor = releaseLink || `https://docs.cloud.google.com/bigquery/docs/release-notes#${date.replace(/\s+/g, '_')}`;

    card.innerHTML = `
        <div class="card-top">
            <span class="release-type-badge ${typeClass}">
                <i class="${badgeIcon}"></i>
                <span>${item.type}</span>
            </span>
            <div class="card-actions">
                <a href="${linkAnchor}" target="_blank" rel="noopener noreferrer" class="action-btn" title="View Source docs">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
                <button class="action-btn copy-btn" title="Copy to clipboard">
                    <i class="fa-regular fa-copy"></i>
                </button>
                <button class="action-btn tweet-btn" title="Tweet this update">
                    <i class="fa-brands fa-x-twitter"></i>
                </button>
            </div>
        </div>
        <div class="card-content">
            ${item.content_html}
        </div>
    `;
    
    // Add copy handler
    const copyBtn = card.querySelector('.copy-btn');
    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(item.plain_text).then(() => {
            showToast('Copied to clipboard!', 'success');
        }).catch(() => {
            showToast('Failed to copy. Please try again.', 'error');
        });
    });

    // Add tweet handler
    const tweetBtn = card.querySelector('.tweet-btn');
    tweetBtn.addEventListener('click', () => openTweetModal(item, date, linkAnchor));

    return card;
}

function getCategoryClass(type) {
    const t = type.toLowerCase();
    if (t.includes('feature') || t.includes('new')) return 'feature';
    if (t.includes('change') || t.includes('update')) return 'change';
    if (t.includes('deprecation') || t.includes('deprecated')) return 'deprecation';
    return 'update';
}

function getCategoryIcon(type) {
    const t = type.toLowerCase();
    if (t.includes('feature') || t.includes('new')) return 'fa-solid fa-wand-magic-sparkles';
    if (t.includes('change') || t.includes('update')) return 'fa-solid fa-code-compare';
    if (t.includes('deprecation') || t.includes('deprecated')) return 'fa-solid fa-triangle-exclamation';
    return 'fa-solid fa-info-circle';
}

// ==========================================================================
// CSV Export
// ==========================================================================
function getFilteredReleases() {
    const result = [];
    releasesData.forEach(entry => {
        const filteredItems = entry.items.filter(item => {
            const type = item.type.toLowerCase();
            let categoryMatch = false;
            if (currentCategoryFilter === 'all') {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'feature' && (type.includes('feature') || type.includes('new'))) {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'change' && (type.includes('change') || type.includes('update'))) {
                categoryMatch = true;
            } else if (currentCategoryFilter === 'deprecation' && (type.includes('deprecation') || type.includes('deprecated'))) {
                categoryMatch = true;
            }
            if (!categoryMatch) return false;
            if (currentSearchQuery) {
                const textMatch = item.plain_text.toLowerCase().includes(currentSearchQuery);
                const typeMatch = item.type.toLowerCase().includes(currentSearchQuery);
                const dateMatch = entry.date.toLowerCase().includes(currentSearchQuery);
                return textMatch || typeMatch || dateMatch;
            }
            return true;
        });
        filteredItems.forEach(item => result.push({ date: entry.date, link: entry.link, item }));
    });
    return result;
}

function exportToCSV() {
    const filtered = getFilteredReleases();
    if (filtered.length === 0) {
        showToast('No data to export.', 'error');
        return;
    }

    const escape = (str) => `"${String(str).replace(/"/g, '""')}"`;
    const headers = ['Date', 'Type', 'Content', 'Link'];
    const rows = filtered.map(({ date, link, item }) =>
        [escape(date), escape(item.type), escape(item.plain_text), escape(link)].join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigquery-releases-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`Exported ${filtered.length} item${filtered.length === 1 ? '' : 's'} to CSV.`, 'success');
}

// ==========================================================================
// Tweet Composer Modal Logic
// ==========================================================================
function openTweetModal(item, date, link) {
    selectedUpdateItem = { item, date, link };
    
    // Populate template selectors
    modalUpdateBadge.textContent = item.type;
    modalUpdateBadge.className = `preview-badge ${getCategoryClass(item.type)}`;
    modalUpdateDate.textContent = date;
    modalUpdateText.textContent = item.plain_text;
    
    // Select default template
    templateChips.forEach(c => c.classList.remove('active'));
    document.querySelector('[data-template="casual"]').classList.add('active');
    
    generateTweetDraft('casual');
    
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scroll
}

function closeTweetModal() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Restore scroll
    selectedUpdateItem = null;
}

function generateTweetDraft(templateType) {
    if (!selectedUpdateItem) return;
    
    const { item, date, link } = selectedUpdateItem;
    let rawText = item.plain_text;
    
    // Truncate raw content for tweet compatibility
    let maxContentLen = 160;
    if (rawText.length > maxContentLen) {
        rawText = rawText.substring(0, maxContentLen) + '...';
    }
    
    let draft = '';
    
    if (templateType === 'casual') {
        draft = `📢 BigQuery Update (${date}):\n\n${rawText}\n\nRead more details:\n🔗 ${link}\n\n#BigQuery #GoogleCloud #DataEngineering`;
    } else if (templateType === 'short') {
        draft = `💡 BigQuery [${item.type}]: ${rawText}\n\n🔗 ${link} #BigQuery`;
    } else if (templateType === 'hype') {
        draft = `🚀 Exciting news from Google Cloud! BigQuery just rolled out a new ${item.type.toLowerCase()}:\n\n${rawText}\n\nDetails: ${link}\n\n#BigQuery #CloudComputing #TechUpdate`;
    }
    
    tweetTextarea.value = draft;
    updateCharCount();
}

function updateCharCount() {
    const text = tweetTextarea.value;
    const len = text.length;
    
    charCount.textContent = len;
    
    // Character limit validator color code
    if (len > 280) {
        charCounter.className = 'char-counter danger';
        charWarning.classList.remove('hidden');
        modalTweetBtn.disabled = true;
    } else if (len > 260) {
        charCounter.className = 'char-counter warning';
        charWarning.classList.add('hidden');
        modalTweetBtn.disabled = false;
    } else {
        charCounter.className = 'char-counter';
        charWarning.classList.add('hidden');
        modalTweetBtn.disabled = false;
    }
}

function copyTweetText() {
    const text = tweetTextarea.value;
    navigator.clipboard.writeText(text).then(() => {
        showToast('Tweet draft copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Failed to copy: ', err);
        showToast('Failed to copy text. Please select and copy manually.', 'error');
    });
}

function shareOnTwitter() {
    const text = tweetTextarea.value;
    if (text.length > 280) {
        showToast('Tweet exceeds character limit!', 'error');
        return;
    }
    
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    closeTweetModal();
    showToast('Redirected to share on X / Twitter!', 'info');
}

// ==========================================================================
// Toast Notification Engine
// ==========================================================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-solid fa-circle-info';
    if (type === 'success') iconClass = 'fa-solid fa-circle-check';
    if (type === 'error') iconClass = 'fa-solid fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="${iconClass} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Trigger animation frame for fade-out
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}
