import Shift from '../models/Shift.model';
import Order from '../models/Order.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getShifts = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const shifts = await Shift.find().populate('userId', 'username role').sort({ startTime: -1 });
    reply.send(shifts);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error fetching shifts', error: err.message });
  }
};

export const clockIn = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const user = request.user as any;
    const { openingFloat } = request.body as any || { openingFloat: 0 };
    
    // Check if already active
    const active = await Shift.findOne({ userId: user.id, status: 'Active' });
    if (active) {
      return reply.code(400).send({ message: 'User already clocked in' });
    }

    const shift = new Shift({ userId: user.id, openingFloat });
    await shift.save();
    
    const populatedShift = await shift.populate('userId', 'username role');
    
    if ((request.server as any).io) {
      (request.server as any).io.emit('shift_updated', populatedShift);
    }
    
    reply.code(201).send(populatedShift);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error clocking in', error: err.message });
  }
};

export const clockOut = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const user = request.user as any;
    const { closingCashActual } = request.body as any || { closingCashActual: 0 };
    
    const active = await Shift.findOne({ userId: user.id, status: 'Active' });
    if (!active) {
      return reply.code(400).send({ message: 'User is not clocked in' });
    }

    active.endTime = new Date();
    active.status = 'Completed';
    active.closingCashActual = closingCashActual;

    // Calculate expected cash
    const cashOrders = await Order.find({ shiftId: active._id, paymentMode: 'Cash' });
    const totalCashSales = cashOrders.reduce((sum, order) => sum + order.grandTotal, 0);
    // Note: totalCashRefunds should be subtracted here when Returns are linked to shifts
    active.expectedCash = active.openingFloat + totalCashSales;

    await active.save();
    
    const populatedShift = await active.populate('userId', 'username role');
    
    if ((request.server as any).io) {
      (request.server as any).io.emit('shift_updated', populatedShift);
    }
    
    reply.send(populatedShift);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error clocking out', error: err.message });
  }
};
