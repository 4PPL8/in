const mongoose = require('mongoose');
require('dotenv').config();

const migrateProducts = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        const Product = mongoose.model('Product', new mongoose.Schema({}, { strict: false }));

        console.log('\n--- Removing old quantity field from all products ---');

        // Remove the quantity field from all products
        const result = await Product.updateMany(
            {},
            { $unset: { quantity: "" } }
        );

        console.log(`Updated ${result.modifiedCount} products`);
        console.log(`Matched ${result.matchedCount} products`);

        // Verify by fetching a sample product
        const sampleProduct = await Product.findOne();
        if (sampleProduct) {
            console.log('\n--- Sample Product After Migration ---');
            console.log('Name:', sampleProduct.name);
            console.log('Sizes:', sampleProduct.sizes);
            console.log('Has quantity field:', 'quantity' in sampleProduct.toObject());
        }

        console.log('\n✅ Migration completed successfully!');
        console.log('The old "quantity" field has been removed from all products.');
        console.log('Products now use the "totalQuantity" virtual field calculated from sizes.');

        process.exit(0);
    } catch (error) {
        console.error('Migration error:', error);
        process.exit(1);
    }
};

migrateProducts();
