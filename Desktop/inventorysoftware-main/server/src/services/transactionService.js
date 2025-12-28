const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const Log = require('../models/Log');
const logService = require('./logService');

exports.createSale = async (data) => {
    const { items, discount, partyName, customerId, partyPhone, paymentMethod, paidAmount, notes, delivery } = data;
    // paymentMethod here is expected to be an ObjectId string for the PaymentMethod model

    // 1. Validate Stock & Calculate Total
    let totalAmount = 0;
    let totalCOGS = 0; // Track Cost of Goods Sold
    const processedItems = [];

    for (const item of items) {
        const product = await Product.findById(item.product);
        if (!product) {
            throw new Error(`Product not found: ${item.product}`);
        }

        // Validate size is provided
        if (!item.size) {
            throw new Error(`Size is required for product: ${product.name}`);
        }

        // Validate size exists in product
        if (!product.sizes || product.sizes[item.size] === undefined) {
            throw new Error(`Invalid size '${item.size}' for product: ${product.name}`);
        }

        // Check stock for specific size
        if (product.sizes[item.size] < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name} (${item.size}). Available: ${product.sizes[item.size]}`);
        }

        // Update Stock for specific size
        product.sizes[item.size] -= item.quantity;
        await product.save();

        // Calculate COGS (Cost of Goods Sold)
        const itemCOGS = product.costPrice * item.quantity;
        totalCOGS += itemCOGS;

        processedItems.push({
            product: product._id,
            productName: product.name,
            quantity: item.quantity,
            size: item.size,
            price: product.salePrice, // Sale price
            costPrice: product.costPrice // Cost price for COGS
        });

        totalAmount += product.salePrice * item.quantity;
    }

    // Apply Discount
    const finalAmount = totalAmount - (discount || 0);
    const amountPaid = Number(paidAmount) || 0;

    // 2. Handle Customer Logic (Balance Update)
    let customerGivenName = partyName;
    let finalCustomerId = customerId;

    // If no ID but we have details, try to find or create
    if (!finalCustomerId && partyName && partyPhone) {
        const Customer = require('../models/Customer');
        let customer = await Customer.findOne({ phone: partyPhone });

        if (customer) {
            // Check if names match (case-insensitive loose check)
            if (customer.name.toLowerCase() !== partyName.toLowerCase()) {
                throw new Error(`Phone number ${partyPhone} belongs to ${customer.name}. Use a different number.`);
            }
        } else {
            customer = await Customer.create({
                name: partyName,
                phone: partyPhone
            });
        }
        finalCustomerId = customer._id;
    }

    if (finalCustomerId) {
        const Customer = require('../models/Customer');
        const customer = await Customer.findById(finalCustomerId);
        if (customer) {
            customerGivenName = customer.name;
            // Total cost = finalAmount.
            // Paid = amountPaid.
            // Remaining = finalAmount - amountPaid.
            // Add Remaining to Balance (Debt increases)
            const remaining = finalAmount - amountPaid;

            customer.totalPurchased += finalAmount;
            customer.currentBalance += remaining; // If paid in full, remaining is 0.
            customer.totalPaid += amountPaid; // Track total lifetime paid
            customer.lastTransactionDate = new Date();
            await customer.save();
        }
    }

    // 3. Create Transaction
    const transaction = await Transaction.create({
        type: 'sale',
        items: processedItems,
        totalAmount: finalAmount,
        discount: discount || 0,
        partyName: customerGivenName,
        customer: finalCustomerId || undefined,
        partyPhone,
        paymentMethod: paymentMethod, // ObjectId
        paidAmount: amountPaid,
        delivery: delivery || { method: 'store_pickup', cost: 0 },
        notes,
        date: new Date(),
        // Store COGS for profit calculation
        metadata: {
            totalCOGS: totalCOGS,
            grossProfit: finalAmount - totalCOGS
        }
    });

    // 4. Create Payment Record (for the amount paid immediately)
    if (amountPaid > 0 && paymentMethod) {
        const Payment = require('../models/Payment');
        const PaymentMethod = require('../models/PaymentMethod');

        // Update Payment Method Balance
        const method = await PaymentMethod.findById(paymentMethod);
        if (method) {
            method.currentBalance += amountPaid;
            await method.save();
        }

        await Payment.create({
            date: new Date(),
            type: 'receive_customer',
            amount: amountPaid,
            customer: customerId || undefined,
            paymentMethod: paymentMethod,
            description: `Sale Payment (Tx #${transaction._id})`,
            transactionRef: transaction._id
        });
    }

    // 5. Update Daily Log (Centralized)
    const itemsSold = items.reduce((acc, item) => acc + item.quantity, 0);
    // CASH BASIS: Only log the PAID amount as revenue.
    await logService.updateDailyLog(new Date(), 'sale', amountPaid, itemsSold, transaction._id);

    return transaction;
};

