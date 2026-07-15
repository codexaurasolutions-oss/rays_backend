const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });
const connectDatabase = require('./config/database');
const Agent = require('./models/Agent');

const runTest = async () => {
    await connectDatabase();
    
    // Find an agent
    const agent = await Agent.findOne({ isApproved: true });
    if (!agent) {
        console.log("No approved agents found");
        process.exit(0);
    }
    
    console.log("Agent:", agent.companyName, "Balance:", agent.wallet.balance);
    console.log("If an Admin posts to /api/admin/agent-bookings with agentId:", agent._id);
    console.log("It will trigger agentController.createBooking which has the following code:");
    console.log("agent.wallet.balance -= price;");
    console.log("agent.wallet.transactions.push({ type: 'debit', ... })");
    
    process.exit(0);
};

runTest();
