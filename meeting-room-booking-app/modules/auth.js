// modules/auth.js
const auth = {
    currentUser: null,
    users: [],

    async init() {
        // Load users from localStorage or initialize with defaults
        const storedUsers = localStorage.getItem('roombook_users');
        const storedCurrentUser = localStorage.getItem('roombook_current_user');
        
        if (storedUsers) {
            this.users = JSON.parse(storedUsers);
        } else {
            // Initialize with some demo users
            this.users = [
                { id: '1', name: 'John Doe', email: 'john@example.com', role: 'user' },
                { id: '2', name: 'Jane Smith', email: 'jane@example.com', role: 'user' },
                { id: '3', name: 'Admin User', email: 'admin@example.com', role: 'admin' },
                { id: '4', name: 'Bob Johnson', email: 'bob@example.com', role: 'user' }
            ];
            this.saveUsers();
        }
        
        if (storedCurrentUser) {
            this.currentUser = JSON.parse(storedCurrentUser);
        }
    },

    async login(username, role) {
        try {
            // Check if user exists
            let user = this.users.find(u => u.name === username && u.role === role);
            
            if (!user) {
                // Create new user if doesn't exist
                const newUserId = (this.users.length + 1).toString();
                user = {
                    id: newUserId,
                    name: username,
                    email: `${username.toLowerCase().replace(/\s+/g, '')}@example.com`,
                    role: role
                };
                
                this.users.push(user);
                this.saveUsers();
            }
            
            // Set as current user
            this.currentUser = user;
            localStorage.setItem('roombook_current_user', JSON.stringify(user));
            
            // Update UI
            if (window.router && window.router.updateAuthLink) {
                window.router.updateAuthLink();
            }
            
            return true;
        } catch (error) {
            console.error('Login error:', error);
            return false;
        }
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('roombook_current_user');
        
        // Update UI
        if (window.router && window.router.updateAuthLink) {
            window.router.updateAuthLink();
        }
        
        // Redirect to login page
        if (window.navigateTo) {
            window.navigateTo('login');
        }
        
        return true;
    },

    getCurrentUser() {
        return this.currentUser;
    },

    getUserById(id) {
        return this.users.find(user => user.id === id);
    },

    getAllUsers() {
        return this.users;
    },

    saveUsers() {
        localStorage.setItem('roombook_users', JSON.stringify(this.users));
    },

    // For admin functionality
    updateUser(userId, updates) {
        const userIndex = this.users.findIndex(u => u.id === userId);
        if (userIndex !== -1) {
            this.users[userIndex] = { ...this.users[userIndex], ...updates };
            this.saveUsers();
            return true;
        }
        return false;
    },

    deleteUser(userId) {
        const initialLength = this.users.length;
        this.users = this.users.filter(u => u.id !== userId);
        this.saveUsers();
        return this.users.length < initialLength;
    }
};

export { auth };