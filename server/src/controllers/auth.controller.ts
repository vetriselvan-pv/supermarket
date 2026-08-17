import User from '../models/User.model';
import bcrypt from 'bcrypt';
import type { FastifyRequest, FastifyReply } from 'fastify';
import type { RegisterBody, LoginBody } from '../models/auth.interface';

export const register = async (
  request: FastifyRequest<{ Body: RegisterBody }>,
  reply: FastifyReply
) => {
  try {
    const { username, password, role } = request.body;

    // Check if user already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return reply.code(400).send({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const user = new User({
      username,
      password: hashedPassword,
      role: role || 'Cashier',
    });

    await user.save();

    reply.code(201).send({
      message: 'User registered successfully',
      user: { id: user._id, username: user.username, role: user.role },
    });
  } catch (error) {
    request.log.error(error);
    reply.code(500).send({ message: 'Server error during registration' });
  }
};

export const login = async (
  request: FastifyRequest<{ Body: LoginBody }>,
  reply: FastifyReply
) => {
  try {
    const { username, password } = request.body;

    // Find user
    const user = await User.findOne({ username });
    if (!user) {
      return reply.code(401).send({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return reply.code(401).send({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = request.server.jwt.sign({
      id: user._id,
      username: user.username,
      role: user.role,
    });

    reply.send({
      token,
      user: { id: user._id, username: user.username, role: user.role },
    });
  } catch (error) {
    request.log.error(error);
    reply.code(500).send({ message: 'Server error during login' });
  }
};

export const getMe = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const user = await User.findById(
      (request.user as { id: string }).id
    ).select('-password');
    if (!user) {
      return reply.code(404).send({ message: 'User not found' });
    }
    reply.send(user);
  } catch (error) {
    request.log.error(error);
    reply.code(500).send({ message: 'Server error' });
  }
};
