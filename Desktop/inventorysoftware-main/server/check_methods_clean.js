const mongoose = require('mongoose');
const PaymentMethod = require('./src/models/PaymentMethod');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(async () => {
        const methods = await PaymentMethod.find({});
        console.log('--- START METHODS ---');
        methods.forEach(m => {
            console.log(`Name: "${m.name}"`);
        });
        console.log('--- END METHODS ---');
        mongoose.disconnect();
    })
    .catch(err => console.error(err));
