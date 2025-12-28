const mongoose = require('mongoose');
require('dotenv').config();
const Product = require('./src/models/Product');
const Transaction = require('./src/models/Transaction');

const verifyTransaction = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // 1. Fetch a product
        const product = await Product.findOne({ sku: 'SUIT-001' });
        if (!product) throw new Error('Product SUIT-001 not found. Run seed first.');

        console.log('Initial Product State:');
        console.log(`Name: ${product.name}`);
        console.log(`Sizes:`, product.sizes);
        console.log(`Total Quantity (Virtual): ${product.totalQuantity}`);

        const initialSmall = product.sizes.small;

        // 2. Create a Transaction (Sale of 1 Small Suit)
        console.log('\nCreating Transaction (Selling 1 Small Suit)...');
        const transaction = new Transaction({
            type: 'sale',
            items: [{
                product: product._id,
                productName: product.name,
                quantity: 1,
                size: 'small',
                price: product.salePrice,
                costPrice: product.costPrice
            }],
            totalAmount: product.salePrice,
            delivery: {
                method: 'store_pickup',
                deliveredBy: 'Ali'
            }
        });

        await transaction.save();
        console.log('Transaction Saved:', transaction._id);

        // 3. Update Product Inventory
        // Note: In a real app, this logic belongs in a controller/service.
        // We are simulating it here to verify the schema supports it.
        product.sizes.small -= 1;
        await product.save();

        // 4. Verify Final State
        const updatedProduct = await Product.findById(product._id);
        console.log('\nFinal Product State:');
        console.log(`Sizes:`, updatedProduct.sizes);
        console.log(`Total Quantity (Virtual): ${updatedProduct.totalQuantity}`);

        if (updatedProduct.sizes.small === initialSmall - 1) {
            console.log('\nSUCCESS: Inventory deducted correctly from "small" size.');
        } else {
            console.error('\nFAILURE: Inventory mismatch.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

verifyTransaction();
