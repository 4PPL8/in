import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Nav, Form, Button, Spinner } from 'react-bootstrap';
import { FaChartBar, FaFileAlt } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('profit-loss');
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Report data
    const [supplierReport, setSupplierReport] = useState([]);
    const [categoryReport, setCategoryReport] = useState([]);
    const [sizeReport, setSizeReport] = useState([]);
    const [profitLossReport, setProfitLossReport] = useState(null);

    const API_URL = 'http://localhost:5000/api';

    useEffect(() => {
        fetchReport();
    }, [activeTab, startDate, endDate]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (startDate) params.append('startDate', startDate);
            if (endDate) params.append('endDate', endDate);

            let endpoint = '';
            switch (activeTab) {
                case 'supplier':
                    endpoint = `/reports/supplier?${params}`;
                    break;
                case 'category':
                    endpoint = `/reports/category?${params}`;
                    break;
                case 'size':
                    endpoint = `/reports/size?${params}`;
                    break;
                case 'profit-loss':
                    endpoint = `/reports/profit-loss?${params}`;
                    break;
                default:
                    return;
            }

            const res = await axios.get(`${API_URL}${endpoint}`);
            if (res.data.success) {
                switch (activeTab) {
                    case 'supplier':
                        setSupplierReport(res.data.data);
                        break;
                    case 'category':
                        setCategoryReport(res.data.data);
                        break;
                    case 'size':
                        setSizeReport(res.data.data);
                        break;
                    case 'profit-loss':
                        setProfitLossReport(res.data.data);
                        break;
                }
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to load report');
        } finally {
            setLoading(false);
        }
    };

    const renderProfitLossReport = () => {
        if (!profitLossReport) return null;

        return (
            <Row className="g-4">
                <Col md={3}>
                    <Card className="border-0 shadow-sm">
                        <Card.Body>
                            <div className="text-muted small">Total Revenue</div>
                            <h3 className="fw-bold text-success">Rs {profitLossReport.totalRevenue.toLocaleString()}</h3>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm">
                        <Card.Body>
                            <div className="text-muted small">Cost of Goods Sold</div>
                            <h3 className="fw-bold text-danger">Rs {profitLossReport.totalCOGS.toLocaleString()}</h3>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm">
                        <Card.Body>
                            <div className="text-muted small">Gross Profit</div>
                            <h3 className="fw-bold text-primary">Rs {profitLossReport.grossProfit.toLocaleString()}</h3>
                            <small className="text-muted">{profitLossReport.grossProfitMargin}% margin</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm">
                        <Card.Body>
                            <div className="text-muted small">Net Profit</div>
                            <h3 className={`fw-bold ${profitLossReport.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                                Rs {profitLossReport.netProfit.toLocaleString()}
                            </h3>
                            <small className="text-muted">{profitLossReport.netProfitMargin}% margin</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={12}>
                    <Card className="border-0 shadow-sm">
                        <Card.Body>
                            <h6 className="fw-bold mb-3">Breakdown</h6>
                            <Table bordered>
                                <tbody>
                                    <tr>
                                        <td className="fw-bold">Total Revenue</td>
                                        <td className="text-end">Rs {profitLossReport.totalRevenue.toLocaleString()}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold">Less: Cost of Goods Sold</td>
                                        <td className="text-end text-danger">- Rs {profitLossReport.totalCOGS.toLocaleString()}</td>
                                    </tr>
                                    <tr className="table-light">
                                        <td className="fw-bold">Gross Profit</td>
                                        <td className="text-end fw-bold">Rs {profitLossReport.grossProfit.toLocaleString()}</td>
                                    </tr>
                                    <tr>
                                        <td className="fw-bold">Less: Operating Expenses</td>
                                        <td className="text-end text-danger">- Rs {profitLossReport.totalExpenses.toLocaleString()}</td>
                                    </tr>
                                    <tr className="table-primary">
                                        <td className="fw-bold">Net Profit</td>
                                        <td className={`text-end fw-bold ${profitLossReport.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                                            Rs {profitLossReport.netProfit.toLocaleString()}
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        );
    };

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold mb-1"><FaChartBar className="me-2" />Reports</h2>
                    <p className="text-muted mb-0">Business insights and analytics</p>
                </div>
            </div>

            <Card className="border-0 shadow-sm mb-4">
                <Card.Body>
                    <Row className="g-3">
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="small fw-bold">Start Date</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="small fw-bold">End Date</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4} className="d-flex align-items-end">
                            <Button variant="outline-secondary" onClick={() => { setStartDate(''); setEndDate(''); }}>
                                Clear Dates
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Nav variant="tabs" className="mb-4">
                <Nav.Item>
                    <Nav.Link active={activeTab === 'profit-loss'} onClick={() => setActiveTab('profit-loss')}>
                        Profit & Loss
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link active={activeTab === 'supplier'} onClick={() => setActiveTab('supplier')}>
                        Supplier Report
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link active={activeTab === 'category'} onClick={() => setActiveTab('category')}>
                        Category Report
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link active={activeTab === 'size'} onClick={() => setActiveTab('size')}>
                        Size Report
                    </Nav.Link>
                </Nav.Item>
            </Nav>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                </div>
            ) : (
                <>
                    {activeTab === 'profit-loss' && renderProfitLossReport()}

                    {activeTab === 'supplier' && (
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="fw-bold mb-3">Supplier Performance</h6>
                                <Table hover responsive>
                                    <thead className="bg-light">
                                        <tr>
                                            <th>Supplier</th>
                                            <th className="text-end">Total Purchases</th>
                                            <th className="text-end">Total Sales</th>
                                            <th className="text-end">Current Stock Value</th>
                                            <th className="text-end">Current Stock Qty</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {supplierReport.map((item, index) => (
                                            <tr key={index}>
                                                <td className="fw-bold">{item.supplier}</td>
                                                <td className="text-end">Rs {item.totalPurchases.toLocaleString()}</td>
                                                <td className="text-end">Rs {item.totalSales.toLocaleString()}</td>
                                                <td className="text-end">Rs {item.currentStockValue.toLocaleString()}</td>
                                                <td className="text-end">{item.currentStockQty}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    )}

                    {activeTab === 'category' && (
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="fw-bold mb-3">Category Performance</h6>
                                <Table hover responsive>
                                    <thead className="bg-light">
                                        <tr>
                                            <th>Category</th>
                                            <th className="text-end">Total Sales (Qty)</th>
                                            <th className="text-end">Total Revenue</th>
                                            <th className="text-end">Current Stock</th>
                                            <th className="text-end">Stock Value</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {categoryReport.map((item, index) => (
                                            <tr key={index}>
                                                <td className="fw-bold">{item.category}</td>
                                                <td className="text-end">{item.totalSales}</td>
                                                <td className="text-end">Rs {item.totalRevenue.toLocaleString()}</td>
                                                <td className="text-end">{item.currentStock}</td>
                                                <td className="text-end">Rs {item.currentStockValue.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    )}

                    {activeTab === 'size' && (
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <h6 className="fw-bold mb-3">Size Distribution</h6>
                                <Table hover responsive>
                                    <thead className="bg-light">
                                        <tr>
                                            <th>Size</th>
                                            <th className="text-end">Current Stock</th>
                                            <th className="text-end">Total Sales (Qty)</th>
                                            <th className="text-end">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sizeReport.map((item, index) => (
                                            <tr key={index}>
                                                <td className="fw-bold">{item.size}</td>
                                                <td className="text-end">{item.currentStock}</td>
                                                <td className="text-end">{item.totalSales}</td>
                                                <td className="text-end">Rs {item.revenue.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
};

export default Reports;
