import React, { useState } from 'react';
import { Plus, Users, DollarSign, Calendar, Edit, Trash2, User } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Employee } from '../types';
import Table from '../components/Common/Table';
import Modal from '../components/Common/Modal';
import FormField from '../components/Common/FormField';
import StatsCard from '../components/Common/StatsCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import { validateForm, ValidationRules, emailPattern, phonePattern } from '../utils/validation';

const HRPage: React.FC = () => {
  const { employees, addEmployee } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    department: '',
    salary: 0,
    hireDate: new Date().toISOString().split('T')[0],
    status: 'active' as const,
  });
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const validationRules: ValidationRules = {
    name: { required: true, minLength: 2, maxLength: 100 },
    email: { required: true, pattern: emailPattern },
    phone: { required: true, pattern: phonePattern },
    position: { required: true, minLength: 2, maxLength: 100 },
    department: { required: true, minLength: 2, maxLength: 50 },
    salary: { required: true, min: 0 },
  };

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => e.status === 'active').length;
  const totalPayroll = employees.reduce((sum, e) => sum + e.salary, 0);
  const departments = [...new Set(employees.map(e => e.department))];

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
      name: '',
      email: '',
      phone: '',
      position: '',
      department: '',
      salary: 0,
      hireDate: new Date().toISOString().split('T')[0],
      status: 'active',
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

    const employeeData = {
      ...formData,
      hireDate: new Date(formData.hireDate),
    };

    if (editingEmployee) {
      // Update employee logic would go here
      setEditingEmployee(null);
    } else {
      addEmployee(employeeData);
      setShowAddModal(false);
    }
    resetForm();
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData({
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      position: employee.position,
      department: employee.department,
      salary: employee.salary,
      hireDate: employee.hireDate.toISOString().split('T')[0],
      status: employee.status,
    });
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingEmployee(null);
    resetForm();
  };

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      sortable: true,
      render: (value: string, row: Employee) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-semibold">
              {value.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900">{value}</p>
            <p className="text-sm text-gray-600">{row.email}</p>
          </div>
        </div>
      )
    },
    { key: 'position', label: 'Position', sortable: true },
    { key: 'department', label: 'Department', sortable: true },
    { 
      key: 'salary', 
      label: 'Salary', 
      sortable: true, 
      render: (value: number) => formatCurrency(value) 
    },
    { 
      key: 'hireDate', 
      label: 'Hire Date', 
      sortable: true, 
      render: (value: Date) => formatDate(value) 
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: string) => (
        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
          value === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (value: any, row: Employee) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(row)}
            className="text-blue-600 hover:text-blue-800 transition-colors"
          >
            <Edit size={16} />
          </button>
          <button className="text-red-600 hover:text-red-800 transition-colors">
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
          <h1 className="text-3xl font-bold text-gray-900">Human Resources</h1>
          <p className="text-gray-600 mt-2">Manage employees and human resources</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Total Employees"
          value={totalEmployees}
          icon={Users}
          color="blue"
        />
        <StatsCard
          title="Active Employees"
          value={activeEmployees}
          icon={User}
          color="green"
        />
        <StatsCard
          title="Departments"
          value={departments.length}
          icon={Users}
          color="purple"
        />
        <StatsCard
          title="Total Payroll"
          value={formatCurrency(totalPayroll)}
          icon={DollarSign}
          color="indigo"
        />
      </div>

      {/* Employees Table */}
      <Table
        columns={columns}
        data={employees}
        searchPlaceholder="Search employees..."
      />

      {/* Add/Edit Employee Modal */}
      <Modal
        isOpen={showAddModal || !!editingEmployee}
        onClose={handleCloseModal}
        title={editingEmployee ? 'Edit Employee' : 'Add New Employee'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Full Name"
              value={formData.name}
              onChange={handleInputChange('name')}
              placeholder="Enter employee name"
              required
              error={errors.name}
            />
            <FormField
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleInputChange('email')}
              placeholder="employee@company.com"
              required
              error={errors.email}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Phone"
              type="tel"
              value={formData.phone}
              onChange={handleInputChange('phone')}
              placeholder="+1-555-0123"
              required
              error={errors.phone}
            />
            <FormField
              label="Position"
              value={formData.position}
              onChange={handleInputChange('position')}
              placeholder="Job title"
              required
              error={errors.position}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Department"
              value={formData.department}
              onChange={handleInputChange('department')}
              placeholder="Department name"
              required
              error={errors.department}
            />
            <FormField
              label="Annual Salary"
              type="number"
              min="0"
              step="1000"
              value={formData.salary}
              onChange={handleInputChange('salary')}
              placeholder="50000"
              required
              error={errors.salary}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Hire Date"
              type="date"
              value={formData.hireDate}
              onChange={handleInputChange('hireDate')}
              required
            />
            <FormField
              label="Status"
              value={formData.status}
              onChange={handleInputChange('status')}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' }
              ]}
              required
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
              {editingEmployee ? 'Update Employee' : 'Add Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HRPage;