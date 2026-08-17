import * as returnController from '../controllers/return.controller';

export default async function returnRoutes(fastify: any, options: any) {
  fastify.get('/', { preValidation: [fastify.authenticate] }, returnController.getAllReturns);
  fastify.post('/', { preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] }, returnController.processReturn);
}
