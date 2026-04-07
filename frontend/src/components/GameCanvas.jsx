import React, { useEffect, useRef } from 'react';
import PixiManager from '../game/PixiManager';

const GameCanvas = ({ socket, userId, username, avatarColor, users }) => {
  const containerRef = useRef(null);
  const pixiManagerRef = useRef(null);

  useEffect(() => {
    let pixiManager = null;

    const initPixi = async () => {
      if (containerRef.current && !pixiManagerRef.current) {
        pixiManager = new PixiManager(containerRef.current, userId, username, avatarColor);
        pixiManagerRef.current = pixiManager;
        
        await pixiManager.init();
        pixiManager.setSocket(socket);

        // Add self
        pixiManager.addPlayer(userId, username, avatarColor, 400, 300, true);

        // Add existing users
        Object.values(users).forEach(u => {
          pixiManager.addPlayer(u.userId, u.username, u.avatarColor, u.position.x, u.position.y);
        });
      }
    };

    initPixi();

    return () => {
      if (pixiManagerRef.current) {
        pixiManagerRef.current.destroy();
        pixiManagerRef.current = null;
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="canvas-container" id="game-canvas" />
  );
};

export default GameCanvas;
