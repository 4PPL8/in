const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        index: true
    },
    sku: {
        type: String,
        unique: true,
        sparse: true
    },
    costPrice: {
        type: Number,
        required: true,
        min: 0
    },
    salePrice: {
        type: Number,
        required: true,
        min: 0
    },
    sizes: {
        small: { type: Number, default: 0, min: 0 },
        medium: { type: Number, default: 0, min: 0 },
        large: { type: Number, default: 0, min: 0 },
        extraLarge: { type: Number, default: 0, min: 0 }
    },
    // We can keep a cached totalQuantity if needed, or just use virtual
    // For now, let's rely on the virtual, but if we need to query by total quantity, 
    // we might want to keep a real field updated via middleware. 
    // Let's stick to the plan: Virtual.
    supplier: {
        type: String,
        required: false,
        index: true
    },
    description: {
        type: String
    },
    lowStockThreshold: {
        type: Number,
        default: 5
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

productSchema.virtual('totalQuantity').get(function () {
    if (this.sizes) {
        return (this.sizes.small || 0) +
            (this.sizes.medium || 0) +
            (this.sizes.large || 0) +
            (this.sizes.extraLarge || 0);
    }
    return 0;
});

module.exports = mongoose.model('Product', productSchema);
