import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, maxlength: 100 },
  amountCents: { type: Number, required: true, min: 1 },
  paidBy: { type: String, required: true },
  splitAmong: { type: [String], required: true },
});

const paymentSchema = new mongoose.Schema({
  from: { type: String, required: true },
  to: { type: String, required: true },
  amountCents: { type: Number, required: true, min: 1 },
});

const tripSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Trip name is required'], trim: true, maxlength: 60 },
    members: { type: [String], required: true },
    expenses: [expenseSchema],
    payments: [paymentSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