exports.getTransactionById = async (id) => {
    return await Transaction.findById(id).populate('items.product');
};

exports.getAllTransactions = async (query = {}) => {
    return await Transaction.find(query).sort({ date: -1 });
};

exports.createPurchase = async (data) => {
    let { items, product: productId, quantity, costPrice, supplier, paidAmount, paymentMethod, notes } = data;
    // Normalize to items array if single product provided
    if (!items && productId) {
        items = [{
            product: productId,
            quantity: Number(quantity),
            costPrice: Number(costPrice)
        }];
    }

    if (!items || items.length === 0) {
        throw new Error('No items provided for purchase');
    }

    let totalCost = 0;
    const processedItems = [];

    // 1. Update Stock for ALL items
    for (const item of items) {
        const prod = await Product.findById(item.product);
        if (!prod) {
            throw new Error(`Product not found: ${item.product}`);
        }

        // Handle size-based inventory if size is provided
        if (item.size) {
            if (!prod.sizes) {
                prod.sizes = { small: 0, medium: 0, large: 0, extraLarge: 0 };
            }
            prod.sizes[item.size] = (prod.sizes[item.size] || 0) + Number(item.quantity);
        } else {
            // Fallback: distribute evenly or add to medium by default
            // For backward compatibility, add to medium
            if (!prod.sizes) {
                prod.sizes = { small: 0, medium: 0, large: 0, extraLarge: 0 };
            }
            prod.sizes.medium = (prod.sizes.medium || 0) + Number(item.quantity);
        }

        // Update cost price if provided (Last Purchase Price)
        if (item.costPrice) prod.costPrice = Number(item.costPrice);
        if (supplier) prod.supplier = supplier;
        await prod.save();

        processedItems.push({
            product: prod._id,
            productName: prod.name,
            quantity: Number(item.quantity),
            size: item.size || 'medium',
            price: Number(item.costPrice || prod.costPrice),
            costPrice: Number(item.costPrice || prod.costPrice)
        });

        totalCost += Number(item.quantity) * Number(item.costPrice || prod.costPrice);
    }

    // 2. Create Transaction (Type: purchase)
    const amountPaid = Number(paidAmount) || 0;

    const transaction = await Transaction.create({
        type: 'purchase',
        items: processedItems,
        totalAmount: totalCost,
        partyName: supplier || 'Unknown Supplier', // Use provided supplier or default
        paidAmount: amountPaid,
        paymentMethod: paymentMethod || undefined,
        notes,
        date: new Date()
    });

    // 3. Create Payment Record (for the amount paid immediately)
    if (amountPaid > 0 && paymentMethod) {
        const Payment = require('../models/Payment');
        const PaymentMethod = require('../models/PaymentMethod');

        // Update Payment Method Balance (Decrease)
        const method = await PaymentMethod.findById(paymentMethod);
        if (method) {
            method.currentBalance -= amountPaid;
            await method.save();
        }

        await Payment.create({
            date: new Date(),
            type: 'pay_supplier',
            amount: amountPaid,
            supplierName: supplier || 'Unknown Supplier',
            paymentMethod: paymentMethod,
            description: `Stock Purchase (Tx #${transaction._id})`,
            transactionRef: transaction._id
        });
    }

    // 4. Update Daily Log (Expense)
    // CASH BASIS: Only log the PAID amount as expense.
    if (amountPaid > 0) {
        await logService.updateDailyLog(new Date(), 'expense', amountPaid, 0, transaction._id);
    }

    // 5. Create Expense Record (Accrual/Liability for Ledger)
    // REMOVED: Stock purchase is an Asset, not an Expense.
    // Expense is realized as COGS upon sale.

    return transaction;
};

