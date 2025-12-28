const mongoose = require('mongoose');
require('dotenv').config();

const verifyConnection = async () => {
  try {
    console.log('Attempting to connect to MongoDB Atlas...');
    console.log(`URI: ${process.env.MONGO_URI.replace(/:([^:@]+)@/, ':****@')}`); // Mask password in logs

    await mongoose.connect(process.env.MONGO_URI);
    console.log('SUCCESS: Connected to MongoDB Atlas!');
    
    const dbState = mongoose.connection.readyState;
    console.log(`Connection State: ${dbState} (1 = connected)`);

    await mongoose.connection.close();
    console.log('Connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('FAILURE: Could not connect to MongoDB Atlas.');
    console.error('Error details:', error.message);
    process.exit(1);
  }
};

verifyConnection();
