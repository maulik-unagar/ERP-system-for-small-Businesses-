import React, { useState } from 'react';
import { Plus, TrendingUp, TrendingDown, DollarSign, Calendar, FileText } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Transaction } from '../types';
import Table from '../components/Common/Table';
import Modal from '../components/Common/Modal';
import FormField from '../components/Common/FormField';
import StatsCard from '../components/Common/StatsCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import { validateForm, ValidationRules } from '../utils/validation';

const AccountingPage: React.FC = () => {
  const { transactions, addTransaction } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory, setFilterCategory] = useState('');
  const [formData, setFormData] = useState({
    type: 'income' as const,
    category: '',
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
    reference: '',
  });
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const validationRules: ValidationRules = {
    category: { required: true, minLength: 2, maxLength: 50 },
    amount: { required: true, min: 0.01 },
    description: { required: true, minLength: 5, maxLength: 200 },
  };

  const categories = [...new Set(transactions.map(t => t.category))];
  
  const filteredTransactions = transactions.filter(transaction => {
    const matchesType = filterType === 'all' || transaction.type === filterType;
    const matchesCategory = !filterCategory || transaction.category === filterCategory;
    return matchesType && matchesCategory;
  });

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const netProfit = totalIncome - totalExpenses;
  const transactionCount = transactions.length;

  const handleInputChange = (field: string) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = e.target.type === 'number' ? parseFloat(e.target.value) || 0 : 
                  e.target.type === 'date' ? e.target.value : e.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const resetForm = () => {
    setFormData({
      type: 'income',
      category: '',
      amount: 0,
      description: '',
      date: new Date().toISOString().split('T')[0],
      reference: '',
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

    const transactionData = {
      ...formData,
      date: new Date(formData.date),
    };

    addTransaction(transactionData);
    setShowAddModal(false);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    resetForm();
  };

  const columns = [
    { 
      key: 'date', 
      label: 'Date', 
      sortable: true, 
      render: (value: Date) => (
        <div className="flex items-center space-x-2">
          <Calendar className="text-gray-400" size={16} />
          <span>{formatDate(value)}</span>
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (value: string) => (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          value === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {value === 'income' ? (
            <TrendingUp className="mr-1" size={12} />
          ) : (
            <TrendingDown className="mr-1" size={12} />
          )}
          {value}
        </span>
      )
    },
    { key: 'category', label: 'Category', sortable: true },
    { key: 'description', label: 'Description' },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (value: number, row: Transaction) => (
        <span className={`font-medium ${
          row.type === 'income' ? 'text-green-600' : 'text-red-600'
        }`}>
          {row.type === 'income' ? '+' : '-'}{formatCurrency(value)}
        </span>
      )
    },
    { key: 'reference', label: 'Reference', render: (value: string) => value || '-' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Accounting</h1>
          <p className="text-gray-600 mt-2">Financial management and reporting</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Total Income"
          value={formatCurrency(totalIncome)}
          icon={TrendingUp}
          color="green"
          change="+12.5% from last month"
          changeType="positive"
        />
        <StatsCard
          title="Total Expenses"
          value={formatCurrency(totalExpenses)}
          icon={TrendingDown}
          color="red"
          change="+8.2% from last month"
          changeType="negative"
        />
        <StatsCard
          title="Net Profit"
          value={formatCurrency(netProfit)}
          icon={DollarSign}
          color={netProfit >= 0 ? "blue" : "red"}
          change={netProfit >= 0 ? "+5.3% from last month" : "-2.1% from last month"}
          changeType={netProfit >= 0 ? "positive" : "negative"}
        />
        <StatsCard
          title="Transactions"
          value={transactionCount}
          icon={FileText}
          color="purple"
          change="+15 this month"
          changeType="positive"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex space-x-2">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                filterType === 'all' 
                  ? 'bg-blue-100 text-blue-700 border-blue-300' 
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('income')}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                filterType === 'income' 
                  ? 'bg-green-100 text-green-700 border-green-300' 
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Income
            </button>
            <button
              onClick={() => setFilterType('expense')}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                filterType === 'expense' 
                  ? 'bg-red-100 text-red-700 border-red-300' 
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Expenses
            </button>
          </div>
          
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <Table
        columns={columns}
        data={filteredTransactions}
        searchPlaceholder="Search transactions..."
      />

      {/* Add Transaction Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={handleCloseModal}
        title="Add New Transaction"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Type"
              value={formData.type}
              onChange={handleInputChange('type')}
              options={[
                { value: 'income', label: 'Income' },
                { value: 'expense', label: 'Expense' }
              ]}
              required
            />
            <FormField
              label="Category"
              value={formData.category}
              onChange={handleInputChange('category')}
              placeholder="e.g., Sales, Office Supplies, Marketing"
              required
              error={errors.category}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={handleInputChange('amount')}
              placeholder="0.00"
              required
              error={errors.amount}
            />
            <FormField
              label="Date"
              type="date"
              value={formData.date}
              onChange={handleInputChange('date')}
              required
            />
          </div>

          <FormField
            label="Description"
            type="textarea"
            value={formData.description}
            onChange={handleInputChange('description')}
            placeholder="Brief description of the transaction"
            required
            error={errors.description}
            rows={3}
          />

          <FormField
            label="Reference (Optional)"
            value={formData.reference}
            onChange={handleInputChange('reference')}
            placeholder="Invoice number, receipt ID, etc."
          />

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
              Add Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AccountingPage;