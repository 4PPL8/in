const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['sale', 'purchase', 'return_to_supplier', 'return_from_customer', 'exchange', 'internal_transfer'],
        required: true
    },
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },
        productName: String, // Snapshot in case product is deleted
        quantity: {
            type: Number,
            required: true
        },
        size: {
            type: String,
            enum: ['small', 'medium', 'large', 'extraLarge'],
            required: true // Required now as we track stock by size
        },
        price: {
            type: Number,
            required: true // Sale Price
        },
        costPrice: {
            type: Number,
            required: true // Cost Price snapshot for profit calculation
        }
    }],
    totalAmount: {
        type: Number,
        required: true
    },
    discount: {
        type: Number,
        default: 0
    },
    partyName: {
        type: String, // Supplier name or Walk-in Customer name
        default: 'Walk-in Customer'
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer'
    },
    partyPhone: {
        type: String
    },
    paymentMethod: {
        type: mongoose.Schema.Types.ObjectId, // Link to PaymentMethod model
        ref: 'PaymentMethod'
    },
    paidAmount: {
        type: Number,
        default: 0
    },
    date: {
        type: Date,
        default: Date.now
    },
    notes: String,
    delivery: {
        method: {
            type: String,
            enum: ['store_pickup', 'delivered'],
            default: 'store_pickup'
        },
        deliveredBy: {
            type: String // Name of staff member
        },
        cost: {
            type: Number,
            default: 0
        }
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed // For storing COGS, profit, exchange details, etc.
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Transaction', transactionSchema);
