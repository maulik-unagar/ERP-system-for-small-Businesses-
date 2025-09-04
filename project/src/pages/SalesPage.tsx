import React, { useState, useEffect } from 'react';
import { Plus, ShoppingCart, User, DollarSign, Calendar, Eye, FileText } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Order, Customer } from '../types';
import Table from '../components/Common/Table';
import Modal from '../components/Common/Modal';
import FormField from '../components/Common/FormField';
import StatsCard from '../components/Common/StatsCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import { validateForm, ValidationRules, emailPattern, phonePattern } from '../utils/validation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const SalesPage: React.FC = () => {
  const { orders, customers, products, addOrder, addCustomer, updateOrder } = useData();
  const [activeTab, setActiveTab] = useState<'orders' | 'customers' | 'invoices'>('orders');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [viewingCustomerOrders, setViewingCustomerOrders] = useState<Customer | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);

  const [orderForm, setOrderForm] = useState({
    customerId: '',
    items: [{ productId: '', quantity: 1, price: 0 }],
    status: 'pending' as const,
  });

  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    company: '',
  });

  const [orderErrors, setOrderErrors] = useState<{ [key: string]: string }>({});
  const [customerErrors, setCustomerErrors] = useState<{ [key: string]: string }>({});
 const phonePattern = /^[6-9]\d{9}$/;
  const customerValidationRules: ValidationRules = {
    name: { required: true, minLength: 2, maxLength: 100 },
    email: { required: true, pattern: emailPattern },
     phone: { 
      required: true, 
      pattern: phonePattern,
      custom: (value) => {
        // Additional Indian phone number validation
        if (!/^[6-9]/.test(value)) {
          return 'Indian phone numbers must start with 6, 7, 8, or 9';
        }
        if (value.length !== 10) {
          return 'Phone number must be 10 digits';
        }
        return null;
      }
    },
    address: { required: true, minLength: 10, maxLength: 200 },
  };

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const completedOrders = orders.filter(o => o.status === 'delivered').length;
  const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

  // Generate invoices from orders

  useEffect(() => {
    const generatedInvoices = orders.map(order => {
      const customer = customers.find(c => c.id === order.customerId);

      // Convert createdAt to Date object if it's a string
      const createdAt = typeof order.createdAt === 'string'
        ? new Date(order.createdAt)
        : order.createdAt;

      return {
        id: `INV-${order.id}`,
        orderId: order.id,
        customerId: order.customerId,
        customerName: customer ? customer.name : 'Unknown Customer',
        amount: order.total,
        status: order.status === 'delivered' ? 'paid' :
          order.status === 'cancelled' ? 'cancelled' : 'pending',
        issueDate: createdAt,
        dueDate: new Date(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from order date
        items: order.items
      };
    });
    setInvoices(generatedInvoices);
  }, [orders, customers]);

  const downloadInvoiceAsPDF = async (invoice: any) => {
    const invoiceElement = document.getElementById(`invoice-${invoice.id}`);

    if (invoiceElement) {
      try {
        const canvas = await html2canvas(invoiceElement);
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 295; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        pdf.save(`invoice-${invoice.id}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
      }
    }
  };

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? customer.name : 'Unknown Customer';
  };

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product ? product.name : 'Unknown Product';
  };

  const handleOrderInputChange = (field: string, value: any) => {
    setOrderForm(prev => ({ ...prev, [field]: value }));
    if (orderErrors[field]) {
      setOrderErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleCustomerInputChange = (field: string) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setCustomerForm(prev => ({ ...prev, [field]: e.target.value }));
    if (customerErrors[field]) {
      setCustomerErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const addOrderItem = () => {
    setOrderForm(prev => ({
      ...prev,
      items: [...prev.items, { productId: '', quantity: 1, price: 0 }]
    }));
  };

  const updateOrderItem = (index: number, updates: any) => {
    setOrderForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) => i === index ? { ...item, ...updates } : item)
    }));
  };

  const removeOrderItem = (index: number) => {
    setOrderForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!orderForm.customerId) {
      setOrderErrors({ customerId: 'Customer is required' });
      return;
    }

    if (orderForm.items.some(item => !item.productId || item.quantity <= 0)) {
      setOrderErrors({ items: 'All items must have a product and valid quantity' });
      return;
    }

    const total = orderForm.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    addOrder({ ...orderForm, total });
    setShowOrderModal(false);
    resetOrderForm();
  };

  const handleCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(customerForm, customerValidationRules);

    if (Object.keys(validationErrors).length > 0) {
      setCustomerErrors(validationErrors);
      return;
    }

    addCustomer(customerForm);
    setShowCustomerModal(false);
    resetCustomerForm();
  };

  const resetOrderForm = () => {
    setOrderForm({
      customerId: '',
      items: [{ productId: '', quantity: 1, price: 0 }],
      status: 'pending',
    });
    setOrderErrors({});
  };

  const resetCustomerForm = () => {
    setCustomerForm({
      name: '',
      email: '',
      phone: '',
      address: '',
      company: '',
    });
    setCustomerErrors({});
  };

  const orderColumns = [
    { key: 'id', label: 'Order ID', sortable: true },
    {
      key: 'customerId',
      label: 'Customer',
      sortable: true,
      render: (value: string) => getCustomerName(value)
    },
    {
      key: 'total',
      label: 'Total',
      sortable: true,
      render: (value: number) => formatCurrency(value)
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: string) => (
        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
          value === 'processing' ? 'bg-blue-100 text-blue-800' :
            value === 'shipped' ? 'bg-purple-100 text-purple-800' :
              value === 'delivered' ? 'bg-green-100 text-green-800' :
                'bg-red-100 text-red-800'
          }`}>
          {value}
        </span>
      )
    },
    {
      key: 'createdAt',
      label: 'Date',
      sortable: true,
      render: (value: Date) => formatDate(value)
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (value: any, row: Order) => (
        <div className="flex space-x-2">
          <button
            onClick={() => setViewingOrder(row)}
            className="text-blue-600 hover:text-blue-800 transition-colors"
          >
            <Eye size={16} />
          </button>
          <select
            value={row.status}
            onChange={(e) => updateOrder(row.id, { status: e.target.value as any })}
            className="text-sm border border-gray-300 rounded px-2 py-1"
          >
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      )
    }
  ];

  const customerColumns = [
    {
      key: 'name',
      label: 'Customer',
      sortable: true,
      render: (value: string, row: Customer) => (
        <div>
          <p className="font-medium text-gray-900">{value}</p>
          <p className="text-sm text-gray-600">{row.email}</p>
        </div>
      )
    },
    { key: 'phone', label: 'Phone', sortable: true },
    { key: 'company', label: 'Company', sortable: true },
    {
      key: 'createdAt',
      label: 'Joined',
      sortable: true,
      render: (value: Date) => formatDate(value)
    },
    {
      key: 'orders',
      label: 'Orders',
      render: (value: any, row: Customer) => (
        <div className="flex items-center space-x-2">
          <span>{orders.filter(o => o.customerId === row.id).length}</span>
          <button
            onClick={() => setViewingCustomerOrders(row)}
            className="text-blue-600 hover:text-blue-800 text-sm underline"
          >
            View History
          </button>
        </div>
      )
    }
  ];

  // Invoice columns
  const invoiceColumns = [
    { key: 'id', label: 'Invoice ID', sortable: true },
    {
      key: 'orderId',
      label: 'Order ID',
      sortable: true,
      render: (value: string) => `#${value}`
    },
    {
      key: 'customerName',
      label: 'Customer',
      sortable: true
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (value: number) => formatCurrency(value)
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: string) => (
        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${value === 'paid' ? 'bg-green-100 text-green-800' :
          value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
            value === 'cancelled' ? 'bg-red-100 text-red-800' :
              'bg-gray-100 text-gray-800'
          }`}>
          {value}
        </span>
      )
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (value: Date) => formatDate(value)
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (value: any, row: any) => (
        <div className="flex space-x-2">
          <button
            onClick={() => setViewingInvoice(row)}
            className="text-blue-600 hover:text-blue-800 transition-colors"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={() => {/* Handle download invoice */ }}
            className="text-green-600 hover:text-green-800 transition-colors"
          >
            <FileText size={16} />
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
          <h1 className="text-3xl font-bold text-gray-900">Sales Management</h1>
          <p className="text-gray-600 mt-2">Manage orders and customers</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowCustomerModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <User size={20} />
            <span>Add Customer</span>
          </button>
          <button
            onClick={() => setShowOrderModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>New Order</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          color="green"
        />
        <StatsCard
          title="Pending Orders"
          value={pendingOrders}
          icon={Calendar}
          color="yellow"
        />
        <StatsCard
          title="Completed Orders"
          value={completedOrders}
          icon={ShoppingCart}
          color="blue"
        />
        <StatsCard
          title="Avg Order Value"
          value={formatCurrency(avgOrderValue)}
          icon={DollarSign}
          color="purple"
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'orders'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Orders ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'customers'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Customers ({customers.length})
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'invoices'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Invoices ({invoices.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'orders' && (
            <Table
              columns={orderColumns}
              data={orders}
              searchPlaceholder="Search orders..."
            />
          )}

          {activeTab === 'customers' && (
            <Table
              columns={customerColumns}
              data={customers}
              searchPlaceholder="Search customers..."
            />
          )}

          {activeTab === 'invoices' && (
            <Table
              columns={invoiceColumns}
              data={invoices}
              searchPlaceholder="Search invoices..."
            />
          )}
        </div>
      </div>

      {/* New Order Modal */}
      <Modal
        isOpen={showOrderModal}
        onClose={() => { setShowOrderModal(false); resetOrderForm(); }}
        title="Create New Order"
        size="xl"
      >
        <form onSubmit={handleOrderSubmit} className="space-y-4">
          <FormField
            label="Customer"
            value={orderForm.customerId}
            onChange={(e) => handleOrderInputChange('customerId', e.target.value)}
            options={customers.map(c => ({ value: c.id, label: c.name }))}
            required
            error={orderErrors.customerId}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Order Items <span className="text-red-500">*</span>
            </label>
            {orderForm.items.map((item, index) => (
              <div key={index} className="grid grid-cols-5 gap-2 mb-2 items-end">
                <FormField
                  label={index === 0 ? "Product" : ""}
                  value={item.productId}
                  onChange={(e) => {
                    const product = products.find(p => p.id === e.target.value);
                    updateOrderItem(index, {
                      productId: e.target.value,
                      price: product?.price || 0
                    });
                  }}
                  options={products.map(p => ({ value: p.id, label: p.name }))}
                  required
                />
                <FormField
                  label={index === 0 ? "Quantity" : ""}
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateOrderItem(index, { quantity: parseInt(e.target.value) })}
                  required
                />
                <FormField
                  label={index === 0 ? "Price" : ""}
                  type="number"
                  step="0.01"
                  min="0"
                  value={item.price}
                  onChange={(e) => updateOrderItem(index, { price: parseFloat(e.target.value) })}
                  required
                />
                <div className={index === 0 ? "mt-6" : ""}>
                  <span className="text-sm font-medium text-gray-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
                <div className={index === 0 ? "mt-6" : ""}>
                  {orderForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOrderItem(index)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            {orderErrors.items && (
              <p className="text-sm text-red-600 mt-1">{orderErrors.items}</p>
            )}
            <button
              type="button"
              onClick={addOrderItem}
              className="text-blue-600 hover:text-blue-800 text-sm mt-2"
            >
              + Add Item
            </button>
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total:</span>
              <span>{formatCurrency(orderForm.items.reduce((sum, item) => sum + (item.price * item.quantity), 0))}</span>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={() => { setShowOrderModal(false); resetOrderForm(); }}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Order
            </button>
          </div>
        </form>
      </Modal>

      {/* New Customer Modal */}
      {/* New Customer Modal */}
      <Modal
        isOpen={showCustomerModal}
        onClose={() => { setShowCustomerModal(false); resetCustomerForm(); }}
        title="Add New Customer"
      >
        <form onSubmit={handleCustomerSubmit} className="space-y-4">
          <FormField
            label="Full Name"
            value={customerForm.name}
            onChange={(e) => handleCustomerInputChange('name')(e)}
            placeholder="Enter customer name"
            required
            error={customerErrors.name}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Email"
              type="email"
              value={customerForm.email}
              onChange={(e) => handleCustomerInputChange('email')(e)}
              placeholder="customer@example.com"
              required
              error={customerErrors.email}
            />
           <FormField
  label="Phone *"
  type="tel"
  value={customerForm.phone}
  onChange={handleCustomerInputChange('phone')}
  placeholder="98XXXXXX321" // Indian phone number format
  required
  error={customerErrors.phone}
 
/>
          </div>

          <FormField
            label="Address"
            type="textarea"
            value={customerForm.address}
            onChange={(e) => handleCustomerInputChange('address')(e)}
            placeholder="Enter full address"
            required
            error={customerErrors.address}
            rows={3}
          />

          <FormField
            label="Company (Optional)"
            value={customerForm.company}
            onChange={(e) => handleCustomerInputChange('company')(e)}
            placeholder="Company name"
          />

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={() => { setShowCustomerModal(false); resetCustomerForm(); }}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Add Customer
            </button>
          </div>
        </form>
      </Modal>

      {/* View Order Modal */}
      {viewingOrder && (
        <Modal
          isOpen={!!viewingOrder}
          onClose={() => setViewingOrder(null)}
          title={`Order #${viewingOrder.id}`}
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-medium">{getCustomerName(viewingOrder.customerId)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${viewingOrder.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                  viewingOrder.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                    viewingOrder.status === 'shipped' ? 'bg-purple-100 text-purple-800' :
                      viewingOrder.status === 'delivered' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                  }`}>
                  {viewingOrder.status}
                </span>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Order Items</p>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Product</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Quantity</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Price</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {viewingOrder.items.map((item, index) => (
                      <tr key={index}>
                        <td className="py-2 px-3">{getProductName(item.productId)}</td>
                        <td className="py-2 px-3">{item.quantity}</td>
                        <td className="py-2 px-3">{formatCurrency(item.price)}</td>
                        <td className="py-2 px-3">{formatCurrency(item.price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Total:</span>
                <span className="text-lg font-semibold">{formatCurrency(viewingOrder.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
              <div>
                <p>Created: {formatDate(viewingOrder.createdAt)}</p>
              </div>
              <div>
                <p>Updated: {formatDate(viewingOrder.updatedAt)}</p>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Customer Orders History Modal */}
      {viewingCustomerOrders && (
        <Modal
          isOpen={!!viewingCustomerOrders}
          onClose={() => setViewingCustomerOrders(null)}
          title={`${viewingCustomerOrders.name}'s Order History`}
          size="xl"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium">{viewingCustomerOrders.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium">{viewingCustomerOrders.phone}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Order History ({orders.filter(o => o.customerId === viewingCustomerOrders.id).length})</p>
              {orders.filter(o => o.customerId === viewingCustomerOrders.id).length > 0 ? (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Order ID</th>
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Date</th>
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Total</th>
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {orders
                        .filter(o => o.customerId === viewingCustomerOrders.id)
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map((order) => (
                          <tr key={order.id}>
                            <td className="py-2 px-3">
                              <button
                                onClick={() => {
                                  setViewingCustomerOrders(null);
                                  setViewingOrder(order);
                                }}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                #{order.id}
                              </button>
                            </td>
                            <td className="py-2 px-3">{formatDate(order.createdAt)}</td>
                            <td className="py-2 px-3">{formatCurrency(order.total)}</td>
                            <td className="py-2 px-3">
                              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                                  order.status === 'shipped' ? 'bg-purple-100 text-purple-800' :
                                    order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                      'bg-red-100 text-red-800'
                                }`}>
                                {order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 py-4 text-center">No orders found for this customer</p>
              )}
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total Spent:</span>
                <span className="font-medium">
                  {formatCurrency(
                    orders
                      .filter(o => o.customerId === viewingCustomerOrders.id)
                      .reduce((sum, order) => sum + order.total, 0)
                  )}
                </span>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* View Invoice Modal */}
      {viewingInvoice && (
        <Modal
          isOpen={!!viewingInvoice}
          onClose={() => setViewingInvoice(null)}
          title={`Invoice #${viewingInvoice.id}`}
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-medium">{viewingInvoice.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="font-medium">#{viewingInvoice.orderId}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${viewingInvoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                  viewingInvoice.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    viewingInvoice.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                  }`}>
                  {viewingInvoice.status}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Due Date</p>
                <p className="font-medium">{formatDate(viewingInvoice.dueDate)}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Items</p>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Product</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Quantity</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Unit Price</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {viewingInvoice.items.map((item: any, index: number) => (
                      <tr key={index}>
                        <td className="py-2 px-3">{getProductName(item.productId)}</td>
                        <td className="py-2 px-3">{item.quantity}</td>
                        <td className="py-2 px-3">{formatCurrency(item.price)}</td>
                        <td className="py-2 px-3">{formatCurrency(item.price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Total Amount:</span>
                <span className="text-lg font-semibold">{formatCurrency(viewingInvoice.amount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
              <div>
                <p>Issue Date: {formatDate(viewingInvoice.issueDate)}</p>
              </div>
              <div>
                <p>Due Date: {formatDate(viewingInvoice.dueDate)}</p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => downloadInvoiceAsPDF(viewingInvoice)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <FileText size={16} />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
      {viewingInvoice && (
        <div id={`invoice-${viewingInvoice.id}`} style={{ position: 'absolute', left: '-9999px' }}>
          <div style={{ padding: '20mm', fontFamily: 'Arial, sans-serif' }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>INVOICE</h1>
              <p style={{ fontSize: '16px' }}>#{viewingInvoice.id}</p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 'bold' }}>From:</h2>
                <p>Your Company Name</p>
                <p>123 Business Street</p>
                <p>City, State 12345</p>
                <p>Phone: (123) 456-7890</p>
              </div>

              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 'bold' }}>To:</h2>
                <p>{viewingInvoice.customerName}</p>
                <p>Invoice Date: {formatDate(viewingInvoice.issueDate)}</p>
                <p>Due Date: {formatDate(viewingInvoice.dueDate)}</p>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'left' }}>Product</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'center' }}>Quantity</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'right' }}>Unit Price</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {viewingInvoice.items.map((item: any, index: number) => (
                  <tr key={index}>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>{getProductName(item.productId)}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px', textAlign: 'right' }}>{formatCurrency(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ textAlign: 'right', marginTop: '20px' }}>
              <div style={{ fontSize: '18px', fontWeight: 'bold' }}>
                Total Amount: {formatCurrency(viewingInvoice.amount)}
              </div>
            </div>

            <div style={{ marginTop: '30px', padding: '10px', backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}>
              <p style={{ fontSize: '12px' }}>Thank you for your business!</p>
              <p style={{ fontSize: '12px' }}>Payment terms: Net 30 days</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesPage;