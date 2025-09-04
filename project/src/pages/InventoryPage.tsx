import React, { useState } from 'react';
import { Plus, Package, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Product } from '../types';
import Table from '../components/Common/Table';
import Modal from '../components/Common/Modal';
import FormField from '../components/Common/FormField';
import StatsCard from '../components/Common/StatsCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import { validateForm, ValidationRules } from '../utils/validation';

const InventoryPage: React.FC = () => {
  const { products, addProduct, updateProduct, deleteProduct } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    price: 0,
    stock: 0,
    minStock: 0,
    supplier: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validationRules: ValidationRules = {
    name: { required: true, minLength: 2, maxLength: 100 },
    description: { required: true, minLength: 10, maxLength: 500 },
    category: { required: true, minLength: 2, maxLength: 50 },
    price: { required: true, min: 0.01 },
    stock: { required: true, min: 0 },
    minStock: { required: true, min: 0 },
    supplier: { required: true, minLength: 2, maxLength: 100 },
  };

  const lowStockCount = products.filter(p => p.stock <= p.minStock).length;
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  const categories = [...new Set(products.map(p => p.category))];

  const handleInputChange = (field: string) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      price: 0,
      stock: 0,
      minStock: 0,
      supplier: '',
    });
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(formData, validationRules);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, formData);
      setEditingProduct(null);
    } else {
      addProduct(formData);
      setShowAddModal(false);
    }
    resetForm();
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      category: product.category,
      price: product.price,
      stock: product.stock,
      minStock: product.minStock,
      supplier: product.supplier,
    });
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingProduct(null);
    resetForm();
  };
  const handleDelete = (productId: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      deleteProduct(productId);
    }
  };
  const columns = [
    {
      key: 'name',
      label: 'Product Name',
      sortable: true,
      render: (value: string, row: Product) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <Package className="text-blue-600" size={20} />
          </div>
          <div>
            <p className="font-medium text-gray-900">{value}</p>
            <p className="text-sm text-gray-600">{row.category}</p>
          </div>
        </div>
      )
    },
    {
      key: 'description', label: 'Description', render: (value: string) => (
        <span className="text-gray-600">{value.length > 50 ? value.substring(0, 50) + '...' : value}</span>
      )
    },
    { key: 'price', label: 'Price', sortable: true, render: (value: number) => formatCurrency(value) },
    {
      key: 'stock',
      label: 'Stock',
      sortable: true,
      render: (value: number, row: Product) => (
        <div className="flex items-center space-x-2">
          <span className={`font-medium ${value <= row.minStock ? 'text-red-600' : 'text-gray-900'}`}>
            {value}
          </span>
          {value <= row.minStock && <AlertTriangle className="text-red-500" size={16} />}
        </div>
      )
    },
    { key: 'minStock', label: 'Min Stock', sortable: true },
    { key: 'supplier', label: 'Supplier', sortable: true },
    { key: 'createdAt', label: 'Added', sortable: true, render: (value: Date) => formatDate(value) },
    {
  key: 'actions',
  label: 'Actions',
  render: (value: any, row: Product) => (
    <div className="flex space-x-2">
      <button
        onClick={() => handleEdit(row)}
        className="text-blue-600 hover:text-blue-800 transition-colors"
      >
        <Edit size={16} />
      </button>
      <button
        onClick={() => handleDelete(row.id)}
        className="text-red-600 hover:text-red-800 transition-colors"
      >
        <Trash2 size={16} />
      </button>
    </div>
  )
}
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600 mt-2">Manage your products and stock levels</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Add Product</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Total Products"
          value={products.length}
          icon={Package}
          color="blue"
        />
        <StatsCard
          title="Low Stock Items"
          value={lowStockCount}
          icon={AlertTriangle}
          color="red"
        />
        <StatsCard
          title="Categories"
          value={categories.length}
          icon={Package}
          color="purple"
        />
        <StatsCard
          title="Total Value"
          value={formatCurrency(totalValue)}
          icon={Package}
          color="green"
        />
      </div>

      {/* Products Table */}
      <Table
        columns={columns}
        data={products}
        searchPlaceholder="Search products..."
      />

      {/* Add/Edit Product Modal */}
      <Modal
        isOpen={showAddModal || !!editingProduct}
        onClose={handleCloseModal}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Product Name"
              value={formData.name}
              onChange={handleInputChange('name')}
              placeholder="Enter product name"
              required
              error={errors.name}
            />
            <FormField
              label="Category"
              value={formData.category}
              onChange={handleInputChange('category')}
              placeholder="Enter category"
              required
              error={errors.category}
            />
          </div>

          <FormField
            label="Description"
            type="textarea"
            value={formData.description}
            onChange={handleInputChange('description')}
            placeholder="Enter product description"
            required
            error={errors.description}
            rows={3}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Price"
              type="number"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={handleInputChange('price')}
              placeholder="0.00"
              required
              error={errors.price}
            />
            <FormField
              label="Supplier"
              value={formData.supplier}
              onChange={handleInputChange('supplier')}
              placeholder="Enter supplier name"
              required
              error={errors.supplier}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Current Stock"
              type="number"
              min="0"
              value={formData.stock}
              onChange={handleInputChange('stock')}
              placeholder="0"
              required
              error={errors.stock}
            />
            <FormField
              label="Minimum Stock"
              type="number"
              min="0"
              value={formData.minStock}
              onChange={handleInputChange('minStock')}
              placeholder="0"
              required
              error={errors.minStock}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {editingProduct ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InventoryPage;