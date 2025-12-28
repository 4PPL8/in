import React, { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaExchangeAlt } from 'react-icons/fa';

const TransferModal = ({ show, onHide, onTransferComplete }) => {
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [fromMethod, setFromMethod] = useState('');
    const [toMethod, setToMethod] = useState('');
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    const API_URL = 'http://localhost:5000/api';

    useEffect(() => {
        if (show) {
            fetchPaymentMethods();
        }
    }, [show]);

    const fetchPaymentMethods = async () => {
        try {
            const res = await axios.get(`${API_URL}/payment-methods`);
            if (res.data.success) {
                setPaymentMethods(res.data.data);
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to load payment methods');
        }
    };

    const handleClear = () => {
        setFromMethod('');
        setToMethod('');
        setAmount('');
        setNotes('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!fromMethod || !toMethod || !amount) {
            toast.error('Please fill all required fields');
            return;
        }

        if (fromMethod === toMethod) {
            toast.error('Cannot transfer to the same account');
            return;
        }

        const fromMethodObj = paymentMethods.find(m => m._id === fromMethod);
        if (fromMethodObj && fromMethodObj.currentBalance < parseFloat(amount)) {
            toast.error(`Insufficient balance in ${fromMethodObj.name}`);
            return;
        }

        try {
            setLoading(true);
            await axios.post(`${API_URL}/transactions/internal-transfer`, {
                fromPaymentMethod: fromMethod,
                toPaymentMethod: toMethod,
                amount: parseFloat(amount),
                notes: notes || 'Internal transfer'
            });

            toast.success('Transfer completed successfully');
            onTransferComplete();
            onHide();
            handleClear();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Transfer failed');
        } finally {
            setLoading(false);
        }
    };

    const fromMethodObj = paymentMethods.find(m => m._id === fromMethod);
    const toMethodObj = paymentMethods.find(m => m._id === toMethod);

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <FaExchangeAlt className="me-2" />
                    Internal Transfer
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>From Account</Form.Label>
                        <Form.Select
                            value={fromMethod}
                            onChange={(e) => setFromMethod(e.target.value)}
                            required
                        >
                            <option value="">Select source account...</option>
                            {paymentMethods.map(method => (
                                <option key={method._id} value={method._id}>
                                    {method.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>

                    <div className="text-center mb-3">
                        <FaExchangeAlt size={24} className="text-primary" />
                    </div>

                    <Form.Group className="mb-3">
                        <Form.Label>To Account</Form.Label>
                        <Form.Select
                            value={toMethod}
                            onChange={(e) => setToMethod(e.target.value)}
                            required
                        >
                            <option value="">Select destination account...</option>
                            {paymentMethods
                                .filter(method => method._id !== fromMethod)
                                .map(method => (
                                    <option key={method._id} value={method._id}>
                                        {method.name}
                                    </option>
                                ))}
                        </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-3">
                        <Form.Label>Amount</Form.Label>
                        <Form.Control
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount to transfer"
                            required
                        />
                        {fromMethodObj && amount && parseFloat(amount) > fromMethodObj.currentBalance && (
                            <Form.Text className="text-danger">
                                Insufficient balance. Available: Rs {fromMethodObj.currentBalance.toLocaleString()}
                            </Form.Text>
                        )}
                    </Form.Group>

                    <Form.Group className="mb-3">
                        <Form.Label>Notes (Optional)</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Reason for transfer..."
                        />
                    </Form.Group>

                    {fromMethodObj && toMethodObj && amount && parseFloat(amount) > 0 && (
                        <Alert variant="info">
                            <strong>Transfer Summary:</strong>
                            <div className="mt-2">
                                <Row>
                                    <Col xs={6}>
                                        <small className="text-muted">From: {fromMethodObj.name}</small>
                                        <div>Rs {fromMethodObj.currentBalance.toLocaleString()}</div>
                                        <div className="text-danger">- Rs {parseFloat(amount).toLocaleString()}</div>
                                        <div className="fw-bold">= Rs {(fromMethodObj.currentBalance - parseFloat(amount)).toLocaleString()}</div>
                                    </Col>
                                    <Col xs={6}>
                                        <small className="text-muted">To: {toMethodObj.name}</small>
                                        <div>Rs {toMethodObj.currentBalance.toLocaleString()}</div>
                                        <div className="text-success">+ Rs {parseFloat(amount).toLocaleString()}</div>
                                        <div className="fw-bold">= Rs {(toMethodObj.currentBalance + parseFloat(amount)).toLocaleString()}</div>
                                    </Col>
                                </Row>
                            </div>
                        </Alert>
                    )}

                    <div className="d-flex justify-content-end gap-2">
                        <Button variant="secondary" onClick={() => { onHide(); handleClear(); }}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" disabled={loading}>
                            {loading ? 'Processing...' : 'Confirm Transfer'}
                        </Button>
                    </div>
                </Form>
            </Modal.Body>
        </Modal>
    );
};

export default TransferModal;
