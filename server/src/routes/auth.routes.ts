import * as authController from '../controllers/auth.controller';

export default async function authRoutes(fastify: any, options: any) {
  fastify.post('/register', authController.register);
  fastify.post('/login', authController.login);
  
  fastify.get('/me', { preValidation: [fastify.authenticate] }, authController.getMe);
}

