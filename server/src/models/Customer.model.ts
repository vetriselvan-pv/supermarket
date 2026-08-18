import mongoose from 'mongoose';

const CustomerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String },
  loyaltyPoints: { type: Number, default: 0 },
  creditBalance: { type: Number, default: 0 },
  dob: { type: Date }
}, { timestamps: true });

export default mongoose.model('Customer', CustomerSchema);
