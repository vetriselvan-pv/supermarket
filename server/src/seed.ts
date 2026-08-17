import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from './models/User.model';

dotenv.config();

const seedUsers = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/super-market';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding');

    // Check if admin exists
    const adminExists = await User.findOne({ username: 'admin' });
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      const admin = new User({
        username: 'admin',
        password: hashedPassword,
        role: 'Admin',
      });
      await admin.save();
      console.log('Admin user created (username: admin, password: admin123)');
    } else {
      console.log('Admin user already exists');
    }

    // Check if cashier exists
    const cashierExists = await User.findOne({ username: 'cashier' });
    if (!cashierExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('cashier123', salt);
      const cashier = new User({
        username: 'cashier',
        password: hashedPassword,
        role: 'Cashier',
      });
      await cashier.save();
      console.log('Cashier user created (username: cashier, password: cashier123)');
    } else {
      console.log('Cashier user already exists');
    }

    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedUsers();
