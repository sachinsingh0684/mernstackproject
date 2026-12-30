import 'dotenv/config';
import http from 'node:http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

async function start() {
  try {
    await connectDB();

    const httpServer = http.createServer(app);
    const io = new Server(httpServer, {
      cors: { origin: CLIENT_URL, methods: ['GET', 'POST', 'PATCH', 'DELETE'] },
    });

    app.set('io', io);

    io.on('connection', (socket) => {
      socket.on('room:subscribe', (code) => {
        if (code) socket.join(String(code).toUpperCase());
      });

      socket.on('room:ping', ({ code, member }) => {
        if (code && member) {
          socket.to(String(code).toUpperCase()).emit('room:memberMoved', member);
        }
      });

      socket.on('room:sos', ({ code, name, lat, lng }) => {
        if (code) {
          io.to(String(code).toUpperCase()).emit('room:sosAlert', { name, lat, lng, at: Date.now() });
        }
      });
    });

    httpServer.listen(PORT, () => {
      console.log(`PulseMap API + Socket.io live on http://localhost:${PORT}`);
    });

    const shutdown = () => {
      httpServer.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
}

start();
