import * as categoryController from '../controllers/category.controller';

export default async function categoryRoutes(fastify: any, options: any) {
  // Admin and WarehouseManager can manage categories
  fastify.post('/', { 
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] 
  }, categoryController.createCategory);
  
  fastify.put('/:id', { 
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] 
  }, categoryController.updateCategory);
  
  fastify.delete('/:id', { 
    preValidation: [fastify.authenticate, fastify.authorize(['Admin', 'WarehouseManager'])] 
  }, categoryController.deleteCategory);

  // Everyone authenticated can view categories
  fastify.get('/', { preValidation: [fastify.authenticate] }, categoryController.getAllCategories);
}
