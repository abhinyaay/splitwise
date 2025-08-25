// StreamSupport - Indian Donation Platform for Streamers

class StreamSupportApp {
    constructor() {
        this.streamers = JSON.parse(localStorage.getItem('streamsupport-streamers')) || {};
        this.donations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
        this.currentStreamer = JSON.parse(localStorage.getItem('streamsupport-current-streamer')) || null;
        this.moderationQueue = JSON.parse(localStorage.getItem('streamsupport-moderation')) || [];
        
        // Demo Razorpay key (replace with actual key in production)
        this.razorpayKeyId = 'rzp_test_1234567890';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateUI();
        this.showTab('dashboard');
        this.setupRealtimeUpdates();
    }

    // Event Listeners
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.closest('.nav-btn').dataset.tab;
                this.showTab(tab);
            });
        });

        // Donation form
        document.getElementById('donation-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.processDonation();
        });

        // Streamer profile form
        document.getElementById('streamer-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveStreamerProfile();
        });

        // Amount buttons
        document.querySelectorAll('.amount-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.amount-btn').forEach(b => b.classList.remove('selected'));
                e.target.classList.add('selected');
                document.getElementById('donation-amount').value = e.target.dataset.amount;
            });
        });

        // Message character counter
        document.getElementById('donation-message').addEventListener('input', (e) => {
            const count = e.target.value.length;
            document.querySelector('.char-count').textContent = `${count}/250 characters`;
        });

        // Donations filter
        document.getElementById('donations-filter').addEventListener('change', () => {
            this.updateDonationsList();
        });

        // Modal close handlers
        document.getElementById('close-success-modal').addEventListener('click', () => {
            this.hideModal('donation-success-modal');
        });

        document.getElementById('close-success').addEventListener('click', () => {
            this.hideModal('donation-success-modal');
        });

        document.getElementById('close-message-modal').addEventListener('click', () => {
            this.hideModal('message-modal');
        });

        // Message moderation
        document.getElementById('approve-message').addEventListener('click', () => {
            this.approveMessage();
        });

        document.getElementById('reject-message').addEventListener('click', () => {
            this.rejectMessage();
        });

        // Profile preview update
        ['streamer-display-name', 'streamer-description', 'streamer-avatar-url'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => {
                this.updateProfilePreview();
            });
        });
    }

    // Tab Navigation
    showTab(tabName) {
        // Update navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Update specific tab content
        switch(tabName) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'donate':
                this.updateDonateTab();
                break;
            case 'streamer-setup':
                this.loadStreamerProfile();
                break;
            case 'overlay':
                this.updateOverlayTab();
                break;
            case 'donations':
                this.updateDonationsList();
                break;
        }
    }

    // Donation Processing
    async processDonation() {
        const streamerId = document.getElementById('streamer-id').value.trim();
        const donorName = document.getElementById('donor-name').value.trim() || 'Anonymous';
        const amount = parseFloat(document.getElementById('donation-amount').value);
        const message = document.getElementById('donation-message').value.trim();

        if (!streamerId || !amount || amount < 10) {
            this.showToast('Please enter valid streamer ID and amount (minimum ₹10)', 'error');
            return;
        }

        // Load streamer info if not already loaded
        const streamer = this.streamers[streamerId];
        if (!streamer) {
            this.showToast('Streamer not found. Please check the ID.', 'error');
            return;
        }

        if (amount < streamer.minDonation) {
            this.showToast(`Minimum donation for this streamer is ₹${streamer.minDonation}`, 'error');
            return;
        }

        // Create donation object
        const donation = {
            id: Date.now().toString(),
            streamerId,
            donorName,
            amount,
            message,
            timestamp: new Date().toISOString(),
            status: 'pending',
            approved: !streamer.moderateMessages
        };

        try {
            // Process payment with Razorpay
            await this.processRazorpayPayment(donation);
        } catch (error) {
            this.showToast('Payment failed. Please try again.', 'error');
            console.error('Payment error:', error);
        }
    }

    processRazorpayPayment(donation) {
        return new Promise((resolve, reject) => {
            const options = {
                key: this.razorpayKeyId,
                amount: donation.amount * 100, // Convert to paise
                currency: 'INR',
                name: 'StreamSupport',
                description: `Donation to ${this.streamers[donation.streamerId]?.name || 'Streamer'}`,
                image: 'https://via.placeholder.com/100x100?text=SS',
                handler: (response) => {
                    // Payment successful
                    donation.paymentId = response.razorpay_payment_id;
                    donation.status = 'completed';
                    this.donations.push(donation);
                    
                    // Add to moderation queue if needed
                    if (this.streamers[donation.streamerId]?.moderateMessages && donation.message) {
                        this.moderationQueue.push(donation.id);
                        this.saveData();
                    } else {
                        this.saveData();
                        this.broadcastDonation(donation);
                    }

                    this.showDonationSuccess(donation);
                    this.resetDonationForm();
                    resolve(response);
                },
                prefill: {
                    name: donation.donorName,
                },
                theme: {
                    color: '#667eea'
                },
                modal: {
                    ondismiss: () => {
                        reject(new Error('Payment cancelled'));
                    }
                }
            };

            const razorpay = new Razorpay(options);
            razorpay.open();
        });
    }

    showDonationSuccess(donation) {
        const streamer = this.streamers[donation.streamerId];
        document.getElementById('success-details').innerHTML = `
            <div class="success-donation">
                <p><strong>Amount:</strong> ₹${donation.amount}</p>
                <p><strong>To:</strong> ${streamer?.name || 'Streamer'}</p>
                <p><strong>From:</strong> ${donation.donorName}</p>
                ${donation.message ? `<p><strong>Message:</strong> "${donation.message}"</p>` : ''}
                <p><strong>Payment ID:</strong> ${donation.paymentId}</p>
            </div>
        `;
        this.showModal('donation-success-modal');
    }

    resetDonationForm() {
        document.getElementById('donation-form').reset();
        document.querySelectorAll('.amount-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelector('.char-count').textContent = '0/250 characters';
    }

    // Streamer Management
    loadStreamerInfo() {
        const streamerId = document.getElementById('streamer-id').value.trim();
        if (!streamerId) return;

        const streamer = this.streamers[streamerId];
        if (streamer) {
            document.getElementById('streamer-name').textContent = streamer.name;
            document.getElementById('streamer-bio').textContent = streamer.description || 'No description available';
            document.getElementById('streamer-avatar').src = streamer.avatarUrl || 'https://via.placeholder.com/80';
            document.getElementById('donation-amount').min = streamer.minDonation;
        } else {
            this.showToast('Streamer not found', 'error');
        }
    }

    saveStreamerProfile() {
        const name = document.getElementById('streamer-display-name').value.trim();
        const description = document.getElementById('streamer-description').value.trim();
        const avatarUrl = document.getElementById('streamer-avatar-url').value.trim();
        const minDonation = parseInt(document.getElementById('min-donation').value);
        const donationGoal = parseInt(document.getElementById('donation-goal').value) || 0;
        const showMessages = document.getElementById('show-messages').checked;
        const moderateMessages = document.getElementById('moderate-messages').checked;

        if (!name) {
            this.showToast('Please enter a display name', 'error');
            return;
        }

        // Generate unique streamer ID
        const streamerId = this.generateStreamerId(name);
        
        const streamerProfile = {
            id: streamerId,
            name,
            description,
            avatarUrl,
            minDonation,
            donationGoal,
            showMessages,
            moderateMessages,
            createdAt: new Date().toISOString()
        };

        this.streamers[streamerId] = streamerProfile;
        this.currentStreamer = streamerProfile;
        this.saveData();
        
        this.showToast('Profile saved successfully!');
        this.updateOverlayUrls();
    }

    loadStreamerProfile() {
        if (this.currentStreamer) {
            document.getElementById('streamer-display-name').value = this.currentStreamer.name || '';
            document.getElementById('streamer-description').value = this.currentStreamer.description || '';
            document.getElementById('streamer-avatar-url').value = this.currentStreamer.avatarUrl || '';
            document.getElementById('min-donation').value = this.currentStreamer.minDonation || 10;
            document.getElementById('donation-goal').value = this.currentStreamer.donationGoal || '';
            document.getElementById('show-messages').checked = this.currentStreamer.showMessages || false;
            document.getElementById('moderate-messages').checked = this.currentStreamer.moderateMessages || false;
            this.updateProfilePreview();
        }
    }

    updateProfilePreview() {
        const name = document.getElementById('streamer-display-name').value;
        const description = document.getElementById('streamer-description').value;
        const avatarUrl = document.getElementById('streamer-avatar-url').value;

        if (name) {
            document.getElementById('profile-preview').style.display = 'block';
            document.getElementById('preview-name').textContent = name;
            document.getElementById('preview-bio').textContent = description || 'No description';
            document.getElementById('preview-avatar').src = avatarUrl || 'https://via.placeholder.com/80';
        } else {
            document.getElementById('profile-preview').style.display = 'none';
        }
    }

    generateStreamerId(name) {
        const base = name.toLowerCase().replace(/[^a-z0-9]/g, '');
        let id = base;
        let counter = 1;
        
        while (this.streamers[id]) {
            id = `${base}${counter}`;
            counter++;
        }
        
        return id;
    }

    // UI Updates
    updateUI() {
        this.updateDashboard();
        this.updateOverlayTab();
        this.updateDonationsList();
    }

    updateDashboard() {
        const totalDonations = this.donations.reduce((sum, donation) => sum + donation.amount, 0);
        const uniqueDonors = new Set(this.donations.map(d => d.donorName)).size;
        const thisMonth = new Date();
        const monthlyDonations = this.donations
            .filter(d => {
                const donationDate = new Date(d.timestamp);
                return donationDate.getMonth() === thisMonth.getMonth() && 
                       donationDate.getFullYear() === thisMonth.getFullYear();
            })
            .reduce((sum, donation) => sum + donation.amount, 0);

        document.getElementById('total-donations').textContent = `₹${totalDonations.toFixed(2)}`;
        document.getElementById('total-supporters').textContent = uniqueDonors;
        document.getElementById('monthly-donations').textContent = `₹${monthlyDonations.toFixed(2)}`;

        this.updateRecentDonations();
    }

    updateRecentDonations() {
        const container = document.getElementById('recent-donations-list');
        const recentDonations = this.donations
            .filter(d => d.status === 'completed' && d.approved)
            .slice(-5)
            .reverse();

        if (recentDonations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-heart"></i>
                    <p>No donations yet. Share your donation link to get started!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = recentDonations.map(donation => {
            const date = new Date(donation.timestamp).toLocaleDateString();
            const time = new Date(donation.timestamp).toLocaleTimeString();

            return `
                <div class="donation-item">
                    <div class="donation-info">
                        <h4>₹${donation.amount} from ${donation.donorName}</h4>
                        <p>${date} at ${time}</p>
                        ${donation.message ? `<div class="donation-message">"${donation.message}"</div>` : ''}
                    </div>
                    <div class="donation-amount">₹${donation.amount.toFixed(2)}</div>
                </div>
            `;
        }).join('');
    }

    updateDonateTab() {
        // Set current streamer info if available
        if (this.currentStreamer) {
            document.getElementById('streamer-id').value = this.currentStreamer.id;
            this.loadStreamerInfo();
        }
    }

    updateOverlayTab() {
        this.updateOverlayUrls();
    }

    updateOverlayUrls() {
        if (this.currentStreamer) {
            const baseUrl = window.location.origin + window.location.pathname.replace('index.html', '');
            const widgetUrl = `${baseUrl}widget.html?streamer=${this.currentStreamer.id}`;
            const alertUrl = `${baseUrl}alert.html?streamer=${this.currentStreamer.id}`;
            
            document.getElementById('widget-url').value = widgetUrl;
            document.getElementById('alert-url').value = alertUrl;
        } else {
            document.getElementById('widget-url').value = '';
            document.getElementById('alert-url').value = '';
        }
    }

    updateDonationsList() {
        const container = document.getElementById('donations-list');
        const filter = document.getElementById('donations-filter').value;
        
        let filteredDonations = this.donations.filter(d => d.status === 'completed');
        
        // Apply date filter
        const now = new Date();
        switch (filter) {
            case 'today':
                filteredDonations = filteredDonations.filter(d => {
                    const donationDate = new Date(d.timestamp);
                    return donationDate.toDateString() === now.toDateString();
                });
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filteredDonations = filteredDonations.filter(d => new Date(d.timestamp) >= weekAgo);
                break;
            case 'month':
                filteredDonations = filteredDonations.filter(d => {
                    const donationDate = new Date(d.timestamp);
                    return donationDate.getMonth() === now.getMonth() && 
                           donationDate.getFullYear() === now.getFullYear();
                });
                break;
        }

        // Update stats
        const total = filteredDonations.reduce((sum, d) => sum + d.amount, 0);
        const count = filteredDonations.length;
        const average = count > 0 ? total / count : 0;

        document.getElementById('filtered-total').textContent = `₹${total.toFixed(2)}`;
        document.getElementById('filtered-count').textContent = count;
        document.getElementById('filtered-average').textContent = `₹${average.toFixed(2)}`;

        if (filteredDonations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-heart"></i>
                    <p>No donations found for the selected period.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredDonations
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .map(donation => {
                const date = new Date(donation.timestamp).toLocaleDateString();
                const time = new Date(donation.timestamp).toLocaleTimeString();
                
                return `
                    <div class="donation-entry">
                        <div class="donation-header">
                            <span class="donor-name">${donation.donorName}</span>
                            <span class="donation-amount">₹${donation.amount}</span>
                        </div>
                        <div class="donation-meta">
                            <span class="donation-date">${date} at ${time}</span>
                            <span class="payment-id">ID: ${donation.paymentId}</span>
                        </div>
                        ${donation.message ? `<div class="donation-message">"${donation.message}"</div>` : ''}
                        <div class="donation-status">
                            <span class="status ${donation.approved ? 'approved' : 'pending'}">
                                ${donation.approved ? 'Approved' : 'Pending Moderation'}
                            </span>
                        </div>
                    </div>
                `;
            }).join('');
    }

    // Message Moderation
    approveMessage() {
        // Implementation would go here
        this.hideModal('message-modal');
        this.showToast('Message approved');
    }

    rejectMessage() {
        // Implementation would go here
        this.hideModal('message-modal');
        this.showToast('Message rejected');
    }

    // Utility Functions
    copyDonationLink() {
        if (!this.currentStreamer) {
            this.showToast('Please setup your profile first', 'error');
            return;
        }
        
        const baseUrl = window.location.origin + window.location.pathname.replace('index.html', '');
        const donationUrl = `${baseUrl}donate.html?streamer=${this.currentStreamer.id}`;
        navigator.clipboard.writeText(donationUrl).then(() => {
            this.showToast('Donation link copied to clipboard!');
        }).catch(() => {
            // Fallback for browsers that don't support clipboard API
            const textArea = document.createElement('textarea');
            textArea.value = donationUrl;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast('Donation link copied to clipboard!');
        });
    }

    copyWidgetUrl() {
        const url = document.getElementById('widget-url').value;
        if (url) {
            navigator.clipboard.writeText(url).then(() => {
                this.showToast('Widget URL copied to clipboard!');
            });
        }
    }

    copyAlertUrl() {
        const url = document.getElementById('alert-url').value;
        if (url) {
            navigator.clipboard.writeText(url).then(() => {
                this.showToast('Alert URL copied to clipboard!');
            });
        }
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        
        toastMessage.textContent = message;
        
        if (type === 'error') {
            toast.style.background = '#dc3545';
        } else {
            toast.style.background = '#28a745';
        }
        
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Data Persistence
    saveData() {
        localStorage.setItem('streamsupport-streamers', JSON.stringify(this.streamers));
        localStorage.setItem('streamsupport-donations', JSON.stringify(this.donations));
        localStorage.setItem('streamsupport-current-streamer', JSON.stringify(this.currentStreamer));
        localStorage.setItem('streamsupport-moderation', JSON.stringify(this.moderationQueue));
    }

    // Real-time Updates (simulated)
    setupRealtimeUpdates() {
        // In a real implementation, this would use WebSockets
        setInterval(() => {
            this.checkModerationQueue();
        }, 5000);
    }

    checkModerationQueue() {
        // Check for messages needing moderation
        if (this.moderationQueue.length > 0 && this.currentStreamer) {
            // Implementation would show moderation modal
        }
    }

    broadcastDonation(donation) {
        // In a real implementation, this would broadcast to WebSocket clients
        // For now, we'll just trigger a UI update
        this.updateUI();
        
        // Simulate showing the donation on overlay
        if (this.currentStreamer?.showMessages) {
            this.showDonationOverlay(donation);
        }
    }

    showDonationOverlay(donation) {
        // This would typically be handled by the overlay widget
        console.log('New donation for overlay:', donation);
    }

    // URL Parameter Handling
    handleUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        
        if (urlParams.has('donate')) {
            const streamerId = urlParams.get('donate');
            document.getElementById('streamer-id').value = streamerId;
            this.loadStreamerInfo();
            this.showTab('donate');
        } else if (urlParams.has('widget')) {
            // Handle widget display
            this.showWidget(urlParams.get('widget'));
        } else if (urlParams.has('alert')) {
            // Handle alert display
            this.showAlert(urlParams.get('alert'));
        }
    }

    showWidget(streamerId) {
        // Implementation for widget display
        document.body.innerHTML = this.generateWidgetHTML(streamerId);
    }

    showAlert(streamerId) {
        // Implementation for alert display
        document.body.innerHTML = this.generateAlertHTML(streamerId);
    }

    generateWidgetHTML(streamerId) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Donation Widget</title>
                <style>
                    body { font-family: Arial, sans-serif; background: transparent; margin: 0; padding: 10px; }
                    .widget { background: rgba(0,0,0,0.8); color: white; border-radius: 10px; padding: 15px; }
                    .donation { margin-bottom: 10px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 5px; }
                    .donor { font-weight: bold; color: #667eea; }
                    .amount { color: #4CAF50; font-weight: bold; }
                    .message { font-style: italic; margin-top: 5px; }
                </style>
            </head>
            <body>
                <div class="widget">
                    <h3>Recent Donations</h3>
                    <div id="donations-feed"></div>
                </div>
                <script>
                    // Widget would poll for new donations and update the feed
                    console.log('Donation widget loaded for streamer:', '${streamerId}');
                </script>
            </body>
            </html>
        `;
    }

    generateAlertHTML(streamerId) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Donation Alert</title>
                <style>
                    body { font-family: Arial, sans-serif; background: transparent; margin: 0; padding: 0; }
                    .alert { 
                        background: linear-gradient(45deg, #667eea, #764ba2); 
                        color: white; 
                        padding: 20px; 
                        text-align: center; 
                        border-radius: 15px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                        display: none;
                        animation: slideIn 0.5s ease-out;
                    }
                    @keyframes slideIn {
                        from { transform: translateY(-100px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }
                    .amount { font-size: 2em; font-weight: bold; color: #FFD700; }
                    .donor { font-size: 1.2em; margin: 10px 0; }
                    .message { font-style: italic; margin: 10px 0; }
                </style>
            </head>
            <body>
                <div class="alert" id="donation-alert">
                    <div class="amount" id="alert-amount"></div>
                    <div class="donor" id="alert-donor"></div>
                    <div class="message" id="alert-message"></div>
                </div>
                <script>
                    // Alert would listen for new donations and show animations
                    console.log('Donation alert loaded for streamer:', '${streamerId}');
                </script>
            </body>
            </html>
        `;
    }
}

// Initialize the app
const app = new StreamSupportApp();

// Handle URL parameters on load
window.addEventListener('load', () => {
    app.handleUrlParams();
});

// Handle browser back/forward buttons
window.addEventListener('popstate', () => {
    app.handleUrlParams();
});