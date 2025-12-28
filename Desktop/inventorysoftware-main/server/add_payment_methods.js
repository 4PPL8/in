const mongoose = require('mongoose');
require('dotenv').config();

const addPaymentMethods = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        const PaymentMethod = require('./src/models/PaymentMethod');

        // Check existing payment methods
        const existing = await PaymentMethod.find();
        console.log(`\nFound ${existing.length} existing payment methods`);

        if (existing.length === 0) {
            console.log('\nCreating default payment methods...');

            const defaultMethods = [
                { name: 'Cash', currentBalance: 50000 },
                { name: 'Bank Account', currentBalance: 100000 },
                { name: 'Online Wallet', currentBalance: 25000 },
                { name: 'Credit Card', currentBalance: 0 }
            ];

            for (const method of defaultMethods) {
                await PaymentMethod.create(method);
                console.log(`✅ Created: ${method.name} (Balance: Rs ${method.currentBalance})`);
            }

            console.log('\n✅ Default payment methods created successfully!');
        } else {
            console.log('\nExisting payment methods:');
            existing.forEach(method => {
                console.log(`- ${method.name}: Rs ${method.currentBalance}`);
            });
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

addPaymentMethods();
