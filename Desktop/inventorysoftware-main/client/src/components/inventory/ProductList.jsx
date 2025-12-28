import React from 'react'
import { Table, Badge, Button } from 'react-bootstrap'
import { FaEdit, FaTrash } from 'react-icons/fa'

const ProductList = ({ products, onEdit, onDelete }) => {
    return (
        <div className="table-responsive">
            <Table hover className="align-middle">
                <thead className="bg-light">
                    <tr>
                        <th className="border-0 text-secondary small text-uppercase fw-normal ps-3">Product</th>
                        <th className="border-0 text-secondary small text-uppercase fw-normal">Category</th>
                        <th className="border-0 text-secondary small text-uppercase fw-normal">Cost</th>
                        <th className="border-0 text-secondary small text-uppercase fw-normal">Sale Price</th>
                        <th className="border-0 text-secondary small text-uppercase fw-normal text-center">Stock</th>
                        <th className="border-0 text-secondary small text-uppercase fw-normal text-end pe-3">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {products.length === 0 ? (
                        <tr>
                            <td colSpan="6" className="text-center py-4 text-muted">No products found</td>
                        </tr>
                    ) : (
                        products.map((product) => (
                            <tr key={product._id}>
                                <td className="ps-3">
                                    <div className="fw-bold text-dark">{product.name}</div>
                                    <small className="text-muted">Supplier: {product.supplier || 'N/A'}</small>
                                </td>
                                <td>
                                    <Badge bg="light" text="dark" className="border fw-normal rounded-pill px-3">
                                        {product.category}
                                    </Badge>
                                </td>
                                <td>Rs {product.costPrice.toLocaleString()}</td>
                                <td>Rs {product.salePrice.toLocaleString()}</td>
                                <td className="text-center">
                                    <div className="d-flex flex-column align-items-center">
                                        <Badge
                                            bg={product.totalQuantity <= (product.lowStockThreshold || 5) ? 'danger' : 'success'}
                                            className="mb-1"
                                        >
                                            Total: {product.totalQuantity}
                                        </Badge>
                                        <div className="d-flex gap-1" style={{ fontSize: '0.7rem' }}>
                                            <span title="Small" className="badge bg-light text-dark border">S: {product.sizes?.small || 0}</span>
                                            <span title="Medium" className="badge bg-light text-dark border">M: {product.sizes?.medium || 0}</span>
                                            <span title="Large" className="badge bg-light text-dark border">L: {product.sizes?.large || 0}</span>
                                            <span title="Extra Large" className="badge bg-light text-dark border">XL: {product.sizes?.extraLarge || 0}</span>
                                        </div>
                                    </div>
                                </td>
                                <td className="text-end pe-3">
                                    <Button variant="link" className="text-dark p-0 me-3 opacity-75 hover-opacity-100" onClick={() => onEdit(product)}>
                                        <FaEdit />
                                    </Button>
                                    <Button variant="link" className="text-danger p-0 opacity-75 hover-opacity-100" onClick={() => onDelete(product._id)}>
                                        <FaTrash />
                                    </Button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </Table>
        </div>
    )
}

export default ProductList
