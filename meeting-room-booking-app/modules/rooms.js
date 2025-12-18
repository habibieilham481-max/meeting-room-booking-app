// modules/rooms.js
const rooms = {
    rooms: [],

    async init() {
        // Load rooms from localStorage or initialize with defaults
        const storedRooms = localStorage.getItem('roombook_rooms');
        
        if (storedRooms) {
            this.rooms = JSON.parse(storedRooms);
        } else {
            // Initialize with demo rooms
            this.rooms = [
                { id: '1', name: 'Conference Room A', capacity: 10, status: 'available', facilities: ['Projector', 'Video Conference', 'Whiteboard'], nextAvailable: '10:00 AM' },
                { id: '2', name: 'Conference Room B', capacity: 8, status: 'available', facilities: ['Projector', 'Whiteboard'], nextAvailable: 'Available now' },
                { id: '3', name: 'Board Room', capacity: 12, status: 'booked', facilities: ['Video Conference', 'Phone System', 'Smart TV'], nextAvailable: '2:00 PM' },
                { id: '4', name: 'Meeting Room 1', capacity: 4, status: 'available', facilities: ['Monitor', 'Whiteboard'], nextAvailable: 'Available now' },
                { id: '5', name: 'Meeting Room 2', capacity: 6, status: 'available', facilities: ['Projector', 'Monitor'], nextAvailable: '11:30 AM' },
                { id: '6', name: 'Creative Studio', capacity: 15, status: 'booked', facilities: ['Video Conference', 'Smart TV', 'Sound System'], nextAvailable: '4:00 PM' }
            ];
            this.saveRooms();
        }
    },

    async getAllRooms() {
        await this.init();
        return this.rooms;
    },

    getRoomById(id) {
        return this.rooms.find(room => room.id === id);
    },

    async bookRoom(roomId) {
        const room = this.getRoomById(roomId);
        if (!room || room.status !== 'available') {
            alert('This room is not available for booking.');
            return false;
        }
        
        // In a real app, this would navigate to booking page with room pre-selected
        if (window.navigateTo) {
            window.navigateTo('booking');
        }
        
        return true;
    },

    updateRoomStatus(roomId, status) {
        const room = this.getRoomById(roomId);
        if (room) {
            room.status = status;
            this.saveRooms();
            return true;
        }
        return false;
    },

    saveRooms() {
        localStorage.setItem('roombook_rooms', JSON.stringify(this.rooms));
    },

    // For admin functionality
    addRoom(roomData) {
        const newId = (this.rooms.length + 1).toString();
        const newRoom = {
            id: newId,
            ...roomData,
            status: 'available'
        };
        
        this.rooms.push(newRoom);
        this.saveRooms();
        return newRoom;
    },

    updateRoom(roomId, updates) {
        const roomIndex = this.rooms.findIndex(r => r.id === roomId);
        if (roomIndex !== -1) {
            this.rooms[roomIndex] = { ...this.rooms[roomIndex], ...updates };
            this.saveRooms();
            return true;
        }
        return false;
    },

    deleteRoom(roomId) {
        const initialLength = this.rooms.length;
        this.rooms = this.rooms.filter(r => r.id !== roomId);
        this.saveRooms();
        return this.rooms.length < initialLength;
    }
};

export { rooms };