import Product from '../models/Product.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

const generateInternalBarcode = () => `INT-${Math.floor(100000 + Math.random() * 900000)}`;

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
    const data: any = request.body;
    
    // Auto-generate sku if omitted
    if (!data.sku) {
      data.sku = generateInternalBarcode();
      // Ensure uniqueness
      while (await Product.findOne({ sku: data.sku })) {
        data.sku = generateInternalBarcode();
      }
    }

    const product = new Product(data);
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

export const bulkCreateProducts = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const productsData: any[] = request.body as any[];
    if (!Array.isArray(productsData)) {
      return reply.code(400).send({ message: 'Payload must be an array' });
    }

    const createdProducts = [];
    const errors = [];

    for (let i = 0; i < productsData.length; i++) {
      const data = productsData[i];
      try {
        if (!data.sku) {
          data.sku = generateInternalBarcode();
          while (await Product.findOne({ sku: data.sku })) {
            data.sku = generateInternalBarcode();
          }
        } else {
          // Check duplicate SKU
          const existingSku = await Product.findOne({ sku: data.sku });
          if (existingSku) {
             errors.push({ row: i + 1, message: `SKU ${data.sku} already exists` });
             continue;
          }
        }

        const product = new Product(data);
        await product.save();
        createdProducts.push(product);
        
        if ((request.server as any).io) {
          (request.server as any).io.emit('product_created', product);
        }
      } catch (err: any) {
        errors.push({ row: i + 1, message: err.message });
      }
    }

    reply.code(201).send({
      message: 'Bulk upload completed',
      created: createdProducts.length,
      errors
    });
  } catch (err: any) {
    reply.code(500).send({ message: 'Error in bulk upload', error: err.message });
  }
};
