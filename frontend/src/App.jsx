import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import GameCanvas from './components/GameCanvas';
import ChatPanel from './components/ChatPanel';
import { Rocket, User, Palette } from 'lucide-react';

const SOCKET_URL = 'http://localhost:5000';

const App = () => {
  const [socket, setSocket] = useState(null);
  const [userId] = useState(() => localStorage.getItem('vcosmos_userId') || uuidv4());
  const [username, setUsername] = useState(() => localStorage.getItem('vcosmos_username') || '');
  const [avatarColor, setAvatarColor] = useState(() => localStorage.getItem('vcosmos_color') || '#38bdf8');
  const [isJoined, setIsJoined] = useState(false);
  const [users, setUsers] = useState({});
  const [proximityUsers, setProximityUsers] = useState([]);

  useEffect(() => {
    localStorage.setItem('vcosmos_userId', userId);
  }, [userId]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    
    localStorage.setItem('vcosmos_username', username);
    localStorage.setItem('vcosmos_color', avatarColor);

    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join', { userId, username, avatarColor });
      setIsJoined(true);
    });

    newSocket.on('currentUsers', (userList) => {
      const usersMap = {};
      userList.forEach(u => usersMap[u.socketId] = u);
      setUsers(usersMap);
    });

    newSocket.on('userJoined', (user) => {
      setUsers(prev => ({ ...prev, [user.socketId]: user }));
      // Tell Pixi to add player (we'll use a more reactive approach soon)
      window.dispatchEvent(new CustomEvent('pixi:addPlayer', { detail: user }));
    });

    newSocket.on('userMoved', ({ socketId, position }) => {
      setUsers(prev => {
        if (!prev[socketId]) return prev;
        return {
          ...prev,
          [socketId]: { ...prev[socketId], position }
        };
      });
      window.dispatchEvent(new CustomEvent('pixi:updatePlayer', { detail: { socketId, position } }));
    });

    newSocket.on('userLeft', ({ socketId }) => {
      setUsers(prev => {
        const newUsers = { ...prev };
        delete newUsers[socketId];
        return newUsers;
      });
      window.dispatchEvent(new CustomEvent('pixi:removePlayer', { detail: { socketId } }));
    });

    newSocket.on('proximityUpdate', (data) => {
      if (data.type === 'connected') {
        setProximityUsers(prev => [
          ...prev.filter(u => u.otherUserId !== data.otherUserId),
          data
        ]);
      } else {
        setProximityUsers(prev => prev.filter(u => u.otherUserId !== data.otherUserId));
      }
    });

    return () => newSocket.close();
  };

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-cosmos-dark flex items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
        <div className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 bg-sky-500/10 rounded-2xl border border-sky-500/20 mb-4">
              <Rocket className="w-8 h-8 text-sky-400" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white">Virtual Cosmos</h1>
            <p className="text-slate-400">Join the real-time proximity universe</p>
          </div>

          <form onSubmit={handleJoin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <User className="w-4 h-4" /> Explorer Name
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your name..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <Palette className="w-4 h-4" /> Avatar Color
              </label>
              <div className="flex gap-3">
                {['#38bdf8', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6'].map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 ${avatarColor === color ? 'border-white scale-110 shadow-[0_0_15px_rgba(255,255,255,0.3)]' : 'border-transparent'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-sky-500 hover:bg-sky-400 text-white font-bold py-4 rounded-xl shadow-lg shadow-sky-500/20 transition-all active:scale-[0.98]"
            >
              Launch into Cosmos
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <GameCanvas 
        socket={socket} 
        userId={userId} 
        username={username} 
        avatarColor={avatarColor}
        users={users}
      />
      
      {/* UI Overlay */}
      <div className="absolute top-6 left-6 pointer-events-none">
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 px-4 py-2 rounded-xl text-sm text-slate-300 font-medium">
          Connected as <span className="text-sky-400 font-bold">{username}</span>
        </div>
      </div>

      <ChatPanel 
        socket={socket} 
        proximityUsers={proximityUsers} 
        userId={userId} 
        username={username} 
      />

      <div className="absolute bottom-6 left-6 pointer-events-none">
        <div className="bg-slate-800/40 backdrop-blur-sm px-4 py-2 rounded-lg text-xs text-slate-500 border border-slate-800/50">
          Use WASD or Arrow Keys to Move
        </div>
      </div>
    </div>
  );
};

export default App;