exports.createReturnToSupplier = async (data) => {
    const { product: productId, quantity, refundAmount, notes } = data;

    const product = await Product.findById(productId);
    if (!product) {
        throw new Error('Product not found');
    }

    if (product.quantity < quantity) {
        throw new Error(`Insufficient stock to return. Current stock: ${product.quantity}`);
    }

    // Update Stock
    product.quantity -= Number(quantity);
    await product.save();

    // Create Transaction
    const transaction = await Transaction.create({
        type: 'return_to_supplier',
        items: [{
            product: product._id,
            productName: product.name,
            quantity: Number(quantity),
            price: Number(refundAmount) // Store total refund amount as price for simplicity or unit price? 
            // The model expects price per item usually, but for returns we might just want total refund.
            // Let's store unit refund price = refundAmount / quantity
        }],
        totalAmount: Number(refundAmount),
        partyName: product.supplier || 'Supplier', // Use product supplier if available
        notes,
        date: new Date()
    });

    // We might want to fix the item price structure above. 
    // If refundAmount is total, unit price is refundAmount / quantity.
    // Ideally we should pass unit price or total. Let's assume input is Total Refund Amount.
    // Update the item definition in transaction update above if needed.
    // For now:
    const unitRefund = Number(refundAmount) / Number(quantity);
    transaction.items[0].price = unitRefund;
    await transaction.save();

    // Update Log
    await logService.updateDailyLog(new Date(), 'return_to_supplier', Number(refundAmount), quantity, transaction._id);

    return transaction;
};

exports.createReturnFromCustomer = async (data) => {
    const { product: productId, quantity, size, refundAmount, customerName, notes } = data;

    const product = await Product.findById(productId);
    if (!product) {
        throw new Error('Product not found');
    }

    // Validate size if provided
    if (size && !product.sizes[size] !== undefined) {
        throw new Error(`Invalid size '${size}' for product: ${product.name}`);
    }

    // Update Stock - add back to specific size or default to medium
    if (size) {
        product.sizes[size] = (product.sizes[size] || 0) + Number(quantity);
    } else {
        // Fallback for old returns without size
        product.sizes.medium = (product.sizes.medium || 0) + Number(quantity);
    }
    await product.save();

    // Create Transaction
    const transaction = await Transaction.create({
        type: 'return_from_customer',
        items: [{
            product: product._id,
            productName: product.name,
            quantity: Number(quantity),
            size: size || 'medium',
            price: Number(refundAmount) / Number(quantity),
            costPrice: product.costPrice
        }],
        totalAmount: Number(refundAmount),
        partyName: customerName || 'Customer',
        notes,
        date: new Date()
    });

    // Update Log
    await logService.updateDailyLog(new Date(), 'return_from_customer', Number(refundAmount), quantity, transaction._id);

    return transaction;
};
// Add this to the end of transactionService.js

exports.createExchange = async (data) => {
    const {
        returnItem, // { product, size, quantity, refundAmount }
        replacementItem, // { product, size, quantity }
        customerName,
        customerId,
        paymentMethod,
        notes
    } = data;

    // 1. Validate return product
    const returnProduct = await Product.findById(returnItem.product);
    if (!returnProduct) {
        throw new Error('Return product not found');
    }

    // 2. Validate replacement product
    const replacementProduct = await Product.findById(replacementItem.product);
    if (!replacementProduct) {
        throw new Error('Replacement product not found');
    }

    // Validate replacement stock
    if (replacementProduct.sizes[replacementItem.size] < replacementItem.quantity) {
        throw new Error(`Insufficient stock for replacement item (${replacementItem.size})`);
    }

    // 3. Calculate amounts
    const returnAmount = Number(returnItem.refundAmount) || (returnProduct.salePrice * returnItem.quantity);
    const replacementAmount = replacementProduct.salePrice * replacementItem.quantity;
    const difference = replacementAmount - returnAmount;

    // 4. Update stocks
    // Add back return item stock
    returnProduct.sizes[returnItem.size] = (returnProduct.sizes[returnItem.size] || 0) + Number(returnItem.quantity);
    await returnProduct.save();

    // Deduct replacement item stock
    replacementProduct.sizes[replacementItem.size] -= Number(replacementItem.quantity);
    await replacementProduct.save();

    // 5. Create exchange transaction
    const transaction = await Transaction.create({
        type: 'exchange',
        items: [
            {
                product: returnProduct._id,
                productName: returnProduct.name,
                quantity: -Number(returnItem.quantity), // Negative for return
                size: returnItem.size,
                price: returnProduct.salePrice,
                costPrice: returnProduct.costPrice
            },
            {
                product: replacementProduct._id,
                productName: replacementProduct.name,
                quantity: Number(replacementItem.quantity),
                size: replacementItem.size,
                price: replacementProduct.salePrice,
                costPrice: replacementProduct.costPrice
            }
        ],
        totalAmount: difference, // Net amount (can be negative if refund due)
        partyName: customerName || 'Customer',
        customer: customerId || undefined,
        paymentMethod: difference > 0 ? paymentMethod : undefined,
        paidAmount: difference > 0 ? difference : 0,
        notes: notes || `Exchange: ${returnProduct.name} for ${replacementProduct.name}`,
        date: new Date(),
        metadata: {
            exchangeType: 'customer_exchange',
            returnAmount: returnAmount,
            replacementAmount: replacementAmount,
            difference: difference
        }
    });

    // 6. Handle payment if difference exists
    if (difference > 0 && paymentMethod) {
        // Customer pays extra
        const Payment = require('../models/Payment');
        const PaymentMethod = require('../models/PaymentMethod');

        const method = await PaymentMethod.findById(paymentMethod);
        if (method) {
            method.currentBalance += difference;
            await method.save();
        }

        await Payment.create({
            date: new Date(),
            type: 'receive_customer',
            amount: difference,
            customer: customerId || undefined,
            paymentMethod: paymentMethod,
            description: `Exchange payment difference (Tx #${transaction._id})`,
            transactionRef: transaction._id
        });
    } else if (difference < 0) {
        // Customer gets refund - would need to be handled manually or via payment method
        // For now, just track in transaction
    }

    // 7. Update daily log
    if (difference > 0) {
        await logService.updateDailyLog(new Date(), 'sale', difference, replacementItem.quantity, transaction._id);
    }

    return transaction;
};

