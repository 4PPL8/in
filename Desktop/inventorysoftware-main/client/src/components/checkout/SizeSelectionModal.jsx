import React, { useState } from 'react';
import { Modal, Button, Form, Badge, Row, Col } from 'react-bootstrap';

const SizeSelectionModal = ({ show, onHide, product, onConfirm }) => {
    const [selectedSize, setSelectedSize] = useState('');
    const [quantity, setQuantity] = useState(1);

    if (!product) return null;

    const sizes = product.sizes || {};
    const sizeOptions = [
        { key: 'small', label: 'Small', stock: sizes.small || 0 },
        { key: 'medium', label: 'Medium', stock: sizes.medium || 0 },
        { key: 'large', label: 'Large', stock: sizes.large || 0 },
        { key: 'extraLarge', label: 'XL', stock: sizes.extraLarge || 0 }
    ];

    const handleConfirm = () => {
        if (!selectedSize) {
            alert('Please select a size');
            return;
        }
        const maxStock = sizes[selectedSize] || 0;
        if (quantity > maxStock) {
            alert(`Only ${maxStock} items available in ${selectedSize}`);
            return;
        }
        onConfirm({ ...product, selectedSize, quantity });
        setSelectedSize('');
        setQuantity(1);
        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>Select Size - {product.name}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="mb-3">
                    <div className="fw-bold mb-2">Available Sizes:</div>
                    <Row className="g-2">
                        {sizeOptions.map(size => (
                            <Col xs={6} key={size.key}>
                                <div
                                    className={`p-3 border rounded text-center ${selectedSize === size.key ? 'border-primary bg-primary bg-opacity-10' : ''
                                        } ${size.stock === 0 ? 'opacity-50' : 'cursor-pointer'}`}
                                    style={{ cursor: size.stock === 0 ? 'not-allowed' : 'pointer' }}
                                    onClick={() => size.stock > 0 && setSelectedSize(size.key)}
                                >
                                    <div className="fw-bold">{size.label}</div>
                                    <Badge bg={size.stock > 0 ? 'success' : 'danger'} className="mt-1">
                                        {size.stock} in stock
                                    </Badge>
                                </div>
                            </Col>
                        ))}
                    </Row>
                </div>

                {selectedSize && (
                    <Form.Group>
                        <Form.Label>Quantity</Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            max={sizes[selectedSize]}
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                        />
                        <Form.Text className="text-muted">
                            Max: {sizes[selectedSize]} available
                        </Form.Text>
                    </Form.Group>
                )}

                <div className="mt-3 p-2 bg-light rounded">
                    <div className="d-flex justify-content-between">
                        <span>Price:</span>
                        <span className="fw-bold">Rs {product.salePrice}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                        <span>Supplier:</span>
                        <span className="text-muted">{product.supplier || 'N/A'}</span>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>Cancel</Button>
                <Button variant="primary" onClick={handleConfirm}>Add to Cart</Button>
            </Modal.Footer>
        </Modal>
    );
};

export default SizeSelectionModal;
