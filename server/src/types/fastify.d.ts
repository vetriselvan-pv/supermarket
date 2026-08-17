import { Server } from 'socket.io';
import { JWT } from '@fastify/jwt';

declare module 'fastify' {
  interface FastifyInstance {
    io: Server;
    authenticate: any;
    authorize: (roles: string[]) => any;
  }
  
  interface FastifyRequest {
    jwtVerify(): Promise<any>;
    user: any;
  }
}
