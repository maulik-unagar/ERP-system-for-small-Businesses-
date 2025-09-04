import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, Customer, Order, Employee, Transaction } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';

interface DataContextType {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  employees: Employee[];
  transactions: Transaction[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => void;
  addOrder: (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => void;
  addEmployee: (employee: Omit<Employee, 'id'>) => void;
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  updateOrder: (id: string, updates: Partial<Order>) => void;
    deleteProduct: (id: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

// Sample data
const sampleProducts: Product[] = [
  {
    id: '1',
    name: 'Laptop Computer',
    description: 'High-performance business laptop with 16GB RAM and 512GB SSD',
    category: 'Electronics',
    price: 1299.99,
    stock: 45,
    minStock: 10,
    supplier: 'Tech Supply Co.',
    createdAt: new Date('2024-01-15'),
  },
  {
    id: '2',
    name: 'Office Chair',
    description: 'Ergonomic office chair with lumbar support and adjustable height',
    category: 'Furniture',
    price: 299.99,
    stock: 8,
    minStock: 15,
    supplier: 'Office Furniture Ltd.',
    createdAt: new Date('2024-01-20'),
  },
  {
    id: '3',
    name: 'Wireless Mouse',
    description: 'Bluetooth wireless mouse with precision tracking',
    category: 'Electronics',
    price: 49.99,
    stock: 120,
    minStock: 25,
    supplier: 'Tech Supply Co.',
    createdAt: new Date('2024-02-01'),
  },
  {
    id: '4',
    name: 'Standing Desk',
    description: 'Height-adjustable standing desk with electric motor',
    category: 'Furniture',
    price: 599.99,
    stock: 5,
    minStock: 8,
    supplier: 'Office Furniture Ltd.',
    createdAt: new Date('2024-02-10'),
  },
];

const sampleCustomers: Customer[] = [
  {
    id: '1',
    name: 'Acme Corporation',
    email: 'orders@acme.com',
    phone: '+1-555-0123',
    address: '123 Business St, New York, NY 10001',
    company: 'Acme Corporation',
    createdAt: new Date('2024-01-10'),
  },
  {
    id: '2',
    name: 'John Smith',
    email: 'john.smith@email.com',
    phone: '+1-555-0456',
    address: '456 Main St, Los Angeles, CA 90210',
    company: 'Smith Consulting',
    createdAt: new Date('2024-01-25'),
  },
  {
    id: '3',
    name: 'Sarah Johnson',
    email: 'sarah.j@startup.com',
    phone: '+1-555-0789',
    address: '789 Tech Ave, San Francisco, CA 94105',
    company: 'TechStart Inc.',
    createdAt: new Date('2024-02-05'),
  },
];

const sampleOrders: Order[] = [
  {
    id: '1001',
    customerId: '1',
    items: [
      { productId: '1', quantity: 2, price: 1299.99 },
      { productId: '3', quantity: 4, price: 49.99 }
    ],
    total: 2799.94,
    status: 'delivered',
    createdAt: new Date('2024-02-01'),
    updatedAt: new Date('2024-02-05'),
  },
  {
    id: '1002',
    customerId: '2',
    items: [
      { productId: '2', quantity: 1, price: 299.99 },
      { productId: '4', quantity: 1, price: 599.99 }
    ],
    total: 899.98,
    status: 'shipped',
    createdAt: new Date('2024-02-10'),
    updatedAt: new Date('2024-02-12'),
  },
  {
    id: '1003',
    customerId: '3',
    items: [
      { productId: '1', quantity: 1, price: 1299.99 }
    ],
    total: 1299.99,
    status: 'pending',
    createdAt: new Date('2024-02-15'),
    updatedAt: new Date('2024-02-15'),
  },
];

const sampleEmployees: Employee[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice.johnson@company.com',
    phone: '+1-555-1001',
    position: 'Software Engineer',
    department: 'Engineering',
    salary: 85000,
    hireDate: new Date('2023-03-15'),
    status: 'active',
  },
  {
    id: '2',
    name: 'Bob Wilson',
    email: 'bob.wilson@company.com',
    phone: '+1-555-1002',
    position: 'Sales Manager',
    department: 'Sales',
    salary: 75000,
    hireDate: new Date('2023-06-01'),
    status: 'active',
  },
  {
    id: '3',
    name: 'Carol Davis',
    email: 'carol.davis@company.com',
    phone: '+1-555-1003',
    position: 'HR Specialist',
    department: 'Human Resources',
    salary: 60000,
    hireDate: new Date('2023-09-10'),
    status: 'active',
  },
  {
    id: '4',
    name: 'David Brown',
    email: 'david.brown@company.com',
    phone: '+1-555-1004',
    position: 'Accountant',
    department: 'Finance',
    salary: 65000,
    hireDate: new Date('2023-11-20'),
    status: 'active',
  },
];

const sampleTransactions: Transaction[] = [
  {
    id: '1',
    type: 'income',
    category: 'Sales',
    amount: 2799.94,
    description: 'Order #1001 - Acme Corporation',
    date: new Date('2024-02-01'),
    reference: 'INV-001',
  },
  {
    id: '2',
    type: 'expense',
    category: 'Office Supplies',
    amount: 450.00,
    description: 'Monthly office supplies purchase',
    date: new Date('2024-02-02'),
    reference: 'EXP-001',
  },
  {
    id: '3',
    type: 'income',
    category: 'Sales',
    amount: 899.98,
    description: 'Order #1002 - John Smith',
    date: new Date('2024-02-10'),
    reference: 'INV-002',
  },
  {
    id: '4',
    type: 'expense',
    category: 'Marketing',
    amount: 1200.00,
    description: 'Digital advertising campaign',
    date: new Date('2024-02-12'),
    reference: 'EXP-002',
  },
  {
    id: '5',
    type: 'expense',
    category: 'Utilities',
    amount: 350.00,
    description: 'Monthly electricity and internet',
    date: new Date('2024-02-15'),
    reference: 'EXP-003',
  },
];

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useLocalStorage<Product[]>('erp_products', sampleProducts);
  const [customers, setCustomers] = useLocalStorage<Customer[]>('erp_customers', sampleCustomers);
  const [orders, setOrders] = useLocalStorage<Order[]>('erp_orders', sampleOrders);
  const [employees, setEmployees] = useLocalStorage<Employee[]>('erp_employees', sampleEmployees);
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>('erp_transactions', sampleTransactions);

  const addProduct = (product: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...product,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    setProducts(prev => [...prev, newProduct]);
  };

  const addCustomer = (customer: Omit<Customer, 'id' | 'createdAt'>) => {
    const newCustomer: Customer = {
      ...customer,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    setCustomers(prev => [...prev, newCustomer]);
  };

  const addOrder = (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newOrder: Order = {
      ...order,
      id: (1000 + orders.length + 1).toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setOrders(prev => [...prev, newOrder]);
  };

  const addEmployee = (employee: Omit<Employee, 'id'>) => {
    const newEmployee: Employee = {
      ...employee,
      id: Date.now().toString(),
    };
    setEmployees(prev => [...prev, newEmployee]);
  };

  const addTransaction = (transaction: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: Date.now().toString(),
    };
    setTransactions(prev => [...prev, newTransaction]);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };
  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(product => product.id !== id));
  };
  const updateOrder = (id: string, updates: Partial<Order>) => {
    setOrders(prev => prev.map(o =>
      o.id === id ? { ...o, ...updates, updatedAt: new Date() } : o
    ));
  };

  return (
    <DataContext.Provider value={{
      products,
      customers,
      orders,
      employees,
      transactions,
      addProduct,
      addCustomer,
      addOrder,
      addEmployee,
      addTransaction,
      updateProduct,
      updateOrder,
      deleteProduct,
    }}>
      {children}
    </DataContext.Provider>
  );
};