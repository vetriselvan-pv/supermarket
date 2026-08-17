import * as supplierController from '../controllers/supplier.controller';

export default async function supplierRoutes(fastify: any, options: any) {
  fastify.get('/', { preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] }, supplierController.getAllSuppliers);
  fastify.post('/', { preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] }, supplierController.createSupplier);
}
