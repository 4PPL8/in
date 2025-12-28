const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

router.get('/supplier', reportController.getSupplierReport);
router.get('/category', reportController.getCategoryReport);
router.get('/size', reportController.getSizeReport);
router.get('/profit-loss', reportController.getProfitLossReport);

module.exports = router;
