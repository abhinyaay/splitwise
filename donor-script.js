// StreamSupport - Donor Dashboard JavaScript

class DonorDashboard {
    constructor() {
        this.streamerId = this.getStreamerIdFromUrl();
        this.donations = [];
        this.currentStreamer = null;
        
        // Demo Razorpay key (replace with actual key in production)
        this.razorpayKeyId = 'rzp_test_1234567890';
        
        this.init();
    }

    getStreamerIdFromUrl() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('streamer') || urlParams.get('s') || 'demo';
    }

    init() {
        this.setupEventListeners();
        this.loadStreamerInfo();
        this.loadRecentDonations();
        
        // Handle demo mode
        if (window.location.search.includes('demo=true')) {
            this.setupDemoData();
        }
    }

    setupEventListeners() {
        // Donation form
        document.getElementById('donation-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.processDonation();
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

        // Contact form
        document.getElementById('contact-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitContactForm();
        });

        // Custom amount input
        document.getElementById('donation-amount').addEventListener('input', () => {
            document.querySelectorAll('.amount-btn').forEach(btn => btn.classList.remove('selected'));
        });
    }

    loadStreamerInfo() {
        try {
            const streamers = JSON.parse(localStorage.getItem('streamsupport-streamers')) || {};
            const streamer = streamers[this.streamerId];
            
            if (streamer) {
                this.currentStreamer = streamer;
                this.updateStreamerDisplay(streamer);
            } else {
                this.showStreamerNotFound();
            }
        } catch (error) {
            console.error('Error loading streamer info:', error);
            this.showStreamerNotFound();
        }
    }

    updateStreamerDisplay(streamer) {
        document.getElementById('streamer-name').textContent = streamer.name;
        document.getElementById('streamer-bio').textContent = streamer.description || 'Welcome to my stream! Thank you for your support!';
        document.getElementById('streamer-avatar').src = streamer.avatarUrl || 'https://via.placeholder.com/120?text=' + encodeURIComponent(streamer.name.charAt(0));
        
        // Update minimum donation amount
        document.getElementById('donation-amount').min = streamer.minDonation || 10;
        
        // Update goal progress if goal is set
        if (streamer.donationGoal && streamer.donationGoal > 0) {
            this.updateGoalProgress(streamer);
        }
        
        // Update stats
        this.updateStreamerStats();
    }

    updateGoalProgress(streamer) {
        const goalSection = document.getElementById('goal-section');
        goalSection.style.display = 'block';
        
        try {
            const allDonations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
            const thisMonth = new Date();
            const monthlyDonations = allDonations
                .filter(d => {
                    if (d.streamerId !== this.streamerId || d.status !== 'completed') return false;
                    const donationDate = new Date(d.timestamp);
                    return donationDate.getMonth() === thisMonth.getMonth() && 
                           donationDate.getFullYear() === thisMonth.getFullYear();
                })
                .reduce((sum, d) => sum + d.amount, 0);

            const progress = Math.min((monthlyDonations / streamer.donationGoal) * 100, 100);
            
            document.getElementById('progress-fill').style.width = `${progress}%`;
            document.getElementById('current-amount').textContent = `₹${monthlyDonations.toFixed(0)}`;
            document.getElementById('goal-amount').textContent = `₹${streamer.donationGoal}`;
            document.getElementById('goal-progress').textContent = `${Math.round(progress)}%`;
        } catch (error) {
            console.error('Error updating goal progress:', error);
        }
    }

    updateStreamerStats() {
        try {
            const allDonations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
            const streamerDonations = allDonations.filter(d => 
                d.streamerId === this.streamerId && d.status === 'completed'
            );
            
            const uniqueDonors = new Set(streamerDonations.map(d => d.donorName)).size;
            document.getElementById('total-supporters').textContent = uniqueDonors;
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    showStreamerNotFound() {
        document.getElementById('streamer-name').textContent = 'Streamer Not Found';
        document.getElementById('streamer-bio').textContent = 'The streamer you are looking for could not be found. Please check the URL or contact support.';
        document.getElementById('streamer-avatar').src = 'https://via.placeholder.com/120?text=?';
        
        // Disable donation form
        document.getElementById('donation-form').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Streamer Not Found</h3>
                <p>Please check the donation link or contact the streamer for a valid link.</p>
                <a href="index.html" class="btn btn-primary">Visit Main Platform</a>
            </div>
        `;
    }

    async processDonation() {
        if (!this.currentStreamer) {
            this.showToast('Streamer information not loaded. Please refresh the page.', 'error');
            return;
        }

        const donorName = document.getElementById('donor-name').value.trim() || 'Anonymous';
        const amount = parseFloat(document.getElementById('donation-amount').value);
        const message = document.getElementById('donation-message').value.trim();

        // Validation
        if (!amount || amount < (this.currentStreamer.minDonation || 10)) {
            this.showToast(`Minimum donation amount is ₹${this.currentStreamer.minDonation || 10}`, 'error');
            return;
        }

        // Create donation object
        const donation = {
            id: Date.now().toString(),
            streamerId: this.streamerId,
            donorName,
            amount,
            message,
            timestamp: new Date().toISOString(),
            status: 'pending',
            approved: !this.currentStreamer.moderateMessages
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
                description: `Donation to ${this.currentStreamer.name}`,
                image: this.currentStreamer.avatarUrl || 'https://via.placeholder.com/100x100?text=SS',
                handler: (response) => {
                    // Payment successful
                    donation.paymentId = response.razorpay_payment_id;
                    donation.status = 'completed';
                    
                    // Save donation
                    this.saveDonation(donation);
                    
                    // Show success
                    this.showDonationSuccess(donation);
                    this.resetDonationForm();
                    this.loadRecentDonations();
                    this.updateStreamerStats();
                    
                    resolve(response);
                },
                prefill: {
                    name: donation.donorName,
                },
                theme: {
                    color: '#00ffff'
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

    saveDonation(donation) {
        try {
            const allDonations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
            allDonations.push(donation);
            localStorage.setItem('streamsupport-donations', JSON.stringify(allDonations));
        } catch (error) {
            console.error('Error saving donation:', error);
        }
    }

    showDonationSuccess(donation) {
        document.getElementById('donation-details').innerHTML = `
            <div class="success-donation">
                <p><strong>Amount:</strong> ₹${donation.amount}</p>
                <p><strong>To:</strong> ${this.currentStreamer.name}</p>
                <p><strong>From:</strong> ${donation.donorName}</p>
                ${donation.message ? `<p><strong>Message:</strong> "${donation.message}"</p>` : ''}
                <p><strong>Payment ID:</strong> ${donation.paymentId}</p>
                <p><strong>Time:</strong> ${new Date(donation.timestamp).toLocaleString()}</p>
            </div>
        `;
        this.showModal('success-modal');
    }

    resetDonationForm() {
        document.getElementById('donation-form').reset();
        document.querySelectorAll('.amount-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelector('.char-count').textContent = '0/250 characters';
    }

    loadRecentDonations() {
        try {
            const allDonations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
            const recentDonations = allDonations
                .filter(d => d.streamerId === this.streamerId && d.status === 'completed' && d.approved)
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 10);

            this.updateRecentDonationsDisplay(recentDonations);
        } catch (error) {
            console.error('Error loading recent donations:', error);
        }
    }

    updateRecentDonationsDisplay(donations) {
        const container = document.getElementById('recent-donations');
        
        if (donations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-heart"></i>
                    <p>Be the first to support this streamer!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = donations.map(donation => {
            const timeAgo = this.getTimeAgo(new Date(donation.timestamp));
            
            return `
                <div class="donation-item">
                    <div class="donation-info">
                        <div class="donor">${this.escapeHtml(donation.donorName)}</div>
                        <div class="amount">₹${donation.amount}</div>
                    </div>
                    ${donation.message ? `
                        <div class="message">"${this.escapeHtml(donation.message)}"</div>
                    ` : ''}
                    <div class="time">${timeAgo}</div>
                </div>
            `;
        }).join('');
    }

    setupDemoData() {
        // Create demo streamer if not exists
        const streamers = JSON.parse(localStorage.getItem('streamsupport-streamers')) || {};
        if (!streamers.demo) {
            streamers.demo = {
                id: 'demo',
                name: 'DemoGamer',
                description: 'Professional gamer and content creator. Thank you for supporting my stream!',
                avatarUrl: 'https://via.placeholder.com/120?text=DG&bg=00ffff&color=000',
                minDonation: 50,
                donationGoal: 10000,
                showMessages: true,
                moderateMessages: false,
                createdAt: new Date().toISOString()
            };
            localStorage.setItem('streamsupport-streamers', JSON.stringify(streamers));
        }

        // Create demo donations if not exist
        const allDonations = JSON.parse(localStorage.getItem('streamsupport-donations')) || [];
        const demoDonations = allDonations.filter(d => d.streamerId === 'demo');
        
        if (demoDonations.length === 0) {
            const newDemoDonations = [
                {
                    id: '1',
                    streamerId: 'demo',
                    donorName: 'GamingFan123',
                    amount: 100,
                    message: 'Great stream! Keep up the awesome content! 🎮',
                    timestamp: new Date(Date.now() - 1200000).toISOString(), // 20 minutes ago
                    status: 'completed',
                    approved: true,
                    paymentId: 'demo_pay_123'
                },
                {
                    id: '2',
                    streamerId: 'demo',
                    donorName: 'StreamLover',
                    amount: 250,
                    message: 'Thanks for the entertainment! You are amazing!',
                    timestamp: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
                    status: 'completed',
                    approved: true,
                    paymentId: 'demo_pay_124'
                },
                {
                    id: '3',
                    streamerId: 'demo',
                    donorName: 'Anonymous',
                    amount: 500,
                    message: '',
                    timestamp: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
                    status: 'completed',
                    approved: true,
                    paymentId: 'demo_pay_125'
                },
                {
                    id: '4',
                    streamerId: 'demo',
                    donorName: 'ProGamer',
                    amount: 150,
                    message: 'Your gameplay is inspiring! 🔥',
                    timestamp: new Date(Date.now() - 10800000).toISOString(), // 3 hours ago
                    status: 'completed',
                    approved: true,
                    paymentId: 'demo_pay_126'
                }
            ];
            
            allDonations.push(...newDemoDonations);
            localStorage.setItem('streamsupport-donations', JSON.stringify(allDonations));
        }

        // Reload data
        this.loadStreamerInfo();
        this.loadRecentDonations();
    }

    submitContactForm() {
        // Simulate form submission
        this.showToast('Message sent successfully! We will get back to you soon.');
        document.getElementById('contact-form').reset();
        this.hideModal('contact-modal');
    }

    // Utility Functions
    showModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    showToast(message, type = 'success') {
        // Create toast element if it doesn't exist
        let toast = document.getElementById('toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast';
            toast.className = 'toast';
            toast.innerHTML = `
                <div class="toast-content">
                    <i class="fas fa-info-circle"></i>
                    <span class="toast-message"></span>
                </div>
            `;
            document.body.appendChild(toast);
        }

        const toastMessage = toast.querySelector('.toast-message');
        const toastIcon = toast.querySelector('i');
        
        toastMessage.textContent = message;
        
        if (type === 'error') {
            toast.style.background = 'linear-gradient(145deg, rgba(255, 107, 107, 0.9), rgba(255, 107, 107, 0.8))';
            toastIcon.className = 'fas fa-exclamation-triangle';
        } else {
            toast.style.background = 'linear-gradient(145deg, rgba(81, 207, 102, 0.9), rgba(81, 207, 102, 0.8))';
            toastIcon.className = 'fas fa-check-circle';
        }
        
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    getTimeAgo(date) {
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return date.toLocaleDateString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global functions for modal controls
function showPrivacyPolicy() {
    document.getElementById('privacy-modal').classList.add('active');
}

function showContact() {
    document.getElementById('contact-modal').classList.add('active');
}

function showFAQ() {
    // Create FAQ modal content
    const faqModal = document.createElement('div');
    faqModal.id = 'faq-modal';
    faqModal.className = 'modal active';
    faqModal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Frequently Asked Questions</h3>
                <button class="modal-close" onclick="hideModal('faq-modal')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <h4>How do I donate to a streamer?</h4>
                <p>Simply enter the donation amount, add an optional message, and complete the payment through our secure Razorpay integration.</p>
                
                <h4>What payment methods are supported?</h4>
                <p>We support UPI, Credit/Debit Cards, Net Banking, and Digital Wallets through Razorpay.</p>
                
                <h4>Is my payment information secure?</h4>
                <p>Yes! All payments are processed through Razorpay's secure infrastructure. We never store your payment details.</p>
                
                <h4>Can I donate anonymously?</h4>
                <p>Yes, you can leave the name field empty to donate anonymously.</p>
                
                <h4>What happens to my message?</h4>
                <p>Your message may be displayed on the streamer's overlay, subject to their moderation settings.</p>
                
                <h4>Can I get a refund?</h4>
                <p>Donations are generally non-refundable. For special circumstances, please contact support.</p>
            </div>
        </div>
    `;
    
    document.body.appendChild(faqModal);
    
    // Remove modal after closing
    setTimeout(() => {
        const existingModal = document.getElementById('faq-modal');
        if (existingModal && !existingModal.classList.contains('active')) {
            existingModal.remove();
        }
    }, 500);
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        
        // Remove dynamically created modals
        if (modalId === 'faq-modal') {
            setTimeout(() => modal.remove(), 300);
        }
    }
}

// Add toast styles if not present
if (!document.getElementById('toast-styles')) {
    const toastStyles = document.createElement('style');
    toastStyles.id = 'toast-styles';
    toastStyles.textContent = `
        .toast {
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(145deg, rgba(81, 207, 102, 0.9), rgba(81, 207, 102, 0.8));
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
            transform: translateX(400px);
            opacity: 0;
            transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
            z-index: 10000;
            border: 2px solid rgba(255, 255, 255, 0.2);
            backdrop-filter: blur(10px);
        }
        
        .toast.show {
            transform: translateX(0);
            opacity: 1;
        }
        
        .toast-content {
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }
        
        .toast-content i {
            font-size: 1.2rem;
        }
        
        .toast-message {
            font-family: 'Rajdhani', sans-serif;
            font-weight: 600;
        }
        
        @media (max-width: 768px) {
            .toast {
                right: 10px;
                left: 10px;
                transform: translateY(-100px);
            }
            
            .toast.show {
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(toastStyles);
}

// Initialize the donor dashboard
const donorDashboard = new DonorDashboard();

// Close modals when clicking outside
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// Handle browser back/forward buttons
window.addEventListener('popstate', () => {
    location.reload();
});
