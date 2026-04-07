const User = require('../models/User');

const PROXIMITY_RADIUS = 150; // Increased a bit for better UX

const socketHandler = (io) => {
  const users = {}; // In-memory cache for performance

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join', async (userData) => {
      const { userId, username, avatarColor } = userData;
      
      // Save or update user in MongoDB
      let user = await User.findOne({ userId });
      if (!user) {
        user = new User({ userId, username, avatarColor });
      } else {
        user.username = username;
        user.avatarColor = avatarColor;
      }
      await user.save();

      // Store in memory
      users[socket.id] = {
        socketId: socket.id,
        userId: user.userId,
        username: user.username,
        position: user.position,
        avatarColor: user.avatarColor,
        nearbyUsers: []
      };

      // Broadcast new user to others
      socket.broadcast.emit('userJoined', users[socket.id]);

      // Send current users to the new user
      socket.emit('currentUsers', Object.values(users).filter(u => u.socketId !== socket.id));
    });

    socket.on('updatePosition', async (position) => {
      if (!users[socket.id]) return;

      users[socket.id].position = position;

      // Broadcast position update
      socket.broadcast.emit('userMoved', {
        socketId: socket.id,
        position
      });

      // Periodic persistence to MongoDB (could be throttled)
      // await User.updateOne({ userId: users[socket.id].userId }, { position });

      // Proximity Detection
      handleProximity(socket, io, users);
    });

    socket.on('sendMessage', (data) => {
      // Data contains { roomId, message }
      // In a real app, we'd verify the user is actually in this room
      socket.to(data.roomId).emit('newMessage', {
        senderId: users[socket.id].userId,
        username: users[socket.id].username,
        message: data.message,
        timestamp: new Date()
      });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      if (users[socket.id]) {
        const userId = users[socket.id].userId;
        const username = users[socket.id].username;
        
        // Clean up proximity rooms
        const currentNearby = users[socket.id].nearbyUsers;
        currentNearby.forEach(otherSocketId => {
          if (users[otherSocketId]) {
            const roomId = getRoomId(socket.id, otherSocketId);
            socket.to(otherSocketId).emit('proximityUpdate', {
              type: 'disconnected',
              otherUserId: userId,
              otherUsername: username
            });
            // Update the other user's nearby list
            users[otherSocketId].nearbyUsers = users[otherSocketId].nearbyUsers.filter(id => id !== socket.id);
          }
        });

        socket.broadcast.emit('userLeft', { socketId: socket.id, userId });
        delete users[socket.id];
      }
    });
  });
};

const handleProximity = (socket, io, users) => {
  const currentPos = users[socket.id].position;
  const socketId = socket.id;

  Object.keys(users).forEach(otherSocketId => {
    if (otherSocketId === socketId) return;

    const otherUser = users[otherSocketId];
    const dx = currentPos.x - otherUser.position.x;
    const dy = currentPos.y - otherUser.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const roomId = getRoomId(socketId, otherSocketId);
    const isNearby = distance < PROXIMITY_RADIUS;
    const wasNearby = users[socketId].nearbyUsers.includes(otherSocketId);

    if (isNearby && !wasNearby) {
      // Join Room
      socket.join(roomId);
      io.sockets.sockets.get(otherSocketId)?.join(roomId);

      // Add to nearby lists
      users[socketId].nearbyUsers.push(otherSocketId);
      users[otherSocketId].nearbyUsers.push(socketId);

      // Notify both
      socket.emit('proximityUpdate', {
        type: 'connected',
        otherUserId: otherUser.userId,
        otherUsername: otherUser.username,
        roomId
      });
      socket.to(otherSocketId).emit('proximityUpdate', {
        type: 'connected',
        otherUserId: users[socketId].userId,
        otherUsername: users[socketId].username,
        roomId
      });
    } else if (!isNearby && wasNearby) {
      // Leave Room
      socket.leave(roomId);
      io.sockets.sockets.get(otherSocketId)?.leave(roomId);

      // Remove from nearby lists
      users[socketId].nearbyUsers = users[socketId].nearbyUsers.filter(id => id !== otherSocketId);
      users[otherSocketId].nearbyUsers = users[otherSocketId].nearbyUsers.filter(id => id !== socketId);

      // Notify both
      socket.emit('proximityUpdate', {
        type: 'disconnected',
        otherUserId: otherUser.userId,
        otherUsername: otherUser.username
      });
      socket.to(otherSocketId).emit('proximityUpdate', {
        type: 'disconnected',
        otherUserId: users[socketId].userId,
        otherUsername: users[socketId].username
      });
    }
  });
};

const getRoomId = (id1, id2) => {
  return [id1, id2].sort().join('_');
};

module.exports = socketHandler;
