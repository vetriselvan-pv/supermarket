import mongoose from 'mongoose';

const SupplierSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  contactPerson: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String },
  taxId: { type: String },
  outstandingBalance: { type: Number, default: 0 },
  activeOrders: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model('Supplier', SupplierSchema);