exports.createInternalTransfer = async (data) => {
    const { fromPaymentMethod, toPaymentMethod, amount, notes, transferType } = data;

    if (!fromPaymentMethod || !toPaymentMethod) {
        throw new Error('Both source and destination payment methods are required');
    }

    if (fromPaymentMethod === toPaymentMethod) {
        throw new Error('Cannot transfer to the same payment method');
    }

    if (!amount || amount <= 0) {
        throw new Error('Transfer amount must be greater than 0');
    }

    const PaymentMethod = require('../models/PaymentMethod');

    // 1. Get both payment methods
    const fromMethod = await PaymentMethod.findById(fromPaymentMethod);
    const toMethod = await PaymentMethod.findById(toPaymentMethod);

    if (!fromMethod) {
        throw new Error('Source payment method not found');
    }
    if (!toMethod) {
        throw new Error('Destination payment method not found');
    }

    // 2. Check sufficient balance
    if (fromMethod.currentBalance < amount) {
        throw new Error(`Insufficient balance in ${fromMethod.name}. Available: ${fromMethod.currentBalance}`);
    }

    // 3. Update balances
    fromMethod.currentBalance -= Number(amount);
    toMethod.currentBalance += Number(amount);

    await fromMethod.save();
    await toMethod.save();

    // 4. Create transaction record
    const transaction = await Transaction.create({
        type: 'internal_transfer',
        items: [], // No product items for transfers
        totalAmount: Number(amount),
        partyName: `Transfer: ${fromMethod.name} → ${toMethod.name}`,
        notes: notes || `Internal transfer of Rs ${amount}`,
        date: new Date(),
        metadata: {
            transferType: transferType || 'internal',
            fromPaymentMethod: fromMethod._id,
            fromPaymentMethodName: fromMethod.name,
            toPaymentMethod: toMethod._id,
            toPaymentMethodName: toMethod.name,
            amount: Number(amount)
        }
    });

    // 5. Create payment records for audit trail
    const Payment = require('../models/Payment');

    // Debit from source
    await Payment.create({
        date: new Date(),
        type: 'internal_transfer_out',
        amount: Number(amount),
        paymentMethod: fromMethod._id,
        description: `Transfer to ${toMethod.name} (Tx #${transaction._id})`,
        transactionRef: transaction._id
    });

    // Credit to destination
    await Payment.create({
        date: new Date(),
        type: 'internal_transfer_in',
        amount: Number(amount),
        paymentMethod: toMethod._id,
        description: `Transfer from ${fromMethod.name} (Tx #${transaction._id})`,
        transactionRef: transaction._id
    });

    return transaction;
};
