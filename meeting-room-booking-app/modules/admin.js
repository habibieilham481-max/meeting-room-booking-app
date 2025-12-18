// Admin Module
class Admin {
    constructor() {
        this.adminUsers = [];
    }

    addAdmin(user) {
        this.adminUsers.push(user);
    }

    removeAdmin(userId) {
        this.adminUsers = this.adminUsers.filter(user => user.id !== userId);
    }

    getAdmins() {
        return this.adminUsers;
    }

    isAdmin(userId) {
        return this.adminUsers.some(user => user.id === userId);
    }

    getStatistics() {
        // Get app statistics
        return {
            totalRooms: rooms.getRooms().length,
            totalBookings: booking.getBookings().length
        };
    }
}

const admin = new Admin();
