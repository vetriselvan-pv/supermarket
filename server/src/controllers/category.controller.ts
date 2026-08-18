import Category from '../models/Category.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const createCategory = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const { name, description, isActive } = request.body as any;
    
    const existing = await Category.findOne({ name });
    if (existing) {
      return reply.code(400).send({ message: 'Category already exists' });
    }

    const category = new Category({ name, description, isActive });
    await category.save();
    
    reply.code(201).send(category);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error creating category', error: err.message });
  }
};

export const getAllCategories = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    reply.send(categories);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error fetching categories', error: err.message });
  }
};

export const updateCategory = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const { id } = request.params as any;
    const updates = request.body as any;
    
    const category = await Category.findByIdAndUpdate(id, updates, { new: true });
    if (!category) {
      return reply.code(404).send({ message: 'Category not found' });
    }
    
    reply.send(category);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error updating category', error: err.message });
  }
};

export const deleteCategory = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const { id } = request.params as any;
    
    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      return reply.code(404).send({ message: 'Category not found' });
    }
    
    reply.send({ message: 'Category deleted successfully' });
  } catch (err: any) {
    reply.code(500).send({ message: 'Error deleting category', error: err.message });
  }
};
