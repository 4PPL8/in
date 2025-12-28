const mongoose = require('mongoose');
require('dotenv').config();

const updatePaymentMethods = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        const PaymentMethod = require('./src/models/PaymentMethod');

        // 1. Rename "Online Wallet" to "JazzCash"
        const wallet = await PaymentMethod.findOne({ name: 'Online Wallet' });
        if (wallet) {
            wallet.name = 'JazzCash';
            await wallet.save();
            console.log('✅ Renamed "Online Wallet" to "JazzCash"');
        } else {
            // Check if JazzCash already exists
            const jazzCash = await PaymentMethod.findOne({ name: 'JazzCash' });
            if (!jazzCash) {
                await PaymentMethod.create({ name: 'JazzCash', currentBalance: 0 });
                console.log('✅ Created "JazzCash"');
            } else {
                console.log('ℹ️ "JazzCash" already exists');
            }
        }

        // 2. Add "EasyPaisa"
        const easyPaisa = await PaymentMethod.findOne({ name: 'EasyPaisa' });
        if (!easyPaisa) {
            await PaymentMethod.create({ name: 'EasyPaisa', currentBalance: 0 });
            console.log('✅ Created "EasyPaisa"');
        } else {
            console.log('ℹ️ "EasyPaisa" already exists');
        }

        // List all methods
        const allMethods = await PaymentMethod.find();
        console.log('\nCurrent Payment Methods:');
        allMethods.forEach(m => console.log(`- ${m.name}`));

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

updatePaymentMethods();
