const mongoose = require('mongoose');
require('dotenv').config();
const productService = require('./src/services/productService');
const Category = require('./src/models/Category');

const verifyFilteringAndCategories = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        // 1. Test Category CRUD
        console.log('\n--- Testing Category CRUD ---');
        const catName = 'Test Category ' + Date.now();

        // Create
        const newCat = await productService.createCategory({ name: catName, description: 'Test Desc' });
        console.log('Created Category:', newCat.name);

        // Update
        const updatedCat = await productService.updateCategory(newCat._id, { description: 'Updated Desc' });
        console.log('Updated Category Desc:', updatedCat.description);

        // Delete
        await productService.deleteCategory(newCat._id);
        console.log('Deleted Category');

        // 2. Test Filtering
        console.log('\n--- Testing Product Filtering ---');

        // Filter by Supplier
        const supplierResult = await productService.getAllProducts({ supplier: 'Sapphire' });
        console.log(`Products with supplier 'Sapphire': ${supplierResult.total}`);
        supplierResult.products.forEach(p => console.log(` - ${p.name} (${p.supplier})`));

        // Filter by Size (Small)
        // We know 'Embroidered Lawn Suit' has small stock (unless sold out in previous test)
        const sizeResult = await productService.getAllProducts({ size: 'small' });
        console.log(`Products with 'small' stock: ${sizeResult.total}`);
        sizeResult.products.forEach(p => console.log(` - ${p.name} (Small: ${p.sizes.small})`));

        // Filter by Non-Existent Size Stock (e.g. if we had one with 0)
        // Let's assume 'Fancy Abaya' has 0 extraLarge from seed
        const xlResult = await productService.getAllProducts({ size: 'extraLarge' });
        console.log(`Products with 'extraLarge' stock: ${xlResult.total}`);
        xlResult.products.forEach(p => console.log(` - ${p.name} (XL: ${p.sizes.extraLarge})`));

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

verifyFilteringAndCategories();
