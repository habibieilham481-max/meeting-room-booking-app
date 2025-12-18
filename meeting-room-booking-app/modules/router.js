// modules/router.js
const router = {
    appContainer: null,
    currentPage: null,

    init(container) {
        this.appContainer = container;
        this.renderNavigation();
    },

    async navigate(pageId) {
        try {
            // Hide current page with fade out effect
            if (this.currentPage) {
                this.currentPage.classList.remove('fade-in');
                await this.sleep(50);
            }

            // Clear container
            this.appContainer.innerHTML = '';
            
            // Load and render the new page
            const pageContent = await this.loadPage(pageId);
            this.appContainer.innerHTML = pageContent;
            
            // Add fade in effect
            this.currentPage = this.appContainer.firstElementChild;
            if (this.currentPage) {
                this.currentPage.classList.add('fade-in');
            }
            
            // Update active nav link
            this.updateActiveNavLink(pageId);
            this.updateMobileNav(pageId);
            
        } catch (error) {
            console.error('Navigation error:', error);
            this.appContainer.innerHTML = this.createErrorPage();
        }
    },

    async loadPage(pageId) {
        // Import auth to check user role
        const { auth } = await import('./auth.js');
        const currentUser = auth.getCurrentUser();
        
        // Define page templates
        const pages = {
            'home': this.createHomePage(),
            'login': this.createLoginPage(),
            'rooms': this.createRoomsPage(),
            'booking': this.createBookingPage(),
            'dashboard-user': this.createDashboardUserPage(),
            'dashboard-admin': this.createDashboardAdminPage()
        };

        // Check authentication for protected pages
        if (pageId !== 'home' && pageId !== 'login') {
            if (!currentUser) {
                window.location.hash = 'login';
                return pages['login'];
            }
            
            // Role-based access control
            if (pageId === 'dashboard-admin' && currentUser.role !== 'admin') {
                return this.createAccessDeniedPage();
            }
        }

        return pages[pageId] || this.createNotFoundPage();
    },

    renderNavigation() {
        const navContainer = document.querySelector('nav');
        if (!navContainer) return;

        const navHTML = `
            <div class="container mx-auto px-4">
                <div class="flex justify-between items-center py-4">
                    <!-- Logo -->
                    <div class="flex items-center space-x-2 cursor-pointer" onclick="navigateTo('home')">
                        <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                            <i class="fas fa-calendar-alt text-white"></i>
                        </div>
                        <span class="text-xl font-bold text-gray-800">RoomBook</span>
                    </div>
                    
                    <!-- Desktop Navigation -->
                    <div class="hidden md:flex items-center space-x-8">
                        <a href="#home" class="nav-link text-gray-600 hover:text-blue-600 transition">Home</a>
                        <a href="#rooms" class="nav-link text-gray-600 hover:text-blue-600 transition">Rooms</a>
                        <a href="#booking" class="nav-link text-gray-600 hover:text-blue-600 transition">Booking</a>
                        <a href="#dashboard-user" class="nav-link text-gray-600 hover:text-blue-600 transition">My Bookings</a>
                        <a href="#login" class="nav-link text-gray-600 hover:text-blue-600 transition" id="auth-link">Login</a>
                    </div>
                    
                    <!-- Mobile menu button -->
                    <button class="md:hidden text-gray-600 hover:text-gray-800" onclick="toggleMobileMenu()">
                        <i class="fas fa-bars text-xl"></i>
                    </button>
                </div>
            </div>
        `;
        
        navContainer.innerHTML = navHTML;
        this.updateAuthLink();
    },

    updateAuthLink() {
        const { auth } = window;
        if (!auth) return;
        
        const currentUser = auth.getCurrentUser();
        const authLink = document.getElementById('auth-link');
        
        if (authLink) {
            if (currentUser) {
                authLink.innerHTML = `<i class="fas fa-user-circle mr-1"></i> ${currentUser.name}`;
                authLink.href = currentUser.role === 'admin' ? '#dashboard-admin' : '#dashboard-user';
                
                // Add logout option
                const logoutItem = document.createElement('div');
                logoutItem.className = 'hidden absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10';
                logoutItem.innerHTML = `
                    <button onclick="logout()" class="block w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100">
                        <i class="fas fa-sign-out-alt mr-2"></i> Logout
                    </button>
                `;
                
                authLink.parentElement.style.position = 'relative';
                authLink.parentElement.appendChild(logoutItem);
                
                authLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    logoutItem.classList.toggle('hidden');
                });
                
                // Close dropdown when clicking elsewhere
                document.addEventListener('click', (e) => {
                    if (!authLink.contains(e.target) && !logoutItem.contains(e.target)) {
                        logoutItem.classList.add('hidden');
                    }
                });
            } else {
                authLink.innerHTML = 'Login';
                authLink.href = '#login';
            }
        }
    },

    updateActiveNavLink(pageId) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            const linkPath = link.getAttribute('href').substring(1);
            if (linkPath === pageId) {
                link.classList.add('active');
            }
        });
        
        this.updateAuthLink();
    },

    updateMobileNav(pageId) {
        const mobileNav = document.getElementById('mobileNav');
        if (!mobileNav) return;

        const { auth } = window;
        const currentUser = auth ? auth.getCurrentUser() : null;

        let navItems = [
            { id: 'home', label: 'Home', icon: 'fa-home' },
            { id: 'rooms', label: 'Rooms', icon: 'fa-door-open' },
            { id: 'booking', label: 'Booking', icon: 'fa-calendar-plus' },
        ];

        if (currentUser) {
            if (currentUser.role === 'admin') {
                navItems.push({ id: 'dashboard-admin', label: 'Admin Dashboard', icon: 'fa-chart-bar' });
            } else {
                navItems.push({ id: 'dashboard-user', label: 'My Bookings', icon: 'fa-calendar-check' });
            }
            navItems.push({ id: 'logout', label: 'Logout', icon: 'fa-sign-out-alt', action: 'logout()' });
        } else {
            navItems.push({ id: 'login', label: 'Login', icon: 'fa-sign-in-alt' });
        }

        mobileNav.innerHTML = navItems.map(item => {
            if (item.action) {
                return `
                    <button onclick="${item.action}; toggleMobileMenu()" 
                            class="flex items-center w-full p-3 rounded-lg hover:bg-gray-100 transition ${item.id === pageId ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}">
                        <i class="fas ${item.icon} w-6 mr-3"></i>
                        <span>${item.label}</span>
                    </button>
                `;
            }
            
            return `
                <a href="#${item.id}" onclick="toggleMobileMenu()" 
                   class="flex items-center p-3 rounded-lg hover:bg-gray-100 transition ${item.id === pageId ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}">
                    <i class="fas ${item.icon} w-6 mr-3"></i>
                    <span>${item.label}</span>
                </a>
            `;
        }).join('');
    },

    // Page templates
    createHomePage() {
        return `
            <div class="fade-in">
                <!-- Hero Section -->
                <section class="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 md:py-24">
                    <div class="container mx-auto px-4">
                        <div class="max-w-3xl mx-auto text-center">
                            <h1 class="text-4xl md:text-5xl font-bold mb-6">Book Meeting Rooms With Ease</h1>
                            <p class="text-xl mb-8 text-blue-100">Simple, efficient meeting room booking for offices, coworking spaces, schools, and campuses.</p>
                            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                                <button onclick="navigateTo('rooms')" class="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition shadow-lg">
                                    <i class="fas fa-search mr-2"></i> Browse Rooms
                                </button>
                                <button onclick="navigateTo('login')" class="bg-transparent border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition">
                                    <i class="fas fa-sign-in-alt mr-2"></i> Get Started
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
                
                <!-- Features Section -->
                <section class="py-16 bg-white">
                    <div class="container mx-auto px-4">
                        <h2 class="text-3xl font-bold text-center mb-12 text-gray-800">Why Choose RoomBook?</h2>
                        <div class="grid md:grid-cols-3 gap-8">
                            <div class="text-center p-6">
                                <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i class="fas fa-bolt text-blue-600 text-2xl"></i>
                                </div>
                                <h3 class="text-xl font-semibold mb-3">Quick Booking</h3>
                                <p class="text-gray-600">Book meeting rooms in just a few clicks with our intuitive interface.</p>
                            </div>
                            <div class="text-center p-6">
                                <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i class="fas fa-calendar-check text-green-600 text-2xl"></i>
                                </div>
                                <h3 class="text-xl font-semibold mb-3">Real-Time Availability</h3>
                                <p class="text-gray-600">See which rooms are available in real-time to avoid scheduling conflicts.</p>
                            </div>
                            <div class="text-center p-6">
                                <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i class="fas fa-user-shield text-purple-600 text-2xl"></i>
                                </div>
                                <h3 class="text-xl font-semibold mb-3">Role-Based Access</h3>
                                <p class="text-gray-600">Separate dashboards for users and administrators with appropriate permissions.</p>
                            </div>
                        </div>
                    </div>
                </section>
                
                <!-- How It Works -->
                <section class="py-16 bg-gray-50">
                    <div class="container mx-auto px-4">
                        <h2 class="text-3xl font-bold text-center mb-12 text-gray-800">How It Works</h2>
                        <div class="max-w-4xl mx-auto">
                            <div class="flex flex-col md:flex-row items-center justify-between mb-12">
                                <div class="md:w-5/12 mb-6 md:mb-0">
                                    <div class="text-4xl font-bold text-blue-600 mb-2">1</div>
                                    <h3 class="text-2xl font-semibold mb-3">Sign In</h3>
                                    <p class="text-gray-600">Login as a user or administrator based on your role.</p>
                                </div>
                                <div class="md:w-5/12">
                                    <div class="bg-white p-6 rounded-xl shadow-md">
                                        <i class="fas fa-sign-in-alt text-5xl text-blue-600 mb-4"></i>
                                        <p class="text-gray-700">Simple login with username and role selection.</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="flex flex-col md:flex-row-reverse items-center justify-between mb-12">
                                <div class="md:w-5/12 mb-6 md:mb-0">
                                    <div class="text-4xl font-bold text-blue-600 mb-2">2</div>
                                    <h3 class="text-2xl font-semibold mb-3">Browse & Book</h3>
                                    <p class="text-gray-600">View available rooms and select your preferred time slot.</p>
                                </div>
                                <div class="md:w-5/12">
                                    <div class="bg-white p-6 rounded-xl shadow-md">
                                        <i class="fas fa-calendar-alt text-5xl text-blue-600 mb-4"></i>
                                        <p class="text-gray-700">Check room availability and make bookings easily.</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="flex flex-col md:flex-row items-center justify-between">
                                <div class="md:w-5/12 mb-6 md:mb-0">
                                    <div class="text-4xl font-bold text-blue-600 mb-2">3</div>
                                    <h3 class="text-2xl font-semibold mb-3">Manage Bookings</h3>
                                    <p class="text-gray-600">Track your bookings or manage all bookings as an admin.</p>
                                </div>
                                <div class="md:w-5/12">
                                    <div class="bg-white p-6 rounded-xl shadow-md">
                                        <i class="fas fa-tasks text-5xl text-blue-600 mb-4"></i>
                                        <p class="text-gray-700">User and admin dashboards for booking management.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                
                <!-- CTA Section -->
                <section class="py-16 bg-blue-50">
                    <div class="container mx-auto px-4 text-center">
                        <h2 class="text-3xl font-bold mb-6 text-gray-800">Ready to Get Started?</h2>
                        <p class="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">Join teams and organizations using RoomBook to streamline their meeting room scheduling.</p>
                        <button onclick="navigateTo('login')" class="bg-blue-600 text-white px-10 py-4 rounded-lg font-semibold text-lg hover:bg-blue-700 transition shadow-lg">
                            <i class="fas fa-rocket mr-2"></i> Start Booking Now
                        </button>
                    </div>
                </section>
                
                <!-- Footer -->
                <footer class="bg-gray-800 text-white py-8">
                    <div class="container mx-auto px-4">
                        <div class="flex flex-col md:flex-row justify-between items-center">
                            <div class="mb-6 md:mb-0">
                                <div class="flex items-center space-x-2">
                                    <div class="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                                        <i class="fas fa-calendar-alt"></i>
                                    </div>
                                    <span class="text-xl font-bold">RoomBook</span>
                                </div>
                                <p class="text-gray-400 mt-2">© 2023 RoomBook App. All rights reserved.</p>
                            </div>
                            <div class="flex space-x-6">
                                <a href="#" class="text-gray-400 hover:text-white transition">
                                    <i class="fab fa-twitter text-xl"></i>
                                </a>
                                <a href="#" class="text-gray-400 hover:text-white transition">
                                    <i class="fab fa-facebook text-xl"></i>
                                </a>
                                <a href="#" class="text-gray-400 hover:text-white transition">
                                    <i class="fab fa-linkedin text-xl"></i>
                                </a>
                                <a href="#" class="text-gray-400 hover:text-white transition">
                                    <i class="fab fa-github text-xl"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        `;
    },

    createLoginPage() {
        return `
            <div class="min-h-screen flex items-center justify-center bg-gray-50 p-4 fade-in">
                <div class="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
                    <div class="text-center mb-8">
                        <div class="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i class="fas fa-calendar-alt text-white text-2xl"></i>
                        </div>
                        <h1 class="text-3xl font-bold text-gray-800">Welcome Back</h1>
                        <p class="text-gray-600 mt-2">Sign in to book meeting rooms</p>
                    </div>
                    
                    <form id="loginForm" class="space-y-6">
                        <div>
                            <label for="username" class="block text-sm font-medium text-gray-700 mb-2">Username</label>
                            <input type="text" id="username" 
                                   class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                   placeholder="Enter your username" required>
                        </div>
                        
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Login As</label>
                            <div class="grid grid-cols-2 gap-4">
                                <label class="flex items-center justify-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                    <input type="radio" name="role" value="user" class="hidden" checked>
                                    <div class="text-center">
                                        <i class="fas fa-user text-2xl mb-2 text-gray-600"></i>
                                        <div class="font-medium">User</div>
                                        <div class="text-xs text-gray-500">Book rooms</div>
                                    </div>
                                </label>
                                <label class="flex items-center justify-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                    <input type="radio" name="role" value="admin" class="hidden">
                                    <div class="text-center">
                                        <i class="fas fa-user-shield text-2xl mb-2 text-gray-600"></i>
                                        <div class="font-medium">Admin</div>
                                        <div class="text-xs text-gray-500">Manage bookings</div>
                                    </div>
                                </label>
                            </div>
                        </div>
                        
                        <div class="text-center">
                            <p class="text-sm text-gray-600 mb-4">
                                <i class="fas fa-info-circle mr-1"></i>
                                For demo, use any username. Admin role shows admin dashboard.
                            </p>
                        </div>
                        
                        <button type="submit" 
                                class="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                            <i class="fas fa-sign-in-alt mr-2"></i> Sign In
                        </button>
                        
                        <div class="text-center">
                            <button type="button" onclick="navigateTo('home')" 
                                    class="text-blue-600 hover:text-blue-800 font-medium">
                                <i class="fas fa-arrow-left mr-1"></i> Back to Home
                            </button>
                        </div>
                    </form>
                </div>
                
                <script>
                    document.getElementById('loginForm').addEventListener('submit', async function(e) {
                        e.preventDefault();
                        
                        const username = document.getElementById('username').value.trim();
                        const role = document.querySelector('input[name="role"]:checked').value;
                        
                        if (!username) {
                            alert('Please enter a username');
                            return;
                        }
                        
                        // Import auth module
                        const { auth } = await import('./modules/auth.js');
                        
                        // Login user
                        const success = await auth.login(username, role);
                        
                        if (success) {
                            // Redirect based on role
                            if (role === 'admin') {
                                navigateTo('dashboard-admin');
                            } else {
                                navigateTo('rooms');
                            }
                        } else {
                            alert('Login failed. Please try again.');
                        }
                    });
                </script>
            </div>
        `;
    },

    createRoomsPage() {
        return `
            <div class="fade-in">
                <!-- Header -->
                <div class="bg-white border-b">
                    <div class="container mx-auto px-4 py-6">
                        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <h1 class="text-2xl md:text-3xl font-bold text-gray-800">Available Meeting Rooms</h1>
                                <p class="text-gray-600 mt-1">Book your preferred meeting room in just a few clicks</p>
                            </div>
                            <div class="flex items-center space-x-4">
                                <div class="relative">
                                    <input type="text" placeholder="Search rooms..." 
                                           class="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                    <i class="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                                </div>
                                <button onclick="navigateTo('booking')" 
                                        class="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition">
                                    <i class="fas fa-plus mr-2"></i> New Booking
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Room Filters -->
                <div class="bg-gray-50 border-b">
                    <div class="container mx-auto px-4 py-4">
                        <div class="flex flex-wrap items-center gap-4">
                            <span class="font-medium text-gray-700">Filter:</span>
                            <button class="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition">All Rooms</button>
                            <button class="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition">Available Now</button>
                            <button class="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition">Small (2-4)</button>
                            <button class="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition">Medium (5-8)</button>
                            <button class="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition">Large (9+)</button>
                        </div>
                    </div>
                </div>
                
                <!-- Room List -->
                <div class="container mx-auto px-4 py-8">
                    <div id="roomsContainer" class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <!-- Rooms will be loaded dynamically by rooms.js -->
                        <div class="text-center py-12 text-gray-500">
                            <i class="fas fa-spinner fa-spin text-2xl mb-4"></i>
                            <p>Loading rooms...</p>
                        </div>
                    </div>
                </div>
                
                <!-- Loading script -->
                <script type="module">
                    import { rooms } from './modules/rooms.js';
                    
                    // Load and render rooms when page loads
                    document.addEventListener('DOMContentLoaded', async () => {
                        const roomsContainer = document.getElementById('roomsContainer');
                        const roomsList = await rooms.getAllRooms();
                        
                        if (roomsList.length === 0) {
                            roomsContainer.innerHTML = \`
                                <div class="col-span-3 text-center py-12">
                                    <i class="fas fa-door-closed text-4xl text-gray-300 mb-4"></i>
                                    <h3 class="text-xl font-semibold text-gray-700 mb-2">No Rooms Available</h3>
                                    <p class="text-gray-500">Check back later for available meeting rooms.</p>
                                </div>
                            \`;
                            return;
                        }
                        
                        roomsContainer.innerHTML = roomsList.map(room => \`
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden card-hover">
                                <div class="p-6">
                                    <div class="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 class="text-xl font-bold text-gray-800">\${room.name}</h3>
                                            <div class="flex items-center mt-1">
                                                <i class="fas fa-users text-gray-400 mr-2"></i>
                                                <span class="text-gray-600">Capacity: \${room.capacity} people</span>
                                            </div>
                                        </div>
                                        <div class="status-badge \${room.status === 'available' ? 'status-available' : 'status-booked'}">
                                            \${room.status === 'available' ? 'Available' : 'Booked'}
                                        </div>
                                    </div>
                                    
                                    <div class="mb-6">
                                        <div class="text-gray-700 mb-2">Facilities:</div>
                                        <div class="flex flex-wrap gap-2">
                                            <span class="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                                                <i class="fas fa-video mr-1"></i> Video Conference
                                            </span>
                                            <span class="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                                                <i class="fas fa-wifi mr-1"></i> WiFi
                                            </span>
                                            <span class="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                                                <i class="fas fa-projector mr-1"></i> Projector
                                            </span>
                                        </div>
                                    </div>
                                    
                                    <div class="flex justify-between items-center">
                                        <div class="text-gray-700">
                                            <i class="fas fa-clock mr-1"></i>
                                            <span>\${room.nextAvailable || 'Available all day'}</span>
                                        </div>
                                        <button onclick="rooms.bookRoom('\${room.id}')" 
                                                class="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition \${room.status !== 'available' ? 'opacity-50 cursor-not-allowed' : ''}"
                                                \${room.status !== 'available' ? 'disabled' : ''}>
                                            \${room.status === 'available' ? 'Book Now' : 'Not Available'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        \`).join('');
                    });
                </script>
            </div>
        `;
    },

    createBookingPage() {
        return `
            <div class="fade-in">
                <div class="container mx-auto px-4 py-8">
                    <div class="max-w-4xl mx-auto">
                        <!-- Header -->
                        <div class="mb-8">
                            <h1 class="text-3xl font-bold text-gray-800 mb-2">Book a Meeting Room</h1>
                            <p class="text-gray-600">Select a room, date, and time for your meeting</p>
                        </div>
                        
                        <!-- Booking Form -->
                        <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6 mb-8">
                            <form id="bookingForm">
                                <!-- Step 1: Select Room -->
                                <div class="mb-10">
                                    <div class="flex items-center mb-6">
                                        <div class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center mr-3">1</div>
                                        <h2 class="text-xl font-semibold text-gray-800">Select Room</h2>
                                    </div>
                                    
                                    <div id="roomSelection" class="grid md:grid-cols-2 gap-4">
                                        <!-- Room options will be loaded dynamically -->
                                        <div class="text-center py-8 text-gray-500">
                                            <i class="fas fa-spinner fa-spin text-xl mb-2"></i>
                                            <p>Loading rooms...</p>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Step 2: Select Date & Time -->
                                <div class="mb-10">
                                    <div class="flex items-center mb-6">
                                        <div class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center mr-3">2</div>
                                        <h2 class="text-xl font-semibold text-gray-800">Select Date & Time</h2>
                                    </div>
                                    
                                    <div class="grid md:grid-cols-2 gap-8">
                                        <!-- Date Selection -->
                                        <div>
                                            <label class="block text-sm font-medium text-gray-700 mb-3">Select Date</label>
                                            <div id="calendar" class="bg-gray-50 rounded-lg p-4">
                                                <!-- Calendar will be generated by JavaScript -->
                                                <div class="text-center py-8 text-gray-500">
                                                    <i class="fas fa-spinner fa-spin text-xl mb-2"></i>
                                                    <p>Loading calendar...</p>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <!-- Time Selection -->
                                        <div>
                                            <label class="block text-sm font-medium text-gray-700 mb-3">Select Time</label>
                                            <div class="bg-gray-50 rounded-lg p-4">
                                                <div id="timeSlots" class="grid grid-cols-3 gap-3">
                                                    <!-- Time slots will be generated by JavaScript -->
                                                    <div class="text-center py-4 text-gray-500">
                                                        <i class="fas fa-spinner fa-spin text-sm mb-1"></i>
                                                        <p class="text-sm">Loading times...</p>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div class="mt-6">
                                                <label for="meetingTitle" class="block text-sm font-medium text-gray-700 mb-2">Meeting Title</label>
                                                <input type="text" id="meetingTitle" 
                                                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                                       placeholder="Team meeting, client presentation, etc.">
                                            </div>
                                            
                                            <div class="mt-4">
                                                <label for="attendees" class="block text-sm font-medium text-gray-700 mb-2">Number of Attendees</label>
                                                <input type="number" id="attendees" min="1" max="50"
                                                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                                       placeholder="e.g., 5">
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Step 3: Confirm Booking -->
                                <div>
                                    <div class="flex items-center mb-6">
                                        <div class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center mr-3">3</div>
                                        <h2 class="text-xl font-semibold text-gray-800">Confirm Booking</h2>
                                    </div>
                                    
                                    <!-- Booking Summary -->
                                    <div id="bookingSummary" class="bg-blue-50 rounded-lg p-6 mb-6">
                                        <div class="text-center text-gray-600">
                                            <i class="fas fa-info-circle mr-1"></i>
                                            Select a room, date, and time to see booking summary
                                        </div>
                                    </div>
                                    
                                    <div class="flex justify-between items-center">
                                        <button type="button" onclick="navigateTo('rooms')" 
                                                class="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition">
                                            <i class="fas fa-arrow-left mr-2"></i> Back to Rooms
                                        </button>
                                        
                                        <button type="submit" id="submitBooking" disabled
                                                class="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed">
                                            <i class="fas fa-calendar-check mr-2"></i> Confirm Booking
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                        
                        <!-- Help Text -->
                        <div class="bg-gray-50 rounded-lg p-6">
                            <h3 class="font-semibold text-gray-800 mb-3">
                                <i class="fas fa-lightbulb mr-2 text-yellow-500"></i> Booking Tips
                            </h3>
                            <ul class="text-gray-600 space-y-2">
                                <li><i class="fas fa-check-circle text-green-500 mr-2"></i> Book at least 1 hour in advance</li>
                                <li><i class="fas fa-check-circle text-green-500 mr-2"></i> Check room capacity before booking</li>
                                <li><i class="fas fa-check-circle text-green-500 mr-2"></i> Meetings are automatically approved for users</li>
                                <li><i class="fas fa-check-circle text-green-500 mr-2"></i> You can cancel bookings from your dashboard</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <!-- Booking Script -->
                <script type="module">
                    import { rooms } from './modules/rooms.js';
                    import { booking } from './modules/booking.js';
                    
                    // State for booking
                    let selectedRoomId = null;
                    let selectedDate = null;
                    let selectedTime = null;
                    
                    document.addEventListener('DOMContentLoaded', async () => {
                        // Load rooms for selection
                        await renderRoomSelection();
                        
                        // Generate calendar
                        generateCalendar();
                        
                        // Generate time slots
                        generateTimeSlots();
                        
                        // Setup form submission
                        setupBookingForm();
                    });
                    
                    async function renderRoomSelection() {
                        const roomSelection = document.getElementById('roomSelection');
                        const roomsList = await rooms.getAllRooms();
                        
                        if (roomsList.length === 0) {
                            roomSelection.innerHTML = \`
                                <div class="col-span-2 text-center py-8">
                                    <i class="fas fa-door-closed text-3xl text-gray-300 mb-3"></i>
                                    <h3 class="text-lg font-semibold text-gray-700 mb-1">No Rooms Available</h3>
                                    <p class="text-gray-500">All rooms are currently booked.</p>
                                </div>
                            \`;
                            return;
                        }
                        
                        roomSelection.innerHTML = roomsList.map(room => \`
                            <label class="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                <input type="radio" name="room" value="\${room.id}" class="hidden" 
                                       onchange="selectRoom('\${room.id}')">
                                <div class="flex items-center w-full">
                                    <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                                        <i class="fas fa-door-open text-blue-600 text-xl"></i>
                                    </div>
                                    <div class="flex-grow">
                                        <div class="font-semibold text-gray-800">\${room.name}</div>
                                        <div class="text-sm text-gray-600">Capacity: \${room.capacity} people</div>
                                    </div>
                                    <div class="status-badge \${room.status === 'available' ? 'status-available' : 'status-booked'} ml-2">
                                        \${room.status === 'available' ? 'Available' : 'Booked'}
                                    </div>
                                </div>
                            </label>
                        \`).join('');
                    }
                    
                    function selectRoom(roomId) {
                        selectedRoomId = roomId;
                        updateBookingSummary();
                    }
                    
                    function generateCalendar() {
                        const calendar = document.getElementById('calendar');
                        const today = new Date();
                        
                        let calendarHTML = \`
                            <div class="flex justify-between items-center mb-4">
                                <button onclick="prevMonth()" class="text-gray-600 hover:text-gray-800">
                                    <i class="fas fa-chevron-left"></i>
                                </button>
                                <h3 class="font-semibold text-gray-800">\${today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
                                <button onclick="nextMonth()" class="text-gray-600 hover:text-gray-800">
                                    <i class="fas fa-chevron-right"></i>
                                </button>
                            </div>
                            <div class="grid grid-cols-7 gap-1 mb-2">
                                \${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => \`
                                    <div class="text-center text-sm font-medium text-gray-500 py-1">\${day}</div>
                                \`).join('')}
                            </div>
                            <div class="grid grid-cols-7 gap-1" id="calendarDays">
                                <!-- Days will be generated by JavaScript -->
                            </div>
                        \`;
                        
                        calendar.innerHTML = calendarHTML;
                        renderCalendarDays(today);
                    }
                    
                    function renderCalendarDays(date) {
                        const year = date.getFullYear();
                        const month = date.getMonth();
                        
                        // Get first day of month
                        const firstDay = new Date(year, month, 1);
                        const startingDay = firstDay.getDay(); // 0 = Sunday
                        
                        // Get days in month
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        
        // Get today's date for comparison
        const today = new Date();
        const isToday = (day) => {
            return day === today.getDate() && 
                   month === today.getMonth() && 
                   year === today.getFullYear();
        };
        
        let daysHTML = '';
        
        // Empty cells for days before the first day of month
        for (let i = 0; i < startingDay; i++) {
            daysHTML += \`<div class="calendar-day calendar-day-empty"></div>\`;
        }
        
        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayClass = \`calendar-day \${isToday(day) ? 'today' : ''} \${selectedDate && selectedDate.getDate() === day && selectedDate.getMonth() === month && selectedDate.getFullYear() === year ? 'selected' : ''}\`;
            
            daysHTML += \`
                <div class="\${dayClass}" onclick="selectDate(\${day}, \${month}, \${year})">
                    \${day}
                </div>
            \`;
        }
        
        document.getElementById('calendarDays').innerHTML = daysHTML;
    }
    
    function selectDate(day, month, year) {
        selectedDate = new Date(year, month, day);
        updateBookingSummary();
        
        // Re-render calendar to show selected date
        renderCalendarDays(selectedDate);
    }
    
    function prevMonth() {
        if (!selectedDate) selectedDate = new Date();
        selectedDate.setMonth(selectedDate.getMonth() - 1);
        renderCalendarDays(selectedDate);
    }
    
    function nextMonth() {
        if (!selectedDate) selectedDate = new Date();
        selectedDate.setMonth(selectedDate.getMonth() + 1);
        renderCalendarDays(selectedDate);
    }
    
    function generateTimeSlots() {
        const timeSlots = document.getElementById('timeSlots');
        const slots = [];
        
        // Generate time slots from 8 AM to 8 PM
        for (let hour = 8; hour <= 20; hour++) {
            const time = \`\${hour.toString().padStart(2, '0')}:00\`;
            slots.push(time);
            
            if (hour < 20) {
                const halfHour = \`\${hour.toString().padStart(2, '0')}:30\`;
                slots.push(halfHour);
            }
        }
        
        timeSlots.innerHTML = slots.map(time => \`
            <button type="button" onclick="selectTime('\${time}')" 
                    class="py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition \${selectedTime === time ? 'bg-blue-100 border-blue-500 text-blue-700' : 'text-gray-700'}">
                \${time}
            </button>
        \`).join('');
    }
    
    function selectTime(time) {
        selectedTime = time;
        updateBookingSummary();
        
        // Update UI to show selected time
        document.querySelectorAll('#timeSlots button').forEach(btn => {
            if (btn.textContent === time) {
                btn.classList.add('bg-blue-100', 'border-blue-500', 'text-blue-700');
            } else {
                btn.classList.remove('bg-blue-100', 'border-blue-500', 'text-blue-700');
            }
        });
    }
    
    function updateBookingSummary() {
        const bookingSummary = document.getElementById('bookingSummary');
        const submitButton = document.getElementById('submitBooking');
        
        if (selectedRoomId && selectedDate && selectedTime) {
            // Get room details
            const room = rooms.getRoomById(selectedRoomId);
            
            bookingSummary.innerHTML = \`
                <h4 class="font-semibold text-gray-800 mb-3">Booking Summary</h4>
                <div class="grid md:grid-cols-3 gap-4">
                    <div class="bg-white p-4 rounded-lg">
                        <div class="text-sm text-gray-500 mb-1">Room</div>
                        <div class="font-semibold">\${room?.name || 'N/A'}</div>
                        <div class="text-sm text-gray-600">Capacity: \${room?.capacity || 'N/A'} people</div>
                    </div>
                    <div class="bg-white p-4 rounded-lg">
                        <div class="text-sm text-gray-500 mb-1">Date</div>
                        <div class="font-semibold">\${selectedDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                    </div>
                    <div class="bg-white p-4 rounded-lg">
                        <div class="text-sm text-gray-500 mb-1">Time</div>
                        <div class="font-semibold">\${selectedTime}</div>
                        <div class="text-sm text-gray-600">Duration: 1 hour</div>
                    </div>
                </div>
            \`;
            
            submitButton.disabled = false;
        } else {
            bookingSummary.innerHTML = \`
                <div class="text-center text-gray-600">
                    <i class="fas fa-info-circle mr-1"></i>
                    Select a room, date, and time to see booking summary
                </div>
            \`;
            submitButton.disabled = true;
        }
    }
    
    function setupBookingForm() {
        const form = document.getElementById('bookingForm');
        
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!selectedRoomId || !selectedDate || !selectedTime) {
                alert('Please select room, date, and time');
                return;
            }
            
            const meetingTitle = document.getElementById('meetingTitle').value.trim() || 'Untitled Meeting';
            const attendees = parseInt(document.getElementById('attendees').value) || 1;
            
            // Get room details
            const room = rooms.getRoomById(selectedRoomId);
            
            if (!room) {
                alert('Selected room not found');
                return;
            }
            
            if (attendees > room.capacity) {
                alert(\`This room can only accommodate \${room.capacity} people. Please select a different room or reduce attendees.\`);
                return;
            }
            
            // Create booking
            const bookingData = {
                roomId: selectedRoomId,
                roomName: room.name,
                date: selectedDate.toISOString().split('T')[0], // YYYY-MM-DD
                time: selectedTime,
                title: meetingTitle,
                attendees: attendees
            };
            
            const success = await booking.createBooking(bookingData);
            
            if (success) {
                alert('Booking created successfully!');
                navigateTo('dashboard-user');
            } else {
                alert('Failed to create booking. Please try again.');
            }
        });
    }
    
    // Make functions available globally
    window.selectRoom = selectRoom;
    window.selectDate = selectDate;
    window.selectTime = selectTime;
    window.prevMonth = prevMonth;
    window.nextMonth = nextMonth;
                </script>
            </div>
        `;
    },

    createDashboardUserPage() {
        return `
            <div class="fade-in">
                <!-- Header -->
                <div class="bg-white border-b">
                    <div class="container mx-auto px-4 py-6">
                        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <h1 class="text-2xl md:text-3xl font-bold text-gray-800">My Bookings</h1>
                                <p class="text-gray-600 mt-1">View and manage your meeting room bookings</p>
                            </div>
                            <button onclick="navigateTo('booking')" 
                                    class="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition">
                                <i class="fas fa-plus mr-2"></i> New Booking
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- Dashboard Content -->
                <div class="container mx-auto px-4 py-8">
                    <div class="grid lg:grid-cols-3 gap-8">
                        <!-- Booking List -->
                        <div class="lg:col-span-2">
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                                <div class="border-b border-gray-200 p-6">
                                    <h2 class="text-xl font-semibold text-gray-800">Upcoming Bookings</h2>
                                    <p class="text-gray-600 text-sm mt-1">Your scheduled meetings</p>
                                </div>
                                
                                <div id="userBookings" class="divide-y divide-gray-100">
                                    <!-- Bookings will be loaded dynamically -->
                                    <div class="p-8 text-center text-gray-500">
                                        <i class="fas fa-spinner fa-spin text-2xl mb-4"></i>
                                        <p>Loading your bookings...</p>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Past Bookings -->
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mt-8">
                                <div class="border-b border-gray-200 p-6">
                                    <h2 class="text-xl font-semibold text-gray-800">Past Bookings</h2>
                                    <p class="text-gray-600 text-sm mt-1">Your previous meetings</p>
                                </div>
                                
                                <div id="pastBookings" class="divide-y divide-gray-100">
                                    <!-- Past bookings will be loaded dynamically -->
                                    <div class="p-8 text-center text-gray-500">
                                        <i class="fas fa-history text-2xl mb-4"></i>
                                        <p>No past bookings found</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Sidebar -->
                        <div class="space-y-6">
                            <!-- Stats Card -->
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                                <h3 class="font-semibold text-gray-800 mb-4">Booking Stats</h3>
                                <div class="space-y-4">
                                    <div class="flex justify-between items-center">
                                        <span class="text-gray-600">Upcoming</span>
                                        <span id="upcomingCount" class="font-semibold text-blue-600">0</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-gray-600">Past</span>
                                        <span id="pastCount" class="font-semibold text-gray-600">0</span>
                                    </div>
                                    <div class="flex justify-between items-center">
                                        <span class="text-gray-600">Cancelled</span>
                                        <span id="cancelledCount" class="font-semibold text-gray-600">0</span>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Quick Actions -->
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                                <h3 class="font-semibold text-gray-800 mb-4">Quick Actions</h3>
                                <div class="space-y-3">
                                    <button onclick="navigateTo('rooms')" 
                                            class="w-full flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                                        <div class="flex items-center">
                                            <i class="fas fa-door-open text-blue-600 mr-3"></i>
                                            <span>Browse Rooms</span>
                                        </div>
                                        <i class="fas fa-chevron-right text-gray-400"></i>
                                    </button>
                                    <button onclick="navigateTo('booking')" 
                                            class="w-full flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                                        <div class="flex items-center">
                                            <i class="fas fa-calendar-plus text-green-600 mr-3"></i>
                                            <span>New Booking</span>
                                        </div>
                                        <i class="fas fa-chevron-right text-gray-400"></i>
                                    </button>
                                </div>
                            </div>
                            
                            <!-- Help Card -->
                            <div class="bg-blue-50 rounded-xl border border-blue-100 p-6">
                                <h3 class="font-semibold text-blue-800 mb-3">
                                    <i class="fas fa-question-circle mr-2"></i> Need Help?
                                </h3>
                                <p class="text-blue-700 text-sm mb-4">Having trouble with your bookings?</p>
                                <button class="w-full bg-white text-blue-600 border border-blue-200 py-2 rounded-lg font-medium hover:bg-blue-50 transition">
                                    Contact Support
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- User Bookings Script -->
                <script type="module">
                    import { booking } from './modules/booking.js';
                    import { auth } from './modules/auth.js';
                    
                    document.addEventListener('DOMContentLoaded', async () => {
                        await loadUserBookings();
                    });
                    
                    async function loadUserBookings() {
                        const userBookingsContainer = document.getElementById('userBookings');
                        const pastBookingsContainer = document.getElementById('pastBookings');
                        
                        const currentUser = auth.getCurrentUser();
                        if (!currentUser) {
                            userBookingsContainer.innerHTML = \`
                                <div class="p-8 text-center">
                                    <i class="fas fa-exclamation-triangle text-3xl text-yellow-500 mb-4"></i>
                                    <h3 class="text-lg font-semibold text-gray-700 mb-2">Not Logged In</h3>
                                    <p class="text-gray-600 mb-4">Please login to view your bookings</p>
                                    <button onclick="navigateTo('login')" class="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium">
                                        Go to Login
                                    </button>
                                </div>
                            \`;
                            return;
                        }
                        
                        const bookings = await booking.getUserBookings(currentUser.id);
                        
                        // Separate upcoming and past bookings
                        const today = new Date().toISOString().split('T')[0];
                        const upcoming = [];
                        const past = [];
                        
                        bookings.forEach(booking => {
                            if (booking.date >= today) {
                                upcoming.push(booking);
                            } else {
                                past.push(booking);
                            }
                        });
                        
                        // Update stats
                        document.getElementById('upcomingCount').textContent = upcoming.length;
                        document.getElementById('pastCount').textContent = past.length;
                        document.getElementById('cancelledCount').textContent = bookings.filter(b => b.status === 'cancelled').length;
                        
                        // Render upcoming bookings
                        if (upcoming.length === 0) {
                            userBookingsContainer.innerHTML = \`
                                <div class="p-8 text-center">
                                    <i class="fas fa-calendar-times text-3xl text-gray-300 mb-4"></i>
                                    <h3 class="text-lg font-semibold text-gray-700 mb-2">No Upcoming Bookings</h3>
                                    <p class="text-gray-600 mb-4">You don't have any scheduled meetings</p>
                                    <button onclick="navigateTo('booking')" class="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium">
                                        Book a Room
                                    </button>
                                </div>
                            \`;
                        } else {
                            userBookingsContainer.innerHTML = upcoming.map(booking => \`
                                <div class="p-6 hover:bg-gray-50 transition">
                                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div>
                                            <div class="flex items-center mb-2">
                                                <h4 class="font-semibold text-gray-800 text-lg">\${booking.title}</h4>
                                                <div class="status-badge \${getStatusClass(booking.status)} ml-3">
                                                    \${booking.status}
                                                </div>
                                            </div>
                                            <div class="text-gray-600">
                                                <i class="fas fa-door-open mr-2"></i>
                                                <span class="font-medium">\${booking.roomName}</span>
                                                • \${booking.date} at \${booking.time}
                                            </div>
                                            <div class="text-gray-600 mt-1">
                                                <i class="fas fa-users mr-2"></i>
                                                \${booking.attendees} attendees
                                            </div>
                                        </div>
                                        <div class="flex space-x-3">
                                            \${booking.status === 'pending' || booking.status === 'approved' ? \`
                                                <button onclick="cancelBooking('\${booking.id}')" 
                                                        class="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition">
                                                    Cancel
                                                </button>
                                            \` : ''}
                                            <button onclick="viewBookingDetails('\${booking.id}')" 
                                                    class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition">
                                                Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            \`).join('');
                        }
                        
                        // Render past bookings
                        if (past.length === 0) {
                            pastBookingsContainer.innerHTML = \`
                                <div class="p-8 text-center">
                                    <i class="fas fa-history text-3xl text-gray-300 mb-4"></i>
                                    <p class="text-gray-600">No past bookings found</p>
                                </div>
                            \`;
                        } else {
                            pastBookingsContainer.innerHTML = past.map(booking => \`
                                <div class="p-4">
                                    <div class="flex justify-between items-start">
                                        <div>
                                            <h5 class="font-medium text-gray-800">\${booking.title}</h5>
                                            <div class="text-sm text-gray-600 mt-1">
                                                \${booking.roomName} • \${booking.date} at \${booking.time}
                                            </div>
                                        </div>
                                        <div class="status-badge \${getStatusClass(booking.status)}">
                                            \${booking.status}
                                        </div>
                                    </div>
                                </div>
                            \`).join('');
                        }
                    }
                    
                    function getStatusClass(status) {
                        switch(status) {
                            case 'approved': return 'status-approved';
                            case 'pending': return 'status-pending';
                            case 'rejected': return 'status-rejected';
                            case 'cancelled': return 'status-rejected';
                            default: return 'status-pending';
                        }
                    }
                    
                    async function cancelBooking(bookingId) {
                        if (confirm('Are you sure you want to cancel this booking?')) {
                            const success = await booking.cancelBooking(bookingId);
                            if (success) {
                                alert('Booking cancelled successfully');
                                loadUserBookings();
                            } else {
                                alert('Failed to cancel booking');
                            }
                        }
                    }
                    
                    function viewBookingDetails(bookingId) {
                        alert('Booking details for ID: ' + bookingId + '\\n\\nThis feature would show detailed booking information in a full implementation.');
                    }
                    
                    window.cancelBooking = cancelBooking;
                    window.viewBookingDetails = viewBookingDetails;
                </script>
            </div>
        `;
    },

    createDashboardAdminPage() {
        return `
            <div class="fade-in">
                <!-- Header -->
                <div class="bg-white border-b">
                    <div class="container mx-auto px-4 py-6">
                        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <h1 class="text-2xl md:text-3xl font-bold text-gray-800">Admin Dashboard</h1>
                                <p class="text-gray-600 mt-1">Manage all bookings and monitor room usage</p>
                            </div>
                            <div class="flex items-center space-x-4">
                                <button onclick="exportBookings()" 
                                        class="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition">
                                    <i class="fas fa-download mr-2"></i> Export
                                </button>
                                <button onclick="refreshDashboard()" 
                                        class="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition">
                                    <i class="fas fa-sync-alt mr-2"></i> Refresh
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Dashboard Content -->
                <div class="container mx-auto px-4 py-8">
                    <!-- Stats Cards -->
                    <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                            <div class="flex justify-between items-start">
                                <div>
                                    <div class="text-2xl font-bold text-gray-800" id="totalBookings">0</div>
                                    <div class="text-gray-600">Total Bookings</div>
                                </div>
                                <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <i class="fas fa-calendar-alt text-blue-600 text-xl"></i>
                                </div>
                            </div>
                        </div>
                        <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                            <div class="flex justify-between items-start">
                                <div>
                                    <div class="text-2xl font-bold text-gray-800" id="pendingBookings">0</div>
                                    <div class="text-gray-600">Pending Approval</div>
                                </div>
                                <div class="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                                    <i class="fas fa-clock text-yellow-600 text-xl"></i>
                                </div>
                            </div>
                        </div>
                        <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                            <div class="flex justify-between items-start">
                                <div>
                                    <div class="text-2xl font-bold text-gray-800" id="availableRooms">0</div>
                                    <div class="text-gray-600">Available Rooms</div>
                                </div>
                                <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                    <i class="fas fa-door-open text-green-600 text-xl"></i>
                                </div>
                            </div>
                        </div>
                        <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                            <div class="flex justify-between items-start">
                                <div>
                                    <div class="text-2xl font-bold text-gray-800" id="todayBookings">0</div>
                                    <div class="text-gray-600">Today's Bookings</div>
                                </div>
                                <div class="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                    <i class="fas fa-calendar-day text-purple-600 text-xl"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="grid lg:grid-cols-3 gap-8">
                        <!-- Booking Management -->
                        <div class="lg:col-span-2">
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                                <div class="border-b border-gray-200 p-6">
                                    <h2 class="text-xl font-semibold text-gray-800">Booking Management</h2>
                                    <p class="text-gray-600 text-sm mt-1">Approve, reject, or manage all bookings</p>
                                </div>
                                
                                <!-- Tabs -->
                                <div class="border-b border-gray-200">
                                    <div class="flex">
                                        <button onclick="showAdminTab('pending')" 
                                                class="px-6 py-3 border-b-2 border-blue-600 text-blue-600 font-medium">
                                            Pending
                                        </button>
                                        <button onclick="showAdminTab('upcoming')" 
                                                class="px-6 py-3 text-gray-600 font-medium hover:text-gray-800">
                                            Upcoming
                                        </button>
                                        <button onclick="showAdminTab('all')" 
                                                class="px-6 py-3 text-gray-600 font-medium hover:text-gray-800">
                                            All Bookings
                                        </button>
                                    </div>
                                </div>
                                
                                <!-- Bookings Table -->
                                <div id="adminBookingsTable" class="overflow-x-auto">
                                    <div class="p-8 text-center text-gray-500">
                                        <i class="fas fa-spinner fa-spin text-2xl mb-4"></i>
                                        <p>Loading bookings...</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Sidebar -->
                        <div class="space-y-6">
                            <!-- Room Status -->
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                                <h3 class="font-semibold text-gray-800 mb-4">Room Status</h3>
                                <div id="roomStatusList" class="space-y-3">
                                    <!-- Room status will be loaded dynamically -->
                                    <div class="text-center py-4 text-gray-500">
                                        <i class="fas fa-spinner fa-spin text-sm mb-1"></i>
                                        <p class="text-sm">Loading room status...</p>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Quick Actions -->
                            <div class="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                                <h3 class="font-semibold text-gray-800 mb-4">Quick Actions</h3>
                                <div class="space-y-3">
                                    <button onclick="addNewRoom()" 
                                            class="w-full flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                                        <div class="flex items-center">
                                            <i class="fas fa-plus-circle text-green-600 mr-3"></i>
                                            <span>Add New Room</span>
                                        </div>
                                        <i class="fas fa-chevron-right text-gray-400"></i>
                                    </button>
                                    <button onclick="manageUsers()" 
                                            class="w-full flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                                        <div class="flex items-center">
                                            <i class="fas fa-users-cog text-blue-600 mr-3"></i>
                                            <span>Manage Users</span>
                                        </div>
                                        <i class="fas fa-chevron-right text-gray-400"></i>
                                    </button>
                                    <button onclick="viewReports()" 
                                            class="w-full flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                                        <div class="flex items-center">
                                            <i class="fas fa-chart-bar text-purple-600 mr-3"></i>
                                            <span>View Reports</span>
                                        </div>
                                        <i class="fas fa-chevron-right text-gray-400"></i>
                                    </button>
                                </div>
                            </div>
                            
                            <!-- System Info -->
                            <div class="bg-gray-50 rounded-xl border border-gray-200 p-6">
                                <h3 class="font-semibold text-gray-800 mb-4">System Information</h3>
                                <div class="space-y-3 text-sm">
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Last Updated</span>
                                        <span class="font-medium" id="lastUpdated">Just now</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Total Users</span>
                                        <span class="font-medium" id="totalUsers">0</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">System Version</span>
                                        <span class="font-medium">v1.0.0</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Admin Dashboard Script -->
                <script type="module">
                    import { admin } from './modules/admin.js';
                    import { rooms } from './modules/rooms.js';
                    
                    let currentAdminTab = 'pending';
                    
                    document.addEventListener('DOMContentLoaded', async () => {
                        await loadAdminDashboard();
                    });
                    
                    async function loadAdminDashboard() {
                        // Load stats
                        await loadStats();
                        
                        // Load bookings table
                        await loadAdminBookings(currentAdminTab);
                        
                        // Load room status
                        await loadRoomStatus();
                        
                        // Update last updated time
                        document.getElementById('lastUpdated').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    }
                    
                    async function loadStats() {
                        const stats = await admin.getDashboardStats();
                        
                        document.getElementById('totalBookings').textContent = stats.totalBookings || 0;
                        document.getElementById('pendingBookings').textContent = stats.pendingBookings || 0;
                        document.getElementById('availableRooms').textContent = stats.availableRooms || 0;
                        document.getElementById('todayBookings').textContent = stats.todayBookings || 0;
                        document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
                    }
                    
                    async function loadAdminBookings(tab) {
                        const tableContainer = document.getElementById('adminBookingsTable');
                        tableContainer.innerHTML = \`
                            <div class="p-8 text-center text-gray-500">
                                <i class="fas fa-spinner fa-spin text-2xl mb-4"></i>
                                <p>Loading bookings...</p>
                            </div>
                        \`;
                        
                        const bookings = await admin.getAllBookings();
                        
                        let filteredBookings = bookings;
                        
                        switch(tab) {
                            case 'pending':
                                filteredBookings = bookings.filter(b => b.status === 'pending');
                                break;
                            case 'upcoming':
                                const today = new Date().toISOString().split('T')[0];
                                filteredBookings = bookings.filter(b => b.date >= today && b.status === 'approved');
                                break;
                            case 'all':
                                // Show all bookings
                                break;
                        }
                        
                        if (filteredBookings.length === 0) {
                            tableContainer.innerHTML = \`
                                <div class="p-12 text-center">
                                    <i class="fas fa-inbox text-4xl text-gray-300 mb-4"></i>
                                    <h3 class="text-lg font-semibold text-gray-700 mb-2">No Bookings Found</h3>
                                    <p class="text-gray-600">No bookings match the current filter</p>
                                </div>
                            \`;
                            return;
                        }
                        
                        tableContainer.innerHTML = \`
                            <table class="w-full">
                                <thead class="bg-gray-50">
                                    <tr>
                                        <th class="text-left p-4 text-sm font-medium text-gray-700">Room</th>
                                        <th class="text-left p-4 text-sm font-medium text-gray-700">User</th>
                                        <th class="text-left p-4 text-sm font-medium text-gray-700">Date & Time</th>
                                        <th class="text-left p-4 text-sm font-medium text-gray-700">Status</th>
                                        <th class="text-left p-4 text-sm font-medium text-gray-700">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-gray-100">
                                    \${filteredBookings.map(booking => \`
                                        <tr class="hover:bg-gray-50">
                                            <td class="p-4">
                                                <div class="font-medium text-gray-800">\${booking.roomName}</div>
                                                <div class="text-sm text-gray-600">\${booking.attendees} attendees</div>
                                            </td>
                                            <td class="p-4">
                                                <div class="font-medium text-gray-800">\${booking.userName}</div>
                                                <div class="text-sm text-gray-600">\${booking.userEmail || 'No email'}</div>
                                            </td>
                                            <td class="p-4">
                                                <div class="font-medium text-gray-800">\${booking.date}</div>
                                                <div class="text-sm text-gray-600">\${booking.time}</div>
                                            </td>
                                            <td class="p-4">
                                                <div class="status-badge \${getStatusClass(booking.status)}">
                                                    \${booking.status}
                                                </div>
                                            </td>
                                            <td class="p-4">
                                                <div class="flex space-x-2">
                                                    \${booking.status === 'pending' ? \`
                                                        <button onclick="approveBooking('\${booking.id}')" 
                                                                class="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200 transition">
                                                            Approve
                                                        </button>
                                                        <button onclick="rejectBooking('\${booking.id}')" 
                                                                class="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200 transition">
                                                            Reject
                                                        </button>
                                                    \` : ''}
                                                    <button onclick="viewAdminBookingDetails('\${booking.id}')" 
                                                            class="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition">
                                                        View
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    \`).join('')}
                                </tbody>
                            </table>
                        \`;
                    }
                    
                    async function loadRoomStatus() {
                        const roomStatusList = document.getElementById('roomStatusList');
                        const roomsList = await rooms.getAllRooms();
                        
                        if (roomsList.length === 0) {
                            roomStatusList.innerHTML = \`
                                <div class="text-center py-4 text-gray-500">
                                    <p>No rooms configured</p>
                                </div>
                            \`;
                            return;
                        }
                        
                        roomStatusList.innerHTML = roomsList.map(room => \`
                            <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                <div>
                                    <div class="font-medium text-gray-800">\${room.name}</div>
                                    <div class="text-sm text-gray-600">Capacity: \${room.capacity}</div>
                                </div>
                                <div class="status-badge \${room.status === 'available' ? 'status-available' : 'status-booked'}">
                                    \${room.status === 'available' ? 'Available' : 'Booked'}
                                </div>
                            </div>
                        \`).join('');
                    }
                    
                    function getStatusClass(status) {
                        switch(status) {
                            case 'approved': return 'status-approved';
                            case 'pending': return 'status-pending';
                            case 'rejected': return 'status-rejected';
                            case 'cancelled': return 'status-rejected';
                            default: return 'status-pending';
                        }
                    }
                    
                    function showAdminTab(tab) {
                        currentAdminTab = tab;
                        loadAdminBookings(tab);
                        
                        // Update tab UI
                        document.querySelectorAll('#adminDashboard .border-b button').forEach((btn, index) => {
                            if (index === 0 && tab === 'pending') {
                                btn.classList.add('border-blue-600', 'text-blue-600');
                                btn.classList.remove('text-gray-600');
                            } else if (index === 1 && tab === 'upcoming') {
                                btn.classList.add('border-blue-600', 'text-blue-600');
                                btn.classList.remove('text-gray-600');
                            } else if (index === 2 && tab === 'all') {
                                btn.classList.add('border-blue-600', 'text-blue-600');
                                btn.classList.remove('text-gray-600');
                            } else {
                                btn.classList.remove('border-blue-600', 'text-blue-600');
                                btn.classList.add('text-gray-600');
                            }
                        });
                    }
                    
                    async function approveBooking(bookingId) {
                        const success = await admin.approveBooking(bookingId);
                        if (success) {
                            alert('Booking approved successfully');
                            loadAdminDashboard();
                        } else {
                            alert('Failed to approve booking');
                        }
                    }
                    
                    async function rejectBooking(bookingId) {
                        const reason = prompt('Please enter a reason for rejection:');
                        if (reason === null) return; // User cancelled
                        
                        const success = await admin.rejectBooking(bookingId, reason);
                        if (success) {
                            alert('Booking rejected successfully');
                            loadAdminDashboard();
                        } else {
                            alert('Failed to reject booking');
                        }
                    }
                    
                    function viewAdminBookingDetails(bookingId) {
                        alert('Admin booking details for ID: ' + bookingId + '\\n\\nThis feature would show detailed booking information with admin controls in a full implementation.');
                    }
                    
                    function exportBookings() {
                        alert('Export functionality would generate a CSV/Excel file of all bookings in a full implementation.');
                    }
                    
                    function refreshDashboard() {
                        loadAdminDashboard();
                    }
                    
                    function addNewRoom() {
                        alert('Add new room functionality would open a form to create a new room in a full implementation.');
                    }
                    
                    function manageUsers() {
                        alert('User management functionality would open a user management interface in a full implementation.');
                    }
                    
                    function viewReports() {
                        alert('Reports functionality would show analytics and reports in a full implementation.');
                    }
                    
                    // Make functions available globally
                    window.showAdminTab = showAdminTab;
                    window.approveBooking = approveBooking;
                    window.rejectBooking = rejectBooking;
                    window.viewAdminBookingDetails = viewAdminBookingDetails;
                    window.exportBookings = exportBookings;
                    window.refreshDashboard = refreshDashboard;
                    window.addNewRoom = addNewRoom;
                    window.manageUsers = manageUsers;
                    window.viewReports = viewReports;
                </script>
            </div>
        `;
    },

    createNotFoundPage() {
        return `
            <div class="min-h-screen flex items-center justify-center bg-gray-50 p-4 fade-in">
                <div class="text-center">
                    <div class="text-6xl font-bold text-blue-600 mb-4">404</div>
                    <h1 class="text-3xl font-bold text-gray-800 mb-4">Page Not Found</h1>
                    <p class="text-gray-600 mb-8 max-w-md mx-auto">The page you're looking for doesn't exist or has been moved.</p>
                    <div class="space-x-4">
                        <button onclick="navigateTo('home')" 
                                class="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                            <i class="fas fa-home mr-2"></i> Go Home
                        </button>
                        <button onclick="window.history.back()" 
                                class="bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition">
                            <i class="fas fa-arrow-left mr-2"></i> Go Back
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    createAccessDeniedPage() {
        return `
            <div class="min-h-screen flex items-center justify-center bg-gray-50 p-4 fade-in">
                <div class="text-center">
                    <div class="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <i class="fas fa-lock text-red-600 text-3xl"></i>
                    </div>
                    <h1 class="text-3xl font-bold text-gray-800 mb-4">Access Denied</h1>
                    <p class="text-gray-600 mb-8 max-w-md mx-auto">You don't have permission to access this page. Please contact an administrator if you believe this is an error.</p>
                    <div class="space-x-4">
                        <button onclick="navigateTo('home')" 
                                class="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                            <i class="fas fa-home mr-2"></i> Go Home
                        </button>
                        <button onclick="navigateTo('dashboard-user')" 
                                class="bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition">
                            <i class="fas fa-user mr-2"></i> My Dashboard
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    createErrorPage() {
        return `
            <div class="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div class="text-center">
                    <div class="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <i class="fas fa-exclamation-triangle text-yellow-600 text-3xl"></i>
                    </div>
                    <h1 class="text-3xl font-bold text-gray-800 mb-4">Something Went Wrong</h1>
                    <p class="text-gray-600 mb-8 max-w-md mx-auto">We're having trouble loading the page. Please try again later.</p>
                    <button onclick="location.reload()" 
                            class="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                        <i class="fas fa-redo mr-2"></i> Reload Page
                    </button>
                </div>
            </div>
        `;
    },

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};

// Export the router
export { router };

// Navigation function
export function navigateTo(pageId) {
    window.location.hash = pageId;
    router.navigate(pageId);
}