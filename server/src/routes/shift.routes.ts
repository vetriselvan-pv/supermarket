import * as shiftController from '../controllers/shift.controller';

export default async function shiftRoutes(fastify: any, options: any) {
  fastify.get('/', { preValidation: [fastify.authenticate] }, shiftController.getShifts);
  fastify.post('/clockin', { preValidation: [fastify.authenticate] }, shiftController.clockIn);
  fastify.post('/clockout', { preValidation: [fastify.authenticate] }, shiftController.clockOut);
}
