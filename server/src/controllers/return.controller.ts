import Return from '../models/Return.model';
import Order from '../models/Order.model';
import Product from '../models/Product.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getAllReturns = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const returns = await Return.find().populate('processedBy', 'username').sort({ createdAt: -1 });
    reply.send(returns);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error fetching returns', error: err.message });
  }
};

export const processReturn = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const { orderId, items, reason } = request.body as any;
    const user = request.user as any;

    const order = await Order.findById(orderId);
    if (!order) {
      return reply.code(404).send({ message: 'Order not found' });
    }
    if (order.status === 'Refunded') {
      return reply.code(400).send({ message: 'Order already refunded' });
    }

    let totalRefund = 0;
    const processedItems = [];

    // For simplicity, we assume full refund of specified items
    for (const returnItem of items) {
      const orderItem = order.items.find((i: any) => i.product.toString() === returnItem.productId);
      if (!orderItem) continue;

      const qtyToReturn = Math.min(returnItem.quantity, orderItem.quantity);
      if (qtyToReturn <= 0) continue;

      const refundAmount = (orderItem.price) * qtyToReturn;
      totalRefund += refundAmount;

      processedItems.push({
        product: returnItem.productId,
        quantity: qtyToReturn,
        refundAmount
      });

      // Add stock back to inventory
      const product = await Product.findById(returnItem.productId);
      if (product) {
        product.stock += qtyToReturn;
        await product.save();

        if ((request.server as any).io) {
          (request.server as any).io.emit('stock_updated', {
            productId: product._id,
            newStock: product.stock,
            reason: 'Order Return'
          });
        }
      }
    }

    const ret = new Return({
      orderId,
      processedBy: user.id,
      items: processedItems,
      totalRefund,
      reason
    });

    await ret.save();
    
    order.status = 'Refunded';
    await order.save();

    reply.code(201).send(ret);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error processing return', error: err.message });
  }
};
