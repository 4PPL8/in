const mongoose = require('mongoose');
const PaymentMethod = require('./src/models/PaymentMethod');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(async () => {
        console.log('Connected to DB');
        const methods = await PaymentMethod.find({});
        console.log('Payment Methods:');
        methods.forEach(m => {
            console.log(`ID: ${m._id}, Name: '${m.name}', Type: ${m.type}`);
        });
        mongoose.disconnect();
    })
    .catch(err => console.error(err));
