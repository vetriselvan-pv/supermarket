import { Server } from 'socket.io';
import app from './app';
const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    // Initialize Socket.io on the raw Node HTTP server provided by Fastify
    const io = new Server(app.server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    app.decorate('io', io); // make io accessible inside routes

    await app.listen({ port: Number(PORT), host: '0.0.0.0' });

    io.on('connection', (socket) => {
      app.log.info(`Client connected: ${socket.id}`);
      
      socket.on('disconnect', () => {
        app.log.info(`Client disconnected: ${socket.id}`);
      });
    });

    app.log.info(`Server running on port ${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
