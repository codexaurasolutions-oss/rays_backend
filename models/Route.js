const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  from: {
    type: String,
    required: [true, 'Origin (From) location is required'],
    trim: true
  },
  to: {
    type: String,
    required: [true, 'Destination (To) location is required'],
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

routeSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Ensure a unique route combination
routeSchema.index({ from: 1, to: 1 }, { unique: true });

module.exports = mongoose.model('Route', routeSchema);
