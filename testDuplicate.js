const mongoose = require('mongoose');
require('dotenv').config();

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    
    const Bus = require('./models/Bus');
    const b1 = await Bus.create({
        busNumber: 'TEST-123',
        name: 'Test Bus',
        capacity: 40,
        seatLayout: { rows: 10, columns: 4 },
        route: 'SHJ',
        driver: '60d5ecb54d6e9f16d8a2a0a2', // fake ID
        departureTime: '10:00',
        startTime: '09:30'
    });
    console.log('Created B1');

    const b2 = await Bus.create({
        busNumber: 'TEST-123',
        name: 'Test Bus 2',
        capacity: 40,
        seatLayout: { rows: 10, columns: 4 },
        route: 'DXB',
        driver: '60d5ecb54d6e9f16d8a2a0a2', // fake ID
        departureTime: '11:00',
        startTime: '10:30'
    });
    console.log('Created B2');

    await Bus.deleteMany({ busNumber: 'TEST-123' });
    
    process.exit(0);
  } catch (error) {
    console.error('ERROR OCCURRED:');
    console.error(error.message);
    if (error.code) console.error('Code:', error.code);
    if (error.keyPattern) console.error('KeyPattern:', error.keyPattern);
    await mongoose.connection.db.collection('buses').deleteMany({ busNumber: 'TEST-123' });
    process.exit(1);
  }
}

run();
