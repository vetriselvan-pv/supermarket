import Supplier from '../models/Supplier.model';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const getAllSuppliers = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 });
    reply.send(suppliers);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error fetching suppliers', error: err.message });
  }
};

export const createSupplier = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const supplier = new Supplier(request.body);
    await supplier.save();
    reply.code(201).send(supplier);
  } catch (err: any) {
    reply.code(500).send({ message: 'Error creating supplier', error: err.message });
  }
};
