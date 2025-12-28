import React, { useState, useEffect } from 'react';
import { Modal, Button, Form, Spinner, Badge, Row, Col, Alert, Nav } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';

const ReturnCustomerModal = ({ show, onHide, onReturnComplete }) => {
    const [mode, setMode] = useState('return'); // 'return' or 'exchange'
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedSize, setSelectedSize] = useState('');
    const [quantity, setQuantity] = useState('');
    const [refundAmount, setRefundAmount] = useState('');
    const [customerName, setCustomerName] = useState('');

    // Exchange mode
    const [replacementSearchTerm, setReplacementSearchTerm] = useState('');
    const [replacementResults, setReplacementResults] = useState([]);
    const [replacementProduct, setReplacementProduct] = useState(null);
    const [replacementSize, setReplacementSize] = useState('');
    const [replacementQty, setReplacementQty] = useState('');

    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);

    const API_URL = 'http://localhost:5000/api';

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (searchTerm.length > 1 && !selectedProduct) {
                searchProducts();
            } else if (searchTerm.length === 0) {
                setSearchResults([]);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, selectedProduct]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (replacementSearchTerm.length > 1 && !replacementProduct) {
                searchReplacementProducts();
            } else if (replacementSearchTerm.length === 0) {
                setReplacementResults([]);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [replacementSearchTerm, replacementProduct]);

    const searchProducts = async () => {
        try {
            setSearching(true);
            const res = await axios.get(`${API_URL}/products?search=${searchTerm}&limit=5`);
            if (res.data.success) {
                setSearchResults(res.data.data.products);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setSearching(false);
        }
    };

    const searchReplacementProducts = async () => {
        try {
            const res = await axios.get(`${API_URL}/products?search=${replacementSearchTerm}&limit=5`);
            if (res.data.success) {
                setReplacementResults(res.data.data.products);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleSelectProduct = (product) => {
        setSelectedProduct(product);
        setSearchTerm(product.name);
        setSearchResults([]);
        // Auto-set refund amount based on sale price
        if (quantity) {
            setRefundAmount(product.salePrice * parseInt(quantity));
        }
    };

    const handleSelectReplacement = (product) => {
        setReplacementProduct(product);
        setReplacementSearchTerm(product.name);
        setReplacementResults([]);
    };

    const handleClearSelection = () => {
        setSelectedProduct(null);
        setSearchTerm('');
        setSearchResults([]);
        setSelectedSize('');
        setQuantity('');
        setRefundAmount('');
        setCustomerName('');
        setReplacementProduct(null);
        setReplacementSearchTerm('');
        setReplacementSize('');
        setReplacementQty('');
    };

    const calculateDifference = () => {
        if (!selectedProduct || !replacementProduct) return 0;
        const returnAmt = parseFloat(refundAmount) || (selectedProduct.salePrice * parseInt(quantity || 1));
        const replaceAmt = replacementProduct.salePrice * parseInt(replacementQty || 1);
        return replaceAmt - returnAmt;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (mode === 'return') {
            if (!selectedProduct || !quantity || !refundAmount || !selectedSize) {
                toast.error('Please fill all required fields including size');
                return;
            }

            try {
                setLoading(true);
                await axios.post(`${API_URL}/transactions/return-from-customer`, {
                    product: selectedProduct._id,
                    quantity: parseInt(quantity),
                    size: selectedSize,
                    refundAmount: parseFloat(refundAmount),
                    customerName: customerName || 'Walk-in Customer',
                    notes: `Returned from ${customerName || 'Customer'} - Size: ${selectedSize}`
                });

                toast.success(`Product returned successfully`);
                onReturnComplete();
                onHide();
                handleClearSelection();
            } catch (error) {
                console.error(error);
                toast.error(error.response?.data?.message || 'Failed to process return');
            } finally {
                setLoading(false);
            }
        } else {
            // Exchange mode
            if (!selectedProduct || !replacementProduct || !selectedSize || !replacementSize) {
                toast.error('Please select both return and replacement items with sizes');
                return;
            }

            try {
                setLoading(true);
                const returnAmt = parseFloat(refundAmount) || (selectedProduct.salePrice * parseInt(quantity));

                await axios.post(`${API_URL}/transactions/exchange`, {
                    returnItem: {
                        product: selectedProduct._id,
                        size: selectedSize,
                        quantity: parseInt(quantity),
                        refundAmount: returnAmt
                    },
                    replacementItem: {
                        product: replacementProduct._id,
                        size: replacementSize,
                        quantity: parseInt(replacementQty || 1)
                    },
                    customerName: customerName || 'Walk-in Customer',
                    notes: `Exchange: ${selectedProduct.name} (${selectedSize}) for ${replacementProduct.name} (${replacementSize})`
                });

                toast.success('Exchange completed successfully');
                onReturnComplete();
                onHide();
                handleClearSelection();
            } catch (error) {
                console.error(error);
                toast.error(error.response?.data?.message || 'Failed to process exchange');
            } finally {
                setLoading(false);
            }
        }
    };

    const renderSizeSelector = (product, value, onChange) => {
        if (!product || !product.sizes) return null;

        const sizes = [
            { key: 'small', label: 'S', stock: product.sizes.small || 0 },
            { key: 'medium', label: 'M', stock: product.sizes.medium || 0 },
            { key: 'large', label: 'L', stock: product.sizes.large || 0 },
            { key: 'extraLarge', label: 'XL', stock: product.sizes.extraLarge || 0 }
        ];

        return (
            <div className="d-flex gap-2">
                {sizes.map(size => (
                    <div
                        key={size.key}
                        className={`p-2 border rounded text-center ${value === size.key ? 'border-primary bg-primary bg-opacity-10' : ''}`}
                        style={{ cursor: 'pointer', minWidth: '60px' }}
                        onClick={() => onChange(size.key)}
                    >
                        <div className="fw-bold">{size.label}</div>
                        <small className="text-muted">{size.stock}</small>
                    </div>
                ))}
            </div>
        );
    };

    const difference = calculateDifference();

    return (
        <Modal show={show} onHide={onHide} centered size="lg">
            <Modal.Header closeButton>
                <Modal.Title>Customer Return / Exchange</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Nav variant="pills" className="mb-3">
                    <Nav.Item>
                        <Nav.Link active={mode === 'return'} onClick={() => setMode('return')}>Return Only</Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link active={mode === 'exchange'} onClick={() => setMode('exchange')}>Exchange</Nav.Link>
                    </Nav.Item>
                </Nav>

                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>Customer Name</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Enter customer name"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                        />
                    </Form.Group>

                    <h6 className="fw-bold mb-2">Return Item</h6>
                    <Form.Group className="mb-3">
                        <Form.Label>Search Product</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Type product name..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                if (selectedProduct) setSelectedProduct(null);
                            }}
                            disabled={!!selectedProduct}
                        />
                        {searching && <div className="text-muted mt-1"><small>Searching...</small></div>}
                        {!searching && searchTerm.length > 1 && searchResults.length === 0 && !selectedProduct && (
                            <div className="text-danger mt-1"><small>No products found</small></div>
                        )}
                        {searchResults.length > 0 && !selectedProduct && (
                            <div className="border rounded mt-1 shadow-sm bg-white" style={{ maxHeight: '200px', overflowY: 'auto', position: 'absolute', zIndex: 1000, width: '90%' }}>
                                {searchResults.map(p => (
                                    <div
                                        key={p._id}
                                        className="p-2 border-bottom hover-bg-light"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => handleSelectProduct(p)}
                                    >
                                        <div className="fw-bold">{p.name}</div>
                                        <div className="d-flex justify-content-between">
                                            <small className="text-muted">Rs {p.salePrice}</small>
                                            <small className="text-muted">Stock: {p.totalQuantity || 0}</small>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Form.Group>

                    {selectedProduct && (
                        <>
                            <Form.Group className="mb-3">
                                <Form.Label>Select Size</Form.Label>
                                {renderSizeSelector(selectedProduct, selectedSize, setSelectedSize)}
                            </Form.Group>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Quantity</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="1"
                                            value={quantity}
                                            onChange={(e) => {
                                                setQuantity(e.target.value);
                                                if (selectedProduct) {
                                                    setRefundAmount(selectedProduct.salePrice * parseInt(e.target.value || 1));
                                                }
                                            }}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Refund Amount</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={refundAmount}
                                            onChange={(e) => setRefundAmount(e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </>
                    )}

                    {mode === 'exchange' && (
                        <>
                            <hr />
                            <h6 className="fw-bold mb-2">Replacement Item</h6>
                            <Form.Group className="mb-3">
                                <Form.Label>Search Replacement Product</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Type product name..."
                                    value={replacementSearchTerm}
                                    onChange={(e) => {
                                        setReplacementSearchTerm(e.target.value);
                                        if (replacementProduct) setReplacementProduct(null);
                                    }}
                                    disabled={!!replacementProduct}
                                />
                                {replacementResults.length === 0 && replacementSearchTerm.length > 1 && !replacementProduct && (
                                    <div className="text-danger mt-1"><small>No products found</small></div>
                                )}
                                {replacementResults.length > 0 && !replacementProduct && (
                                    <div className="border rounded mt-1 shadow-sm bg-white" style={{ maxHeight: '200px', overflowY: 'auto', position: 'absolute', zIndex: 1000, width: '90%' }}>
                                        {replacementResults.map(p => (
                                            <div
                                                key={p._id}
                                                className="p-2 border-bottom hover-bg-light"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => handleSelectReplacement(p)}
                                            >
                                                <div className="fw-bold">{p.name}</div>
                                                <div className="d-flex justify-content-between">
                                                    <small className="text-muted">Rs {p.salePrice}</small>
                                                    <small className="text-muted">Stock: {p.totalQuantity || 0}</small>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Form.Group>

                            {replacementProduct && (
                                <>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Select Size</Form.Label>
                                        {renderSizeSelector(replacementProduct, replacementSize, setReplacementSize)}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Quantity</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="1"
                                            value={replacementQty}
                                            onChange={(e) => setReplacementQty(e.target.value)}
                                            placeholder="1"
                                        />
                                    </Form.Group>

                                    <Alert variant={difference > 0 ? 'warning' : difference < 0 ? 'success' : 'info'}>
                                        <strong>Difference: Rs {Math.abs(difference).toFixed(2)}</strong>
                                        {difference > 0 && <div>Customer pays extra</div>}
                                        {difference < 0 && <div>Refund to customer</div>}
                                        {difference === 0 && <div>Even exchange</div>}
                                    </Alert>
                                </>
                            )}
                        </>
                    )}

                    <div className="d-flex justify-content-end gap-2 mt-3">
                        <Button variant="secondary" onClick={() => { onHide(); handleClearSelection(); }}>Cancel</Button>
                        <Button variant="primary" type="submit" disabled={loading}>
                            {loading ? <Spinner size="sm" animation="border" /> : mode === 'return' ? 'Confirm Return' : 'Confirm Exchange'}
                        </Button>
                    </div>
                </Form>
            </Modal.Body>
        </Modal>
    );
};

export default ReturnCustomerModal;
