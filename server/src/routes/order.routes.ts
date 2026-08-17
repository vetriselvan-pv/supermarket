import * as orderController from '../controllers/order.controller';

export default async function orderRoutes(fastify: any, options: any) {
  fastify.post('/', { preValidation: [fastify.authenticate] }, orderController.createOrder);
  fastify.get('/', { preValidation: [fastify.authenticate] }, orderController.getAllOrders);
}
