const reportService = require('../services/reportService');

exports.getSupplierReport = async (req, res, next) => {
    try {
        const report = await reportService.getSupplierReport(req.query);
        res.json({ success: true, data: report });
    } catch (error) {
        next(error);
    }
};

exports.getCategoryReport = async (req, res, next) => {
    try {
        const report = await reportService.getCategoryReport(req.query);
        res.json({ success: true, data: report });
    } catch (error) {
        next(error);
    }
};

exports.getSizeReport = async (req, res, next) => {
    try {
        const report = await reportService.getSizeReport(req.query);
        res.json({ success: true, data: report });
    } catch (error) {
        next(error);
    }
};

exports.getProfitLossReport = async (req, res, next) => {
    try {
        const report = await reportService.getProfitLossReport(req.query);
        res.json({ success: true, data: report });
    } catch (error) {
        next(error);
    }
};
