// modules/booking.js
import { auth } from './auth.js';
import { rooms } from './rooms.js';

const booking = {
    bookings: [],

    async init() {
        // Load bookings from localStorage or initialize with defaults
        const storedBookings = localStorage.getItem('roombook_bookings');
        
        if (storedBookings) {
            this.bookings = JSON.parse(storedBookings);
        } else {
            // Initialize with demo bookings
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const dayAfterTomorrow = new Date(today);
            dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
            
            this.bookings = [
                {
                    id: '1',
                    userId: '1',
                    userName: 'John Doe',
                    roomId: '3',
                    roomName: 'Board Room',
                    date: today.toISOString().split('T')[0],
                    time: '10:00',
                    title: 'Quarterly Planning',
                    attendees: 8,
                    status: 'approved',
                    createdAt: new Date().toISOString()
                },
                {
                    id: '2',
                    userId: '2',
                    userName: 'Jane Smith',
                    roomId: '6',
                    roomName: 'Creative Studio',
                    date: today.toISOString().split('T')[0],
                    time: '14:00',
                    title: 'Product Launch',
                    attendees: 12,
                    status: 'approved',
                    createdAt: new Date().toISOString()
                },
                {
                    id: '3',
                    userId: '4',
                    userName: 'Bob Johnson',
                    roomId: '1',
                    roomName: 'Conference Room A',
                    date: tomorrow.toISOString().split('T')[0],
                    time: '09:00',
                    title: 'Team Sync',
                    attendees: 6,
                    status: 'pending',
                    createdAt: new Date().toISOString()
                },
                {
                    id: '4',
                    userId: '1',
                    userName: 'John Doe',
                    roomId: '2',
                    roomName: 'Conference Room B',
                    date: dayAfterTomorrow.toISOString().split('T')[0],
                    time: '13:30',
                    title: 'Client Presentation',
                    attendees: 5,
                    status: 'pending',
                    createdAt: new Date().toISOString()
                }
            ];
            this.saveBookings();
        }
    },

    async getAllBookings() {
        await this.init();
        return this.bookings;
    },

    async getUserBookings(userId) {
        await this.init();
        return this.bookings.filter(booking => booking.userId === userId);
    },

    async createBooking(bookingData) {
        await this.init();
        
        const currentUser = auth.getCurrentUser();
        if (!currentUser) {
            alert('You must be logged in to create a booking.');
            return false;
        }
        
        // Check for booking conflicts
        const hasConflict = this.checkBookingConflict(
            bookingData.roomId,
            bookingData.date,
            bookingData.time
        );
        
        if (hasConflict) {
            alert('This room is already booked at the selected time. Please choose a different time or room.');
            return false;
        }
        
        // Create new booking
        const newId = (this.bookings.length + 1).toString();
        const newBooking = {
            id: newId,
            userId: currentUser.id,
            userName: currentUser.name,
            roomId: bookingData.roomId,
            roomName: bookingData.roomName,
            date: bookingData.date,
            time: bookingData.time,
            title: bookingData.title,
            attendees: bookingData.attendees,
            status: 'pending',
            createdAt: new Date().toISOString()
        };
        
        this.bookings.push(newBooking);
        this.saveBookings();
        
        // Update room status to booked
        rooms.updateRoomStatus(bookingData.roomId, 'booked');
        
        return true;
    },

    checkBookingConflict(roomId, date, time) {
        // Simple conflict checking - in a real app, this would be more sophisticated
        return this.bookings.some(booking => 
            booking.roomId === roomId &&
            booking.date === date &&
            booking.time === time &&
            (booking.status === 'approved' || booking.status === 'pending')
        );
    },

    async cancelBooking(bookingId) {
        await this.init();
        
        const bookingIndex = this.bookings.findIndex(b => b.id === bookingId);
        if (bookingIndex === -1) {
            alert('Booking not found.');
            return false;
        }
        
        const currentUser = auth.getCurrentUser();
        const booking = this.bookings[bookingIndex];
        
        // Check if user owns the booking or is admin
        if (currentUser.id !== booking.userId && currentUser.role !== 'admin') {
            alert('You are not authorized to cancel this booking.');
            return false;
        }
        
        // Update booking status
        this.bookings[bookingIndex].status = 'cancelled';
        this.saveBookings();
        
        // Update room status back to available
        rooms.updateRoomStatus(booking.roomId, 'available');
        
        return true;
    },

    saveBookings() {
        localStorage.setItem('roombook_bookings', JSON.stringify(this.bookings));
    },

    // For admin functionality
    async approveBooking(bookingId) {
        await this.init();
        
        const bookingIndex = this.bookings.findIndex(b => b.id === bookingId);
        if (bookingIndex === -1) return false;
        
        this.bookings[bookingIndex].status = 'approved';
        this.saveBookings();
        return true;
    },

    async rejectBooking(bookingId, reason) {
        await this.init();
        
        const bookingIndex = this.bookings.findIndex(b => b.id === bookingId);
        if (bookingIndex === -1) return false;
        
        this.bookings[bookingIndex].status = 'rejected';
        this.bookings[bookingIndex].rejectionReason = reason;
        
        // Update room status back to available
        const booking = this.bookings[bookingIndex];
        rooms.updateRoomStatus(booking.roomId, 'available');
        
        this.saveBookings();
        return true;
    },

    getBookingById(bookingId) {
        return this.bookings.find(b => b.id === bookingId);
    }
};

export { booking };