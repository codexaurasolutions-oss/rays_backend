const mongoose = require('mongoose');
require('dotenv').config();

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    
    const collection = mongoose.connection.db.collection('buses');
    const indexes = await collection.indexes();
    console.log('Current indexes:', indexes);
    
    const hasBusNumberIndex = indexes.some(idx => idx.name === 'busNumber_1');
    if (hasBusNumberIndex) {
        await collection.dropIndex('busNumber_1');
        console.log('Dropped index busNumber_1');
    } else {
        console.log('Index busNumber_1 not found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

run();
