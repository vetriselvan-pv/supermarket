import * as customerController from '../controllers/customer.controller';

export default async function customerRoutes(fastify: any, options: any) {
  fastify.get('/', { preValidation: [fastify.authenticate] }, customerController.getAllCustomers);
  fastify.post('/', { preValidation: [fastify.authenticate] }, customerController.createCustomer);
}
