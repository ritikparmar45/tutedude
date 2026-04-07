import React, { useState, useEffect, useRef } from 'react';
import { Send, X, MessageSquare, Users } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Helper for Tailwind classes
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const ChatPanel = ({ socket, proximityUsers, userId, username }) => {
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [messages, setMessages] = useState({});
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data) => {
      setMessages(prev => {
        const roomMsgs = prev[data.roomId] || [];
        return {
          ...prev,
          [data.roomId]: [...roomMsgs, data]
        };
      });
    };

    socket.on('newMessage', handleNewMessage);
    return () => socket.off('newMessage', handleNewMessage);
  }, [socket]);

  useEffect(() => {
    // If we have proximity users, select the first one as active if none selected
    if (proximityUsers.length > 0 && !activeRoomId) {
      setActiveRoomId(proximityUsers[0].roomId);
    } else if (proximityUsers.length === 0) {
      setActiveRoomId(null);
    }
    
    // Check if current active room still exists
    if (activeRoomId && !proximityUsers.find(u => u.roomId === activeRoomId)) {
      setActiveRoomId(proximityUsers.length > 0 ? proximityUsers[0].roomId : null);
    }
  }, [proximityUsers, activeRoomId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeRoomId]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !activeRoomId) return;

    const msgData = {
      roomId: activeRoomId,
      message: inputValue,
      senderId: userId,
      username: username,
      timestamp: new Date()
    };

    socket.emit('sendMessage', msgData);
    
    // Add locally immediately
    setMessages(prev => {
      const roomMsgs = prev[activeRoomId] || [];
      return {
        ...prev,
        [activeRoomId]: [...roomMsgs, msgData]
      };
    });

    setInputValue('');
  };

  if (proximityUsers.length === 0) return null;

  return (
    <div className={cn(
      "fixed bottom-6 right-6 w-96 max-h-[500px] flex flex-col bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl transition-all duration-300 z-50 overflow-hidden",
      !isOpen ? "h-14" : "h-[500px]"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-slate-800/50 border-b border-slate-700 cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-sky-400" />
          <span className="font-semibold text-white">Proximity Chat</span>
          <span className="ml-2 px-2 py-0.5 text-xs bg-sky-500/20 text-sky-400 rounded-full border border-sky-500/30">
            {proximityUsers.length} Near
          </span>
        </div>
        <button className="text-slate-400 hover:text-white">
          {isOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
        </button>
      </div>

      {isOpen && (
        <>
          {/* User Tabs */}
          <div className="flex gap-2 p-2 bg-slate-950/30 border-b border-slate-800 overflow-x-auto scrollbar-hide">
            {proximityUsers.map((u) => (
              <button
                key={u.roomId}
                onClick={() => setActiveRoomId(u.roomId)}
                className={cn(
                  "px-3 py-1 text-sm rounded-lg border whitespace-nowrap transition-colors",
                  activeRoomId === u.roomId 
                    ? "bg-sky-500 border-sky-400 text-white" 
                    : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"
                )}
              >
                {u.otherUsername}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {activeRoomId && (messages[activeRoomId] || []).length > 0 ? (
              messages[activeRoomId].map((m, idx) => (
                <div key={idx} className={cn("flex flex-col", m.senderId === userId ? "items-end" : "items-start")}>
                  <div className="text-[10px] text-slate-500 mb-1 px-1">
                    {m.username} • {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className={cn(
                    "px-3 py-2 rounded-2xl max-w-[85%] text-sm",
                    m.senderId === userId 
                      ? "bg-sky-600 text-white rounded-tr-none" 
                      : "bg-slate-800 text-slate-200 rounded-tl-none"
                  )}>
                    {m.message}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3 opacity-50">
                <Users className="w-10 h-10" />
                <p className="text-sm">Start chatting with nearby travelers</p>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="p-4 bg-slate-800/30 border-t border-slate-700 flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-white"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || !activeRoomId}
              className="bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:hover:bg-sky-500 text-white rounded-xl p-2 transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default ChatPanel;
