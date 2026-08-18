import Order from '../models/Order.model';
import Product from '../models/Product.model';
import Customer from '../models/Customer.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const createOrder = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const { items, tax, customerId, shiftId, discountTotal, paymentMode } = request.body as any;
    const user = request.user as any;

    if (!items || items.length === 0) {
      return reply.code(400).send({ message: 'Order must have items' });
    }

    let totalAmount = 0;
    const processedItems = [];

    // Process each item and deduct stock
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return reply
          .code(404)
          .send({ message: `Product ${item.productId} not found` });
      }
      if (product.stock < item.quantity) {
        return reply
          .code(400)
          .send({ message: `Insufficient stock for ${product.name}` });
      }

      // Deduct stock
      product.stock -= item.quantity;
      await product.save();

      const subtotal = product.price * item.quantity;
      totalAmount += subtotal;

      processedItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        subtotal,
      });

      // Emit stock update for real-time tracking
      if ((request.server as any).io) {
        (request.server as any).io.emit('stock_updated', {
          productId: product._id,
          newStock: product.stock,
          reason: 'Order Checkout',
        });
      }
    }

    const grandTotal = totalAmount + (tax || 0) - (discountTotal || 0);
    const invoiceNo = `INV-${Date.now()}`;

    const order = new Order({
      cashierId: user.id,
      customerId: customerId || undefined,
      shiftId: shiftId || undefined,
      invoiceNo,
      items: processedItems,
      totalAmount,
      tax: tax || 0,
      discountTotal: discountTotal || 0,
      grandTotal,
      paymentMode: paymentMode || 'Cash',
    });

    await order.save();

    // Award loyalty points if customer exists (1 point per dollar)
    if (customerId) {
      const customer = await Customer.findById(customerId);
      if (customer) {
        customer.loyaltyPoints += Math.floor(grandTotal);
        await customer.save();
      }
    }

    // Emit order creation event
    if ((request.server as any).io) {
      (request.server as any).io.emit('order_created', order);
    }

    reply.code(201).send(order);
  } catch (err: any) {
    request.log.error(err);
    reply
      .code(500)
      .send({ message: 'Error creating order', error: err.message });
  }
};

export const getAllOrders = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100);
    reply.send(orders);
  } catch (err) {
    reply.code(500).send({ message: 'Error fetching orders' });
  }
};
