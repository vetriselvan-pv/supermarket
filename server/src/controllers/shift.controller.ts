import Shift from '../models/Shift.model';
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
    
    // Check if already active
    const active = await Shift.findOne({ userId: user.id, status: 'Active' });
    if (active) {
      return reply.code(400).send({ message: 'User already clocked in' });
    }

    const shift = new Shift({ userId: user.id });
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
    
    const active = await Shift.findOne({ userId: user.id, status: 'Active' });
    if (!active) {
      return reply.code(400).send({ message: 'User is not clocked in' });
    }

    active.endTime = new Date();
    active.status = 'Completed';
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
