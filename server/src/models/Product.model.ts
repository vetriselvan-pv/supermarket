import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 },
  category: { type: String },
  sku: { type: String, unique: true, required: true },
  costPrice: { type: Number },
  mrp: { type: Number },
  taxPercentage: { type: Number, default: 0 },
  reorderLevel: { type: Number, default: 10 },
  warningQuantity: { type: Number }
}, { timestamps: true });

export default mongoose.model('Product', ProductSchema);
