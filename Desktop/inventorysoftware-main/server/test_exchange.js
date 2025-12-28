const mongoose = require('mongoose');
require('dotenv').config();
const transactionService = require('./src/services/transactionService');
const Product = require('./src/models/Product');

const testExchange = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // Find two products
        const products = await Product.find({ 'sizes.small': { $gt: 0 } }).limit(2);
        if (products.length < 2) {
            console.log('Need at least 2 products with small size stock');
            process.exit(1);
        }

        const returnProduct = products[0];
        const replacementProduct = products[1];

        console.log('\n--- Initial State ---');
        console.log(`Return Product: ${returnProduct.name}`);
        console.log(`  Small stock: ${returnProduct.sizes.small}`);
        console.log(`  Sale Price: Rs ${returnProduct.salePrice}`);

        console.log(`\nReplacement Product: ${replacementProduct.name}`);
        console.log(`  Small stock: ${replacementProduct.sizes.small}`);
        console.log(`  Sale Price: Rs ${replacementProduct.salePrice}`);

        const initialReturnSmall = returnProduct.sizes.small;
        const initialReplacementSmall = replacementProduct.sizes.small;

        // Create exchange
        console.log('\n--- Creating Exchange ---');
        console.log(`Exchanging 1 ${returnProduct.name} (Small) for 1 ${replacementProduct.name} (Small)`);

        const exchangeData = {
            returnItem: {
                product: returnProduct._id,
                size: 'small',
                quantity: 1,
                refundAmount: returnProduct.salePrice
            },
            replacementItem: {
                product: replacementProduct._id,
                size: 'small',
                quantity: 1
            },
            customerName: 'Test Customer',
            notes: 'Test exchange'
        };

        const transaction = await transactionService.createExchange(exchangeData);
        console.log('Exchange transaction created:', transaction._id);

        // Verify stock updates
        const updatedReturnProduct = await Product.findById(returnProduct._id);
        const updatedReplacementProduct = await Product.findById(replacementProduct._id);

        console.log('\n--- Updated State ---');
        console.log(`Return Product Small stock: ${updatedReturnProduct.sizes.small} (was ${initialReturnSmall})`);
        console.log(`Replacement Product Small stock: ${updatedReplacementProduct.sizes.small} (was ${initialReplacementSmall})`);

        console.log('\n--- Transaction Details ---');
        console.log(`Type: ${transaction.type}`);
        console.log(`Items:`, transaction.items);
        console.log(`Total Amount (Difference): Rs ${transaction.totalAmount}`);
        console.log(`Metadata:`, transaction.metadata);

        // Verify
        if (updatedReturnProduct.sizes.small === initialReturnSmall + 1) {
            console.log('\n✅ SUCCESS: Return product stock increased by 1');
        } else {
            console.log('\n❌ FAIL: Return product stock incorrect');
        }

        if (updatedReplacementProduct.sizes.small === initialReplacementSmall - 1) {
            console.log('✅ SUCCESS: Replacement product stock decreased by 1');
        } else {
            console.log('❌ FAIL: Replacement product stock incorrect');
        }

        const expectedDifference = replacementProduct.salePrice - returnProduct.salePrice;
        if (transaction.totalAmount === expectedDifference) {
            console.log(`✅ SUCCESS: Difference calculated correctly (Rs ${expectedDifference})`);
        } else {
            console.log('❌ FAIL: Difference calculation incorrect');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

testExchange();
