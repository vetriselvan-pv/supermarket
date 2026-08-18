import * as productController from '../controllers/product.controller';

export default async function productRoutes(fastify: any, options: any) {
  // Admin and WarehouseManager can create products
  fastify.post('/', { 
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] 
  }, productController.createProduct);
  
  // Everyone authenticated can get products
  fastify.get('/', { preValidation: [fastify.authenticate] }, productController.getAllProducts);

  // Warehouse bulk stock update
  fastify.patch('/:id/stock', {
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])]
  }, productController.updateStock);

  // Bulk upload
  fastify.post('/bulk', {
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])]
  }, productController.bulkCreateProducts);
}

