import Customer from '../models/Customer.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getAllCustomers = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    reply.send(customers);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error fetching customers', error: err.message });
  }
};

export const createCustomer = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const customer = new Customer(request.body);
    await customer.save();
    
    if ((request.server as any).io) {
      (request.server as any).io.emit('customer_created', customer);
    }
    
    reply.code(201).send(customer);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error creating customer', error: err.message });
  }
};
