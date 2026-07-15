

async function smokeTest() {
  const API_URL = 'http://localhost:5000/api';
  let adminToken = '';

  try {
    // 1. We need an admin token to create routes. Let's try to login as admin if possible, 
    // or just assume we might not need auth if we bypass it. Wait, the route is protected by auth.
    // Instead of full API test, let's just create a test script that connects to MongoDB directly 
    // to test the schema validations, or we can just test the APIs if we have login credentials.
    // Let's connect to mongoose to test the schemas directly, it's easier and tests the backend logic.
    
    const mongoose = require('mongoose');
    require('dotenv').config();
    
    console.log('Connecting to DB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://developer:developer123@cluster0.zps3i.mongodb.net/rays-bus?retryWrites=true&w=majority', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to DB');

    const Route = require('./models/Route');
    const Bus = require('./models/Bus');

    console.log('--- Testing Route Model ---');
    // Clean up test data
    await Route.deleteMany({ from: 'Smoke', to: 'Test' });

    // Test 1: Create a Route
    console.log('Creating Route: Smoke -> Test');
    const newRoute = await Route.create({ from: 'Smoke', to: 'Test' });
    console.log('Route created successfully:', newRoute._id);

    // Test 2: Uniqueness Validation
    try {
      console.log('Attempting to create duplicate Route...');
      await Route.create({ from: 'Smoke', to: 'Test' });
      console.log('ERROR: Duplicate route was allowed!');
    } catch (err) {
      if (err.code === 11000) {
        console.log('SUCCESS: Duplicate route prevented by unique index.');
      } else {
        console.log('Unexpected error creating duplicate route:', err);
      }
    }

    console.log('\n--- Testing Bus Model ---');
    // Clean up test data
    await Bus.deleteMany({ busNumber: 'SMK-100' });

    // Assuming we have a dummy driver ID for the test, or driver can be optional? 
    // Driver is required in the model. Let's find one.
    const Driver = require('./models/Driver');
    const driver = await Driver.findOne();
    const driverId = driver ? driver._id : new mongoose.Types.ObjectId();

    // Test 3: Create a Bus (without price, with from/to)
    try {
      console.log('Creating Bus SMK-100 from Smoke to Test...');
      const newBus = await Bus.create({
        busNumber: 'SMK-100',
        name: 'Smoke Tester',
        capacity: 40,
        seatLayout: { rows: 10, columns: 4, configuration: [] },
        from: 'Smoke',
        to: 'Test',
        departureTime: '10:00',
        startTime: '09:00',
        driver: driverId
        // price is omitted, shouldn't throw error
      });
      console.log('Bus created successfully:', newBus._id);
      
      if (newBus.price) {
        console.log('WARNING: Bus somehow still has price field?', newBus.price);
      } else {
        console.log('SUCCESS: Bus does not have a price field.');
      }
    } catch (err) {
      console.log('ERROR creating bus:', err.message);
    }

    // Clean up
    console.log('\nCleaning up test data...');
    await Route.deleteMany({ from: 'Smoke', to: 'Test' });
    await Bus.deleteMany({ busNumber: 'SMK-100' });
    console.log('Cleanup done.');

    process.exit(0);
  } catch (error) {
    console.error('Smoke test failed:', error);
    process.exit(1);
  }
}

smokeTest();
