import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, ListGroup, InputGroup } from 'react-bootstrap';
import { FaEdit, FaTrash, FaPlus, FaSave, FaTimes } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const CategoryManager = ({ show, onHide, onUpdate }) => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newCategory, setNewCategory] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');

    const API_URL = 'http://localhost:5000/api';

    const fetchCategories = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_URL}/products/categories`);
            if (res.data.success) {
                setCategories(res.data.data);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
            toast.error('Failed to load categories');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (show) {
            fetchCategories();
        }
    }, [show]);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newCategory.trim()) return;

        try {
            await axios.post(`${API_URL}/products/categories`, { name: newCategory });
            toast.success('Category added');
            setNewCategory('');
            fetchCategories();
            onUpdate(); // Notify parent to refresh
        } catch (error) {
            toast.error('Failed to add category');
        }
    };

    const handleUpdate = async (id) => {
        if (!editName.trim()) return;

        try {
            await axios.put(`${API_URL}/products/categories/${id}`, { name: editName });
            toast.success('Category updated');
            setEditingId(null);
            fetchCategories();
            onUpdate();
        } catch (error) {
            toast.error('Failed to update category');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure? This might affect products using this category.')) return;

        try {
            await axios.delete(`${API_URL}/products/categories/${id}`);
            toast.success('Category deleted');
            fetchCategories();
            onUpdate();
        } catch (error) {
            toast.error('Failed to delete category');
        }
    };

    const startEdit = (cat) => {
        setEditingId(cat._id);
        setEditName(cat.name);
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>Manage Categories</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Add New Category */}
                <Form onSubmit={handleAdd} className="mb-4">
                    <InputGroup>
                        <Form.Control
                            placeholder="New Category Name"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                        />
                        <Button variant="primary" type="submit">
                            <FaPlus /> Add
                        </Button>
                    </InputGroup>
                </Form>

                {/* List Categories */}
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <ListGroup variant="flush">
                        {categories.map((cat) => (
                            <ListGroup.Item key={cat._id} className="d-flex justify-content-between align-items-center">
                                {editingId === cat._id ? (
                                    <InputGroup size="sm">
                                        <Form.Control
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            autoFocus
                                        />
                                        <Button variant="success" onClick={() => handleUpdate(cat._id)}>
                                            <FaSave />
                                        </Button>
                                        <Button variant="secondary" onClick={() => setEditingId(null)}>
                                            <FaTimes />
                                        </Button>
                                    </InputGroup>
                                ) : (
                                    <>
                                        <span>{cat.name}</span>
                                        <div>
                                            <Button variant="link" className="text-primary p-0 me-2" onClick={() => startEdit(cat)}>
                                                <FaEdit />
                                            </Button>
                                            <Button variant="link" className="text-danger p-0" onClick={() => handleDelete(cat._id)}>
                                                <FaTrash />
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </ListGroup.Item>
                        ))}
                        {categories.length === 0 && !loading && (
                            <div className="text-center text-muted py-3">No categories found.</div>
                        )}
                    </ListGroup>
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default CategoryManager;
