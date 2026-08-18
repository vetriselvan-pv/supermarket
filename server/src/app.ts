import Fastify, { type FastifyRequest, type FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import dotenv from 'dotenv';
import connectDB from './config/db';
import authRoutes from './routes/auth.routes';
import orderRoutes from './routes/order.routes';
import customerRoutes from './routes/customer.routes';
import supplierRoutes from './routes/supplier.routes';
import shiftRoutes from './routes/shift.routes';
import returnRoutes from './routes/return.routes';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';

const fastify = Fastify({ logger: true });

// Load env vars
dotenv.config();

// Connect to database
connectDB();

// Register plugins
fastify.register(cors, {
  origin: '*',
});

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'supersecretkey',
});

// Decorate request with user info from token
fastify.decorate(
  'authenticate',
  async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  }
);

// Middleware for role based access
fastify.decorate('authorize', (roles: string[]) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const user = request.user as { role: string };
      if (!roles.includes(user.role)) {
        return reply
          .code(403)
          .send({ message: 'Forbidden: Insufficient privileges' });
      }
    } catch (err) {
      reply.send(err);
    }
  };
});

// Register Routes
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(productRoutes, { prefix: '/api/products' });
fastify.register(orderRoutes, { prefix: '/api/orders' });
fastify.register(customerRoutes, { prefix: '/api/customers' });
fastify.register(supplierRoutes, { prefix: '/api/suppliers' });
fastify.register(shiftRoutes, { prefix: '/api/shifts' });
fastify.register(returnRoutes, { prefix: '/api/returns' });
fastify.register(categoryRoutes, { prefix: '/api/categories' });

// Default route
fastify.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
  return { message: 'Supermarket API is running' };
});

export default fastify;
