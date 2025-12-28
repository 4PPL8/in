const mongoose = require('mongoose');
require('dotenv').config();
const transactionService = require('./src/services/transactionService');
const Product = require('./src/models/Product');

const testSizeBasedSale = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // Find a product with size inventory
        const product = await Product.findOne({ 'sizes.small': { $gt: 0 } });
        if (!product) {
            console.log('No product with small size stock found');
            process.exit(1);
        }

        console.log('\n--- Initial Product State ---');
        console.log(`Product: ${product.name}`);
        console.log(`Sizes:`, product.sizes);
        console.log(`Total Quantity: ${product.totalQuantity}`);
        console.log(`Cost Price: Rs ${product.costPrice}`);
        console.log(`Sale Price: Rs ${product.salePrice}`);

        const initialSmall = product.sizes.small;

        // Create a sale transaction
        console.log('\n--- Creating Sale Transaction ---');
        console.log(`Selling 2 Small items...`);

        const saleData = {
            items: [{
                product: product._id,
                quantity: 2,
                size: 'small'
            }],
            discount: 0,
            partyName: 'Test Customer',
            partyPhone: '1234567890',
            paidAmount: product.salePrice * 2,
            delivery: {
                method: 'delivered',
                deliveredBy: 'John Doe',
                cost: 100
            },
            notes: 'Test sale with size and delivery'
        };

        const transaction = await transactionService.createSale(saleData);
        console.log('Transaction created:', transaction._id);

        // Verify product stock
        const updatedProduct = await Product.findById(product._id);
        console.log('\n--- Updated Product State ---');
        console.log(`Sizes:`, updatedProduct.sizes);
        console.log(`Total Quantity: ${updatedProduct.totalQuantity}`);

        // Verify transaction data
        console.log('\n--- Transaction Details ---');
        console.log(`Items:`, transaction.items);
        console.log(`Delivery:`, transaction.delivery);
        console.log(`Metadata:`, transaction.metadata);

        // Verify stock deduction
        if (updatedProduct.sizes.small === initialSmall - 2) {
            console.log('\n✅ SUCCESS: Stock correctly deducted from Small size');
        } else {
            console.log('\n❌ FAIL: Stock deduction incorrect');
        }

        // Verify COGS tracking
        if (transaction.metadata && transaction.metadata.totalCOGS) {
            const expectedCOGS = product.costPrice * 2;
            const expectedProfit = (product.salePrice * 2) - expectedCOGS;
            console.log(`\nCOGS: Rs ${transaction.metadata.totalCOGS} (Expected: Rs ${expectedCOGS})`);
            console.log(`Gross Profit: Rs ${transaction.metadata.grossProfit} (Expected: Rs ${expectedProfit})`);

            if (transaction.metadata.totalCOGS === expectedCOGS) {
                console.log('✅ SUCCESS: COGS correctly calculated');
            } else {
                console.log('❌ FAIL: COGS calculation incorrect');
            }
        }

        // Verify delivery info
        if (transaction.delivery && transaction.delivery.method === 'delivered') {
            console.log('\n✅ SUCCESS: Delivery information captured');
        } else {
            console.log('\n❌ FAIL: Delivery information missing');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

testSizeBasedSale();
