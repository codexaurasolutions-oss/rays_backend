const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const agentSchema = new mongoose.Schema({
  companyName: String,
  contactPerson: String,
  email: { type: String, unique: true },
  phone: String,
  password: String,
  tradeLicense: String,
  address: String,
  discountPercentage: { type: Number, default: 0 },
  isApproved: { type: Boolean, default: true },
  isBlocked: { type: Boolean, default: false },
  walletBalance: { type: Number, default: 0 },
  productPricing: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now }
});

async function createAgent() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Use existing Agent model if exists
    let Agent;
    try {
      Agent = mongoose.model('Agent');
    } catch {
      Agent = mongoose.model('Agent', agentSchema);
    }

    // Check if already exists
    const existing = await Agent.findOne({ email: 'agent@rays.com' });
    if (existing) {
      // Update password and discount
      const hashed = await bcrypt.hash('pass123', 10);
      await Agent.findByIdAndUpdate(existing._id, {
        password: hashed,
        discountPercentage: 20,
        isApproved: true,
        isBlocked: false
      });
      console.log('✅ Agent updated — Email: agent@rays.com | Pass: pass123 | Discount: 20%');
    } else {
      const hashed = await bcrypt.hash('pass123', 10);
      await Agent.create({
        companyName: 'Rays Agent',
        contactPerson: 'Agent User',
        email: 'agent@rays.com',
        phone: '+971500000000',
        password: hashed,
        tradeLicense: 'TL-RAYS-001',
        address: 'Dubai, UAE',
        discountPercentage: 20,
        isApproved: true,
        isBlocked: false,
        walletBalance: 0
      });
      console.log('✅ Agent created — Email: agent@rays.com | Pass: pass123 | Discount: 20%');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

createAgent();
