import Product from '../models/Product.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getAllProducts = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const products = await Product.find();
    reply.send(products);
  } catch (err) {
    reply.code(500).send({ message: 'Error fetching products' });
  }
};

export const createProduct = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const product = new Product(request.body);
    await product.save();

    // Emit real-time event to all connected clients
    if ((request.server as any).io) {
      (request.server as any).io.emit('product_created', product);
    }

    reply.code(201).send(product);
  } catch (err: any) {
    reply
      .code(500)
      .send({ message: 'Error creating product', error: err.message });
  }
};

export const updateStock = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const { id } = request.params as any;
    const { quantityToAdd } = request.body as any;

    if (!quantityToAdd || typeof quantityToAdd !== 'number') {
      return reply.code(400).send({ message: 'Invalid quantity' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return reply.code(404).send({ message: 'Product not found' });
    }

    product.stock += quantityToAdd;
    await product.save();

    // Emit real-time event to all connected clients
    if ((request.server as any).io) {
      (request.server as any).io.emit('stock_updated', {
        productId: product._id,
        newStock: product.stock,
        reason: 'Warehouse Restock',
      });
    }

    reply.send(product);
  } catch (err: any) {
    reply
      .code(500)
      .send({ message: 'Error updating stock', error: err.message });
  }
};
