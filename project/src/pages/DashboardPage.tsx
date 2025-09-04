import React from 'react';
import { TrendingUp, Package, ShoppingCart, Users, DollarSign, AlertTriangle, Calendar, FileText } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import StatsCard from '../components/Common/StatsCard';
import Table from '../components/Common/Table';
import { formatCurrency, formatDate } from '../utils/formatters';

const DashboardPage: React.FC = () => {
  const { products, orders, employees, transactions } = useData();

  const lowStockItems = products.filter(p => p.stock <= p.minStock).length;
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const totalRevenue = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  const recentOrders = orders.slice(-5).reverse();
  const lowStockProducts = products.filter(p => p.stock <= p.minStock).slice(0, 5);
  const recentTransactions = transactions.slice(-5).reverse();

  const orderColumns = [
    { key: 'id', label: 'Order ID', sortable: true },
    { key: 'total', label: 'Total', sortable: true, render: (value: number) => formatCurrency(value) },
    { key: 'status', label: 'Status', render: (value: string) => (
      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
        value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
        value === 'processing' ? 'bg-blue-100 text-blue-800' :
        value === 'shipped' ? 'bg-purple-100 text-purple-800' :
        value === 'delivered' ? 'bg-green-100 text-green-800' :
        'bg-red-100 text-red-800'
      }`}>
        {value}
      </span>
    )},
    { key: 'createdAt', label: 'Date', sortable: true, render: (value: Date) => formatDate(value) }
  ];

  const productColumns = [
    { key: 'name', label: 'Product', sortable: true },
    { key: 'category', label: 'Category', sortable: true },
    { key: 'stock', label: 'Stock', sortable: true, render: (value: number, row: any) => (
      <span className={value <= row.minStock ? 'text-red-600 font-medium' : 'text-gray-900'}>
        {value}
      </span>
    )},
    { key: 'minStock', label: 'Min Stock', sortable: true }
  ];

  const transactionColumns = [
    { key: 'type', label: 'Type', render: (value: string) => (
      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
        value === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}>
        {value}
      </span>
    )},
    { key: 'category', label: 'Category', sortable: true },
    { key: 'amount', label: 'Amount', sortable: true, render: (value: number, row: any) => (
      <span className={row.type === 'income' ? 'text-green-600' : 'text-red-600'}>
        {row.type === 'income' ? '+' : '-'}{formatCurrency(value)}
      </span>
    )},
    { key: 'description', label: 'Description' },
    { key: 'date', label: 'Date', sortable: true, render: (value: Date) => formatDate(value) }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to your business overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          color="green"
          change="+12.5% from last month"
          changeType="positive"
        />
        <StatsCard
          title="Net Profit"
          value={formatCurrency(netProfit)}
          icon={TrendingUp}
          color="blue"
          change={netProfit >= 0 ? "+8.2% from last month" : "-3.1% from last month"}
          changeType={netProfit >= 0 ? "positive" : "negative"}
        />
        <StatsCard
          title="Total Orders"
          value={orders.length}
          icon={ShoppingCart}
          color="purple"
          change="+15.3% from last month"
          changeType="positive"
        />
        <StatsCard
          title="Low Stock Items"
          value={lowStockItems}
          icon={AlertTriangle}
          color="red"
          change={lowStockItems > 0 ? "Needs attention" : "All good"}
          changeType={lowStockItems > 0 ? "negative" : "positive"}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Active Employees"
          value={employees.filter(e => e.status === 'active').length}
          icon={Users}
          color="indigo"
          change="+2 new hires"
          changeType="positive"
        />
        <StatsCard
          title="Pending Orders"
          value={pendingOrders}
          icon={Calendar}
          color="yellow"
          change={pendingOrders > 0 ? "Requires processing" : "All processed"}
          changeType={pendingOrders > 0 ? "neutral" : "positive"}
        />
        <StatsCard
          title="Total Products"
          value={products.length}
          icon={Package}
          color="blue"
          change="+5 new products"
          changeType="positive"
        />
      </div>

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
          {recentOrders.length > 0 ? (
            <Table
              columns={orderColumns}
              data={recentOrders}
              searchable={false}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center border border-gray-200">
              <ShoppingCart className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">No orders yet</p>
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Low Stock Alert</h2>
          {lowStockProducts.length > 0 ? (
            <Table
              columns={productColumns}
              data={lowStockProducts}
              searchable={false}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center border border-gray-200">
              <Package className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">All products are well stocked</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
        {recentTransactions.length > 0 ? (
          <Table
            columns={transactionColumns}
            data={recentTransactions}
            searchable={false}
          />
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center border border-gray-200">
            <FileText className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No transactions yet</p>
          </div>
        )}
      </div>
     </div>
  );
};

export default DashboardPage;