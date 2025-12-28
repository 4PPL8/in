import React, { useEffect, useState } from 'react'
import { Button, Row, Col, InputGroup, Form, Spinner, Nav, Card } from 'react-bootstrap'
import { FaPlus, FaSearch, FaFolder, FaFilter } from 'react-icons/fa'
import axios from 'axios'
import { toast } from 'react-toastify'
import ProductList from '../components/inventory/ProductList'
import ProductForm from '../components/inventory/ProductForm'
import StockActions from '../components/inventory/StockActions'
import CategoryManager from '../components/inventory/CategoryManager'
import RestockModal from '../components/inventory/RestockModal'
import ReturnSupplierModal from '../components/inventory/ReturnSupplierModal'

import ReturnCustomerModal from '../components/inventory/ReturnCustomerModal'
import BulkProductModal from '../components/inventory/BulkProductModal'
import TransferModal from '../components/inventory/TransferModal'

const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [showRestockModal, setShowRestockModal] = useState(false);
    const [showReturnSupplierModal, setShowReturnSupplierModal] = useState(false);

    const [showReturnCustomerModal, setShowReturnCustomerModal] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedSize, setSelectedSize] = useState('');
    const [supplierFilter, setSupplierFilter] = useState('');

    const [activeTab, setActiveTab] = useState('products');

    const API_URL = 'http://localhost:5000/api';

    const fetchData = async () => {
        try {
            setLoading(true);

            // Build query string
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);
            if (selectedCategory) params.append('category', selectedCategory);
            if (selectedSize) params.append('size', selectedSize);
            if (supplierFilter) params.append('supplier', supplierFilter);

            const [productsRes, categoriesRes] = await Promise.all([
                axios.get(`${API_URL}/products?${params.toString()}`),
                axios.get(`${API_URL}/products/categories`)
            ]);

            if (productsRes.data.success) {
                setProducts(productsRes.data.data.products);
            }
            if (categoriesRes.data.success) {
                setCategories(categoriesRes.data.data);
            }
        } catch (error) {
            console.error('Error fetching inventory:', error);
            toast.error('Failed to load inventory');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [searchTerm, selectedCategory, selectedSize, supplierFilter]);

    const handleAddProduct = () => {
        setEditingProduct(null);
        setShowForm(true);
    };

    const handleEditProduct = (product) => {
        setEditingProduct(product);
        setShowForm(true);
    };

    const handleDeleteProduct = async (id) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                await axios.delete(`${API_URL}/products/${id}`);
                toast.success('Product deleted successfully');
                fetchData();
            } catch (error) {
                toast.error('Failed to delete product');
            }
        }
    };

    const handleFormSubmit = async (data) => {
        try {
            if (editingProduct) {
                await axios.put(`${API_URL}/products/${editingProduct._id}`, data);
                toast.success('Product updated successfully');
            } else {
                await axios.post(`${API_URL}/products`, data);
                toast.success('Product added successfully');
            }
            setShowForm(false);
            fetchData();
        } catch (error) {
            toast.error('Failed to save product');
        }
    };

    const handleStockAction = (action) => {
        if (action === 'add_stock') {
            setShowRestockModal(true);
        } else if (action === 'return_supplier') {
            setShowReturnSupplierModal(true);
        } else if (action === 'return_customer') {
            setShowReturnCustomerModal(true);
        } else if (action === 'internal_transfer') {
            setShowTransferModal(true);
        } else {
            console.warn('Unknown action:', action);
        }
    };

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold mb-1">Inventory</h2>
                    <p className="text-muted mb-0">Manage your products, stock, and returns</p>
                </div>
                <div className="d-flex gap-2">
                    <Button variant="outline-dark" className="d-flex align-items-center" onClick={() => setShowCategoryManager(true)}>
                        <FaFolder className="me-2" /> Manage Categories
                    </Button>
                    <Button variant="outline-primary" className="d-flex align-items-center" onClick={() => setShowBulkModal(true)}>
                        <FaPlus className="me-2" /> Bulk Add
                    </Button>
                    <Button variant="primary" className="d-flex align-items-center" onClick={handleAddProduct}>
                        <FaPlus className="me-2" /> Add Product
                    </Button>
                </div>
            </div>

            <div className="mb-4">
                <Nav variant="pills" className="bg-light d-inline-flex p-1 rounded" activeKey={activeTab}>
                    <Nav.Item>
                        <Nav.Link
                            eventKey="products"
                            onClick={() => setActiveTab('products')}
                            className={activeTab === 'products' ? 'bg-white shadow-sm text-dark fw-bold' : 'text-muted'}
                        >
                            Products
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            eventKey="actions"
                            onClick={() => setActiveTab('actions')}
                            className={activeTab === 'actions' ? 'bg-white shadow-sm text-dark fw-bold' : 'text-muted'}
                        >
                            Stock Actions
                        </Nav.Link>
                    </Nav.Item>
                </Nav>
            </div>

            {activeTab === 'products' && (
                <>
                    <Card className="mb-4 border-0 shadow-sm">
                        <Card.Body>
                            <Row className="g-3">
                                <Col md={4}>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-white border-end-0">
                                            <FaSearch className="text-muted" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            placeholder="Search products..."
                                            className="border-start-0"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        value={selectedCategory}
                                        onChange={(e) => setSelectedCategory(e.target.value)}
                                    >
                                        <option value="">All Categories</option>
                                        {categories.map(cat => (
                                            <option key={cat._id} value={cat.name}>{cat.name}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={selectedSize}
                                        onChange={(e) => setSelectedSize(e.target.value)}
                                    >
                                        <option value="">All Sizes</option>
                                        <option value="small">Small</option>
                                        <option value="medium">Medium</option>
                                        <option value="large">Large</option>
                                        <option value="extraLarge">Extra Large</option>
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-white border-end-0">
                                            <FaFilter className="text-muted" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            placeholder="Filter by Supplier"
                                            className="border-start-0"
                                            value={supplierFilter}
                                            onChange={(e) => setSupplierFilter(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <div className="bg-white p-4 rounded shadow-sm">
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                            </div>
                        ) : (
                            <ProductList
                                products={products}
                                onEdit={handleEditProduct}
                                onDelete={handleDeleteProduct}
                            />
                        )}
                    </div>
                </>
            )}

            {activeTab === 'actions' && (
                <div className="py-4">
                    <StockActions onAction={handleStockAction} />
                </div>
            )}

            <ProductForm
                show={showForm}
                onHide={() => setShowForm(false)}
                onSubmit={handleFormSubmit}
                initialData={editingProduct}
                categories={categories}
            />

            <CategoryManager
                show={showCategoryManager}
                onHide={() => setShowCategoryManager(false)}
                onUpdate={fetchData}
            />

            <RestockModal
                show={showRestockModal}
                onHide={() => setShowRestockModal(false)}
                onStockAdded={fetchData}
            />

            <ReturnSupplierModal
                show={showReturnSupplierModal}
                onHide={() => setShowReturnSupplierModal(false)}
                onReturnComplete={fetchData}
            />

            <ReturnCustomerModal
                show={showReturnCustomerModal}
                onHide={() => setShowReturnCustomerModal(false)}
                onReturnComplete={fetchData}
            />

            <BulkProductModal
                show={showBulkModal}
                onHide={() => setShowBulkModal(false)}
                onSuccess={fetchData}
            />

            <TransferModal
                show={showTransferModal}
                onHide={() => setShowTransferModal(false)}
                onTransferComplete={fetchData}
            />
        </div>
    )
}

export default Inventory
