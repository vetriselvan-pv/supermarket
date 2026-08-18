import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
  subtotal: { type: Number, required: true }
});

const OrderSchema = new mongoose.Schema({
  cashierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
  invoiceNo: { type: String, unique: true, sparse: true },
  items: [OrderItemSchema],
  totalAmount: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  discountTotal: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  paymentMode: { type: String, enum: ['Cash', 'Card', 'Digital Wallet', 'Split'], default: 'Cash' },
  status: { type: String, enum: ['Completed', 'Refunded'], default: 'Completed' }
}, { timestamps: true });

export default mongoose.model('Order', OrderSchema);
