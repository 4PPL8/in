const mongoose = require('mongoose');
require('dotenv').config();
const transactionService = require('./src/services/transactionService');
const PaymentMethod = require('./src/models/PaymentMethod');

const testInternalTransfer = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // Find two payment methods
        const paymentMethods = await PaymentMethod.find().limit(2);
        if (paymentMethods.length < 2) {
            console.log('Need at least 2 payment methods');
            process.exit(1);
        }

        const fromMethod = paymentMethods[0];
        const toMethod = paymentMethods[1];

        console.log('\n--- Initial State ---');
        console.log(`From: ${fromMethod.name}`);
        console.log(`  Balance: Rs ${fromMethod.currentBalance}`);

        console.log(`\nTo: ${toMethod.name}`);
        console.log(`  Balance: Rs ${toMethod.currentBalance}`);

        const initialFromBalance = fromMethod.currentBalance;
        const initialToBalance = toMethod.currentBalance;
        const transferAmount = 10000;

        // Check sufficient balance
        if (initialFromBalance < transferAmount) {
            console.log(`\nInsufficient balance in ${fromMethod.name}. Adding funds...`);
            fromMethod.currentBalance += transferAmount;
            await fromMethod.save();
            console.log(`Added Rs ${transferAmount} to ${fromMethod.name}`);
        }

        // Create transfer
        console.log(`\n--- Creating Transfer ---`);
        console.log(`Transferring Rs ${transferAmount} from ${fromMethod.name} to ${toMethod.name}`);

        const transferData = {
            fromPaymentMethod: fromMethod._id,
            toPaymentMethod: toMethod._id,
            amount: transferAmount,
            notes: 'Test internal transfer'
        };

        const transaction = await transactionService.createInternalTransfer(transferData);
        console.log('Transfer transaction created:', transaction._id);

        // Verify balances
        const updatedFromMethod = await PaymentMethod.findById(fromMethod._id);
        const updatedToMethod = await PaymentMethod.findById(toMethod._id);

        console.log('\n--- Updated State ---');
        console.log(`From: ${updatedFromMethod.name}`);
        console.log(`  Balance: Rs ${updatedFromMethod.currentBalance} (was Rs ${fromMethod.currentBalance})`);

        console.log(`\nTo: ${updatedToMethod.name}`);
        console.log(`  Balance: Rs ${updatedToMethod.currentBalance} (was Rs ${toMethod.currentBalance})`);

        console.log('\n--- Transaction Details ---');
        console.log(`Type: ${transaction.type}`);
        console.log(`Total Amount: Rs ${transaction.totalAmount}`);
        console.log(`Party Name: ${transaction.partyName}`);
        console.log(`Metadata:`, transaction.metadata);

        // Verify
        const expectedFromBalance = fromMethod.currentBalance - transferAmount;
        const expectedToBalance = toMethod.currentBalance + transferAmount;

        if (updatedFromMethod.currentBalance === expectedFromBalance) {
            console.log('\n✅ SUCCESS: Source balance decreased correctly');
        } else {
            console.log('\n❌ FAIL: Source balance incorrect');
        }

        if (updatedToMethod.currentBalance === expectedToBalance) {
            console.log('✅ SUCCESS: Destination balance increased correctly');
        } else {
            console.log('❌ FAIL: Destination balance incorrect');
        }

        if (transaction.metadata && transaction.metadata.amount === transferAmount) {
            console.log('✅ SUCCESS: Transfer metadata captured correctly');
        } else {
            console.log('❌ FAIL: Transfer metadata incorrect');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

testInternalTransfer();
