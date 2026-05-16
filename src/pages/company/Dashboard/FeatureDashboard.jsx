import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    LayoutDashboard, 
    Users, 
    ShoppingBag, 
    ShoppingCart, 
    FileText, 
    Package, 
    Settings, 
    BarChart3, 
    CreditCard,
    Monitor
} from 'lucide-react';
import './FeatureDashboard.css';

const FeatureDashboard = () => {
    const navigate = useNavigate();

    const modules = [
        {
            title: 'Accounts',
            icon: <LayoutDashboard size={40} />,
            path: '/company/accounts/charts',
            color: '#3b82f6',
            description: 'Manage chart of accounts, transactions, and banking.'
        },
        {
            title: 'Inventory',
            icon: <Package size={40} />,
            path: '/company/inventory/products',
            color: '#10b981',
            description: 'Track products, stock levels, and warehouse management.'
        },
        {
            title: 'Sales',
            icon: <ShoppingBag size={40} />,
            path: '/company/sales/invoice',
            color: '#8b5cf6',
            description: 'Create invoices, quotations, and manage sales orders.'
        },
        {
            title: 'Purchases',
            icon: <ShoppingCart size={40} />,
            path: '/company/purchases/bill',
            color: '#f59e0b',
            description: 'Manage purchase orders, bills, and vendor payments.'
        },
        {
            title: 'POS Screen',
            icon: <Monitor size={40} />,
            path: '/company/pos',
            color: '#ef4444',
            description: 'Fast point-of-sale interface for quick retail transactions.'
        },
        {
            title: 'Voucher',
            icon: <CreditCard size={40} />,
            path: '/company/voucher/create',
            color: '#06b6d4',
            description: 'Create journal vouchers, expenses, and income entries.'
        },
        {
            title: 'Reports',
            icon: <BarChart3 size={40} />,
            path: '/company/reports/sales',
            color: '#6366f1',
            description: 'View sales, purchase, and financial performance reports.'
        },
        {
            title: 'User Management',
            icon: <Users size={40} />,
            path: '/company/users/list',
            color: '#f43f5e',
            description: 'Manage team members, roles, and access permissions.'
        },
        {
            title: 'Settings',
            icon: <Settings size={40} />,
            path: '/company/settings/info',
            color: '#64748b',
            description: 'Configure company profile, security, and preferences.'
        }
    ];

    return (
        <div className="feature-dashboard-container">
            <div className="feature-dashboard-header">
                <h1>Company Modules</h1>
                <p>Welcome back! Select a module to start managing your business.</p>
            </div>

            <div className="feature-grid">
                {modules.map((module, index) => (
                    <div 
                        key={index} 
                        className="feature-card" 
                        onClick={() => navigate(module.path)}
                        style={{ '--hover-color': module.color }}
                    >
                        <div className="feature-icon" style={{ color: module.color }}>
                            {module.icon}
                        </div>
                        <div className="feature-info">
                            <h3>{module.title}</h3>
                            <p>{module.description}</p>
                        </div>
                        <div className="feature-arrow">
                            <LayoutDashboard size={20} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FeatureDashboard;
