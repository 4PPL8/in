const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const Expense = require('../models/Expense');

// Supplier Report
exports.getSupplierReport = async (query = {}) => {
    const { startDate, endDate } = query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const filter = Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {};

    // Get all products grouped by supplier
    const products = await Product.find();
    const supplierMap = {};

    // Initialize supplier data
    products.forEach(product => {
        const supplier = product.supplier || 'Unknown';
        if (!supplierMap[supplier]) {
            supplierMap[supplier] = {
                supplier,
                totalPurchases: 0,
                totalSales: 0,
                currentStockValue: 0,
                currentStockQty: 0
            };
        }
        // Current stock value
        const totalQty = product.totalQuantity || 0;
        supplierMap[supplier].currentStockValue += totalQty * product.costPrice;
        supplierMap[supplier].currentStockQty += totalQty;
    });

    // Get purchase transactions
    const purchases = await Transaction.find({
        ...filter,
        type: 'purchase'
    }).populate('items.product');

    purchases.forEach(tx => {
        const supplier = tx.partyName || 'Unknown';
        if (!supplierMap[supplier]) {
            supplierMap[supplier] = {
                supplier,
                totalPurchases: 0,
                totalSales: 0,
                currentStockValue: 0,
                currentStockQty: 0
            };
        }
        supplierMap[supplier].totalPurchases += tx.totalAmount;
    });

    // Get sales transactions
    const sales = await Transaction.find({
        ...filter,
        type: 'sale'
    }).populate('items.product');

    sales.forEach(tx => {
        tx.items.forEach(item => {
            if (item.product && item.product.supplier) {
                const supplier = item.product.supplier;
                if (!supplierMap[supplier]) {
                    supplierMap[supplier] = {
                        supplier,
                        totalPurchases: 0,
                        totalSales: 0,
                        currentStockValue: 0,
                        currentStockQty: 0
                    };
                }
                supplierMap[supplier].totalSales += item.price * item.quantity;
            }
        });
    });

    return Object.values(supplierMap);
};

// Category Report
exports.getCategoryReport = async (query = {}) => {
    const { startDate, endDate } = query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const filter = Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {};

    // Get all products grouped by category
    const products = await Product.find();
    const categoryMap = {};

    products.forEach(product => {
        const category = product.category || 'Uncategorized';
        if (!categoryMap[category]) {
            categoryMap[category] = {
                category,
                totalSales: 0,
                totalRevenue: 0,
                currentStock: 0,
                currentStockValue: 0
            };
        }
        const totalQty = product.totalQuantity || 0;
        categoryMap[category].currentStock += totalQty;
        categoryMap[category].currentStockValue += totalQty * product.salePrice;
    });

    // Get sales by category
    const sales = await Transaction.find({
        ...filter,
        type: 'sale'
    }).populate('items.product');

    sales.forEach(tx => {
        tx.items.forEach(item => {
            if (item.product) {
                const category = item.product.category || 'Uncategorized';
                if (!categoryMap[category]) {
                    categoryMap[category] = {
                        category,
                        totalSales: 0,
                        totalRevenue: 0,
                        currentStock: 0,
                        currentStockValue: 0
                    };
                }
                categoryMap[category].totalSales += item.quantity;
                categoryMap[category].totalRevenue += item.price * item.quantity;
            }
        });
    });

    return Object.values(categoryMap);
};

// Size Report
exports.getSizeReport = async (query = {}) => {
    const { startDate, endDate } = query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const filter = Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {};

    const sizeMap = {
        small: { size: 'Small', currentStock: 0, totalSales: 0, revenue: 0 },
        medium: { size: 'Medium', currentStock: 0, totalSales: 0, revenue: 0 },
        large: { size: 'Large', currentStock: 0, totalSales: 0, revenue: 0 },
        extraLarge: { size: 'Extra Large', currentStock: 0, totalSales: 0, revenue: 0 }
    };

    // Get current stock by size
    const products = await Product.find();
    products.forEach(product => {
        if (product.sizes) {
            sizeMap.small.currentStock += product.sizes.small || 0;
            sizeMap.medium.currentStock += product.sizes.medium || 0;
            sizeMap.large.currentStock += product.sizes.large || 0;
            sizeMap.extraLarge.currentStock += product.sizes.extraLarge || 0;
        }
    });

    // Get sales by size
    const sales = await Transaction.find({
        ...filter,
        type: 'sale'
    });

    sales.forEach(tx => {
        tx.items.forEach(item => {
            if (item.size && sizeMap[item.size]) {
                sizeMap[item.size].totalSales += item.quantity;
                sizeMap[item.size].revenue += item.price * item.quantity;
            }
        });
    });

    return Object.values(sizeMap);
};

// Profit/Loss Report
exports.getProfitLossReport = async (query = {}) => {
    const { startDate, endDate } = query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const filter = Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {};

    // Get all sales
    const sales = await Transaction.find({
        ...filter,
        type: 'sale'
    });

    let totalRevenue = 0;
    let totalCOGS = 0;

    sales.forEach(tx => {
        totalRevenue += tx.totalAmount;
        if (tx.metadata && tx.metadata.totalCOGS) {
            totalCOGS += tx.metadata.totalCOGS;
        }
    });

    // Get all expenses
    const expenses = await Expense.find(filter);
    let totalExpenses = 0;
    expenses.forEach(exp => {
        // Exclude Stock Purchases (Assets) from Expenses
        if (exp.category !== 'Stock Purchase') {
            totalExpenses += exp.amount;
        }
    });

    const grossProfit = totalRevenue - totalCOGS;
    const netProfit = grossProfit - totalExpenses;

    return {
        totalRevenue,
        totalCOGS,
        grossProfit,
        totalExpenses,
        netProfit,
        grossProfitMargin: totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(2) : 0,
        netProfitMargin: totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : 0
    };
};
