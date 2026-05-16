import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import {
    Search, Plus, Pencil, Trash2, X, ChevronDown,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Download, Send, Printer,
    FileSearch, Eye
} from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '../../../../context/AuthContext';
import './SalesOrder.css';
import salesOrderService from '../../../../api/salesOrderService';
import salesQuotationService from '../../../../api/salesQuotationService';
import customerService from '../../../../api/customerService';
import productService from '../../../../api/productService';
import warehouseService from '../../../../api/warehouseService';
import servicesService from '../../../../api/servicesService';
import companyService from '../../../../api/companyService';
import GetCompanyId from '../../../../api/GetCompanyId';
import { CompanyContext } from '../../../../context/CompanyContext';

const SalesOrder = () => {
    // --- State Management ---
    const { formatCurrency } = useContext(CompanyContext);
    const { hasPermission } = useContext(AuthContext);
    const [salesOrders, setSalesOrders] = useState([]);
    const [activeQuotations, setActiveQuotations] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [allWarehouses, setAllWarehouses] = useState([]);
    const [allServices, setAllServices] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showAddModal, setShowAddModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isViewMode, setIsViewMode] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteId, setDeleteId] = useState(null);

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [creationMode, setCreationMode] = useState('direct'); // 'direct' or 'linked'
    const [showQuotationSelect, setShowQuotationSelect] = useState(false);
    const [selectedQuotation, setSelectedQuotation] = useState(null);
    const [quotationSearchTerm, setQuotationSearchTerm] = useState('');
    const [quotationFilterCustomerId, setQuotationFilterCustomerId] = useState('');

    // Form State
    const [companyDetails, setCompanyDetails] = useState({
        name: 'Zirak Books', address: '123 Business Avenue, Suite 404', email: 'info@zirakbooks.com', phone: '123-456-7890', notes: '', terms: ''
    });
    const [orderMeta, setOrderMeta] = useState({
        manualNo: '', date: new Date().toISOString().split('T')[0], deliveryDate: ''
    });
    const [customerId, setCustomerId] = useState('');
    const [customerDetails, setCustomerDetails] = useState({
        billingName: '', billingAddress: '', billingCity: '', billingState: '', billingZipCode: '', billingCountry: '',
        email: '', phone: '',
        shippingName: '', shippingAddress: '', shippingCity: '', shippingState: '', shippingZipCode: '', shippingCountry: ''
    });
    const [items, setItems] = useState([
        { id: Date.now(), productId: '', serviceId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }
    ]);
    const [notes, setNotes] = useState('');
    const [terms, setTerms] = useState('');
    const [overallDiscount, setOverallDiscount] = useState(0);
    const [overallDiscountType, setOverallDiscountType] = useState('percentage');
    const [customerShippingAddresses, setCustomerShippingAddresses] = useState([]);

    const location = useLocation();
    const navigate = useNavigate();

    // Fetch Initial Data
    useEffect(() => {
        fetchData();
        fetchDropdowns();
        fetchCompanyDetails();
    }, []);

    const fetchCompanyDetails = async () => {
        try {
            const companyId = GetCompanyId();
            if (companyId) {
                const res = await companyService.getById(companyId);
                const data = res.data;
                setCompanyDetails({
                    name: data.name || 'Zirak Books',
                    address: data.address || '123 Business Avenue, Suite 404',
                    email: data.email || 'info@zirakbooks.com',
                    phone: data.phone || '123-456-7890',
                    logo: data.logo || null,
                    notes: data.notes || '',
                    terms: data.terms || ''
                });
                setNotes(data.notes || '');
                setTerms(data.terms || '');
            }
        } catch (error) {
            console.error('Error fetching company details:', error);
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const companyId = GetCompanyId();
            const response = await salesOrderService.getAll(companyId);
            if (response.data.success) {
                setSalesOrders(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching sales orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDropdowns = async () => {
        try {
            const companyId = GetCompanyId();
            const [custRes, prodRes, whRes, servRes, quoRes] = await Promise.all([
                customerService.getAll(companyId),
                productService.getAll(companyId),
                warehouseService.getAll(companyId),
                servicesService.getAll(companyId),
                salesQuotationService.getAll(companyId)
            ]);
            if (custRes.data.success) setCustomers(custRes.data.data);
            if (prodRes.data.success) setAllProducts(prodRes.data.data);
            if (whRes.data.success) setAllWarehouses(whRes.data.data);
            if (servRes.data.success) setAllServices(servRes.data.data);
            if (quoRes.data.success) {
                // Only show quotations that are ACTIVE or SENT (not yet Order/Invoice)
                setActiveQuotations(quoRes.data.data.filter(q => q.status !== 'ACCEPTED'));
            }
        } catch (error) {
            console.error('Error fetching dropdowns:', error);
        }
    };

    const salesProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'sales-order', label: 'Sales Order', icon: ShoppingCart, status: 'active' },
        { id: 'delivery', label: 'Delivery', icon: Truck, status: 'pending' },
        { id: 'invoice', label: 'Invoice', icon: Receipt, status: 'pending' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'pending' },
    ];

    const sampleQuotations = [
        {
            id: 'QUO-2024-001', customer: 'Acme Corp', date: '2024-01-10', items: [
                { id: 101, name: 'Web Dev Package', warehouse: 'Main', qty: 1, rate: 3000, tax: 18, discount: 0, total: 3540 },
                { id: 102, name: 'SEO Setup', warehouse: 'Service', qty: 1, rate: 1000, tax: 18, discount: 0, total: 1180 }
            ]
        }
    ];

    // --- Actions ---
    const resetForm = () => {
        setEditingId(null);
        setIsViewMode(false);
        setSelectedQuotation(null);
        setCustomerId('');
        setCustomerDetails({
            billingName: '', billingAddress: '', billingCity: '', billingState: '', billingZipCode: '', billingCountry: '',
            email: '', phone: '',
            shippingName: '', shippingAddress: '', shippingCity: '', shippingState: '', shippingZipCode: '', shippingCountry: ''
        });
        setItems([{ id: Date.now(), productId: '', serviceId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
        setOrderMeta({ manualNo: '', date: new Date().toISOString().split('T')[0], deliveryDate: '' });
        setNotes(companyDetails.notes || '');
        setTerms(companyDetails.terms || '');
        setCreationMode('direct');
        setQuotationSearchTerm('');
        setQuotationFilterCustomerId('');
        setOverallDiscount(0);
        setOverallDiscountType('percentage');
        setCustomerShippingAddresses([]);
        setShowAddModal(false);
    };

    const handleAddNew = () => {
        resetForm();
        setIsViewMode(false);
        setShowAddModal(true);
    };

    const handleEdit = async (id) => {
        await populateOrder(id, false);
    };

    const handleView = async (id) => {
        await populateOrder(id, true);
    };

    const populateOrder = async (id, viewOnly) => {
        try {
            const companyId = GetCompanyId();
            const response = await salesOrderService.getById(id, companyId);
            if (response.data.success) {
                const orderToEdit = response.data.data;
                resetForm();
                setEditingId(id);
                setIsViewMode(viewOnly);
                setCustomerId(orderToEdit.customerId);
                setCustomerDetails({
                    billingName: orderToEdit.billingName || '',
                    billingAddress: orderToEdit.billingAddress || '',
                    billingCity: orderToEdit.billingCity || '',
                    billingState: orderToEdit.billingState || '',
                    billingZipCode: orderToEdit.billingZipCode || '',
                    billingCountry: orderToEdit.billingCountry || '',
                    email: orderToEdit.customer?.email || '',
                    phone: orderToEdit.customer?.phone || '',
                    shippingName: orderToEdit.shippingName || '',
                    shippingAddress: orderToEdit.shippingAddress || '',
                    shippingCity: orderToEdit.shippingCity || '',
                    shippingState: orderToEdit.shippingState || '',
                    shippingZipCode: orderToEdit.shippingZipCode || '',
                    shippingCountry: orderToEdit.shippingCountry || ''
                });
                setCustomerShippingAddresses(orderToEdit.customer?.shippingaddress || []);
                setOrderMeta({
                    manualNo: orderToEdit.manualNo || '',
                    date: orderToEdit.date.split('T')[0],
                    deliveryDate: orderToEdit.expectedDate ? orderToEdit.expectedDate.split('T')[0] : ''
                });
                setItems((orderToEdit.salesorderitem || orderToEdit.items || []).map(item => ({
                    id: item.id,
                    productId: item.productId || '',
                    serviceId: item.serviceId || '',
                    warehouseId: item.warehouseId || '',
                    description: item.description,
                    qty: item.quantity,
                    rate: item.rate,
                    tax: item.taxRate,
                    discount: item.discount || 0,
                    total: item.amount
                })));
                setCreationMode(orderToEdit.quotationId ? 'linked' : 'direct');
                setOverallDiscount(orderToEdit.overallDiscount || 0);
                setOverallDiscountType(orderToEdit.overallDiscountType || 'percentage');
                setNotes(orderToEdit.notes || '');
                setTerms(orderToEdit.terms || '');
                setShowAddModal(true);
            }
        } catch (error) {
            console.error('Error loading order:', error);
        }
    };

    const handleDelete = (id) => {
        setDeleteId(id);
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        try {
            const companyId = GetCompanyId();
            const response = await salesOrderService.delete(deleteId, companyId);
            if (response.data.success) {
                fetchData();
                setShowDeleteConfirm(false);
                setDeleteId(null);
            }
        } catch (error) {
            console.error('Error deleting order:', error);
        }
    };

    // --- Filter Logic ---
    const filteredOrders = React.useMemo(() => {
        return salesOrders.filter(o => {
            const query = searchTerm.toLowerCase();
            const matchesSearch = !query ||
                o.orderNumber?.toLowerCase().includes(query) ||
                o.customer?.name?.toLowerCase().includes(query);

            const oDate = new Date(o.date);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;

            if (start) start.setHours(0, 0, 0, 0);
            if (end) end.setHours(23, 59, 59, 999);

            const matchesDate = (!start || oDate >= start) && (!end || oDate <= end);

            return matchesSearch && matchesDate;
        });
    }, [salesOrders, searchTerm, startDate, endDate]);

    const filteredQuotationList = React.useMemo(() => {
        return activeQuotations.filter(q => {
            const query = quotationSearchTerm.toLowerCase();
            const matchesSearch = !query ||
                q.quotationNumber?.toLowerCase().includes(query) ||
                q.customer?.name?.toLowerCase().includes(query);

            const matchesCustomer = !quotationFilterCustomerId || q.customerId === parseInt(quotationFilterCustomerId);

            return matchesSearch && matchesCustomer;
        });
    }, [activeQuotations, quotationSearchTerm, quotationFilterCustomerId]);

    const handleSave = async () => {
        try {
            const companyId = GetCompanyId();
            const data = {
                orderNumber: editingId ? salesOrders.find(o => o.id === editingId)?.orderNumber : `SO-${Date.now()}`,
                manualNo: orderMeta.manualNo,
                date: orderMeta.date,
                expectedDate: orderMeta.deliveryDate,
                customerId: parseInt(customerId),
                companyId: companyId,
                quotationId: selectedQuotation ? parseInt(selectedQuotation.id) : null,
                overallDiscount: overallDiscount,
                overallDiscountType: overallDiscountType,
                notes: notes,
                terms: terms,
                billingName: customerDetails.billingName,
                billingAddress: customerDetails.billingAddress,
                billingCity: customerDetails.billingCity,
                billingState: customerDetails.billingState,
                billingZipCode: customerDetails.billingZipCode,
                billingCountry: customerDetails.billingCountry,
                shippingName: customerDetails.shippingName,
                shippingAddress: customerDetails.shippingAddress,
                shippingCity: customerDetails.shippingCity,
                shippingState: customerDetails.shippingState,
                shippingZipCode: customerDetails.shippingZipCode,
                shippingCountry: customerDetails.shippingCountry,
                items: items.map(item => ({
                    productId: item.productId ? parseInt(item.productId) : null,
                    serviceId: item.serviceId ? parseInt(item.serviceId) : null,
                    warehouseId: item.warehouseId ? parseInt(item.warehouseId) : null,
                    description: item.description || (item.productId ? allProducts.find(p => p.id === parseInt(item.productId))?.name : ''),
                    quantity: parseFloat(item.qty),
                    rate: parseFloat(item.rate),
                    discount: parseFloat(item.discount) || 0,
                    taxRate: parseFloat(item.tax)
                }))
            };

            let response;
            if (editingId) {
                response = await salesOrderService.update(editingId, data, companyId);
            } else {
                response = await salesOrderService.create(data);
            }

            if (response.data.success) {
                fetchData();
                setShowAddModal(false);
            }
        } catch (error) {
            console.error('Error saving sales order:', error);
        }
    };


    const handleCreationModeToggle = (mode) => {
        setCreationMode(mode);
        if (mode === 'linked') {
            setShowQuotationSelect(true);
        } else {
            // Reset items but keep customer info if already filled manually? 
            // Ideally reset to clean slate for direct
            if (!editingId) resetForm();
            setCreationMode('direct');
        }
    };

    const handleSelectQuotation = (quo) => {
        setSelectedQuotation(quo);
        setCustomerId(quo.customerId);
        setCustomerDetails({
            billingName: quo.billingName || quo.customer?.billingName || quo.customer?.name || '',
            billingAddress: quo.billingAddress || quo.customer?.billingAddress || '',
            billingCity: quo.billingCity || quo.customer?.billingCity || '',
            billingState: quo.billingState || quo.customer?.billingState || '',
            billingZipCode: quo.billingZipCode || quo.customer?.billingZipCode || '',
            billingCountry: quo.billingCountry || quo.customer?.billingCountry || '',
            email: quo.customer?.email || '',
            phone: quo.customer?.phone || '',
            shippingName: quo.shippingName || quo.customer?.shippingName || '',
            shippingAddress: quo.shippingAddress || quo.customer?.shippingAddress || '',
            shippingCity: quo.shippingCity || quo.customer?.shippingCity || '',
            shippingState: quo.shippingState || quo.customer?.shippingState || '',
            shippingZipCode: quo.shippingZipCode || quo.customer?.shippingZipCode || '',
            shippingCountry: quo.shippingCountry || quo.customer?.shippingCountry || ''
        });
        setCustomerShippingAddresses(quo.customer?.shippingaddress || []);
        setOverallDiscount(quo.overallDiscount || 0);
        setOverallDiscountType(quo.overallDiscountType || 'percentage');
        const sourceItems = quo.salesquotationitem || quo.items || [];
        setItems(sourceItems.map(item => ({
            id: Date.now() + Math.random(),
            productId: item.productId || '',
            serviceId: item.serviceId || '',
            warehouseId: item.warehouseId || '',
            description: item.description,
            qty: item.quantity,
            rate: item.rate,
            tax: item.taxRate,
            total: item.amount
        })));
        setShowQuotationSelect(false);
    };

    const addItem = () => {
        setItems([...items, { id: Date.now(), productId: '', serviceId: '', description: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0 }]);
    };

    const removeItem = (id) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== id));
        }
    };

    const updateItem = (id, field, value) => {
        setItems(prevItems => prevItems.map(item => {
            if (item.id === id) {
                const updatedItem = { ...item, [field]: value };
                if (['qty', 'rate', 'tax', 'discount'].includes(field)) {
                    const qty = parseFloat(updatedItem.qty) || 0;
                    const rate = parseFloat(updatedItem.rate) || 0;
                    const tax = parseFloat(updatedItem.tax) || 0;
                    const discount = parseFloat(updatedItem.discount) || 0;

                    const subtotal = qty * rate;
                    const discountAmount = discount;
                    const taxable = subtotal - discountAmount;
                    const taxAmount = (taxable * tax) / 100;

                    updatedItem.total = taxable + taxAmount;
                }
                return updatedItem;
            }
            return item;
        }));
    };
    const calculateTotals = () => {
        const totals = items.reduce((acc, item) => {
            const qty = parseFloat(item.qty) || 0;
            const rate = parseFloat(item.rate) || 0;
            const discount = parseFloat(item.discount) || 0;
            const subtotal = qty * rate;

            acc.subTotal += subtotal;
            acc.discount += discount;
            acc.total += item.total;
            acc.tax += (item.total - (subtotal - discount));
            return acc;
        }, { subTotal: 0, tax: 0, discount: 0, total: 0 });

        const baseTotal = (totals.subTotal - totals.discount) + totals.tax;
        let finalTotal = baseTotal;
        let ovDiscountAmt = 0;

        if (overallDiscount && overallDiscountType === 'percentage') {
            ovDiscountAmt = (baseTotal * overallDiscount / 100);
            finalTotal = baseTotal - ovDiscountAmt;
        } else if (overallDiscount) {
            ovDiscountAmt = parseFloat(overallDiscount);
            finalTotal = baseTotal - ovDiscountAmt;
        }

        return { ...totals, ovDiscountAmt, finalTotal };
    };

    const totalsData = calculateTotals();
    const printRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `SalesOrder_${orderMeta.manualNo || 'New'}`,
    });

    // Handle Deep Link from Navigation State
    useEffect(() => {
        if (location.state && location.state.targetOrderId) {
            handleView(location.state.targetOrderId);
            // Clear location state after handling to prevent re-opening on re-renders
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, fetchData, navigate]);

    return (
        <div className="SalesOrder-wrapper SalesOrder-quotation-page">
            <div className="SalesOrder-page-header">
                <div>
                    <h1 className="SalesOrder-page-title">Sales Order</h1>
                    <p className="SalesOrder-page-subtitle">Track and confirm customer orders</p>
                </div>
                {hasPermission('create sales order') && (
                    <button className="SalesOrder-btn-add" onClick={handleAddNew}>
                        <Plus size={18} className="SalesOrder-mr-2" /> New Sales Order
                    </button>
                )}
            </div>

            <div className="SalesOrder-process-tracker-card">
                <div className="SalesOrder-tracker-wrapper">
                    {salesProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`SalesOrder-tracker-step SalesOrder-${step.status}`}>
                                <div className="SalesOrder-step-icon-wrapper">
                                    <step.icon size={20} />
                                    {step.status === 'completed' && <CheckCircle2 className="SalesOrder-status-badge" size={14} />}
                                    {step.status === 'active' && <Clock className="SalesOrder-status-badge" size={14} />}
                                </div>
                                <span className="SalesOrder-step-label">{step.label}</span>
                            </div>
                            {index < salesProcess.length - 1 && (
                                <div className={`SalesOrder-tracker-divider ${salesProcess[index + 1].status !== 'pending' ? 'SalesOrder-active' : ''}`}>
                                    <ArrowRight size={16} />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div >

            <div className="SalesOrder-table-card mt-6">
                <div className="SalesOrder-table-controls p-4 border-b flex justify-between items-center gap-4 flex-wrap">
                    <div className="SalesOrder-search-wrapper">
                        <Search className="SalesOrder-search-icon" size={18} />
                        <input
                            type="text"
                            placeholder="Search by Order ID or Customer..."
                            className="SalesOrder-search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="SalesOrder-date-filters flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">From:</span>
                            <input
                                type="date"
                                className="SalesOrder-date-input"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">To:</span>
                            <input
                                type="date"
                                className="SalesOrder-date-input"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                        {(searchTerm || startDate || endDate) && (
                            <button
                                className="text-sm text-red-500 hover:text-red-700 font-medium"
                                onClick={() => { setSearchTerm(''); setStartDate(''); setEndDate(''); }}
                            >
                                Clear All
                            </button>
                        )}
                    </div>
                </div>
                <div className="SalesOrder-table-container">
                    <table className="SalesOrder-quotation-table">
                        <thead>
                            <tr>
                                <th>ORDER ID</th>
                                <th>CUSTOMER</th>
                                <th>DATE</th>
                                <th>DELIVERY DATE</th>
                                <th>AMOUNT</th>
                                <th>STATUS</th>
                                <th className="text-right">ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.map(order => (
                                <tr key={order.id}>
                                    <td className="SalesOrder-font-bold SalesOrder-text-blue-600">{order.orderNumber}</td>
                                    <td>{order.customer?.name}</td>
                                    <td>{new Date(order.date).toLocaleDateString()}</td>
                                    <td>{order.expectedDate ? new Date(order.expectedDate).toLocaleDateString() : 'N/A'}</td>
                                    <td className="SalesOrder-font-bold">{formatCurrency(order.totalAmount)}</td>
                                    <td><span className={`SalesOrder-sales-order-status-pill SalesOrder-${(order.status || 'Pending').toLowerCase().replace(/\s+/g, '-')}`}>{order.status || 'Pending'}</span></td>
                                    <td>
                                        <div className="SalesOrder-sales-action-buttons">
                                            <button className="SalesOrder-sales-order-action-btn SalesOrder-view" onClick={() => handleView(order.id)} title="View"><Eye size={16} /></button>
                                            {hasPermission('edit sales order') && (
                                                <button className="SalesOrder-sales-order-action-btn SalesOrder-edit" onClick={() => handleEdit(order.id)} title="Edit"><Pencil size={16} /></button>
                                            )}
                                            {hasPermission('delete sales order') && (
                                                <button className="SalesOrder-sales-order-action-btn SalesOrder-delete" onClick={() => handleDelete(order.id)} title="Delete"><Trash2 size={16} /></button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Premium Create/Edit Modal */}
            {
                showAddModal && (
                    <div className="SalesOrder-modal-overlay">
                        <div className="SalesOrder-modal-content SalesOrder-quotation-form-modal">
                            <div className="SalesOrder-modal-header-simple">
                                <h2 className="SalesOrder-text-xl SalesOrder-font-bold SalesOrder-text-gray-800">
                                    {isViewMode ? 'View Sales Order' : editingId ? 'Edit Sales Order' : 'New Sales Order'}
                                </h2>
                                <div className="flex items-center gap-4">
                                    {isViewMode && (
                                        <button className="SalesOrder-btn-print-header" onClick={handlePrint}>
                                            <Printer size={20} />
                                        </button>
                                    )}
                                    <button className="SalesOrder-close-btn-simple" onClick={() => setShowAddModal(false)}>
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            <div className="SalesOrder-modal-body-scrollable" ref={printRef}>
                                {/* Mode Selection */}
                                <div className="SalesOrder-creation-type-selector SalesOrder-mb-6">
                                    <button
                                        className={`SalesOrder-mode-btn ${creationMode === 'direct' ? 'SalesOrder-active' : ''}`}
                                        onClick={() => handleCreationModeToggle('direct')}
                                    >
                                        Direct Order
                                    </button>
                                    <button
                                        className={`SalesOrder-mode-btn ${creationMode === 'linked' ? 'SalesOrder-active' : ''}`}
                                        onClick={() => handleCreationModeToggle('linked')}
                                    >
                                        From Quotation
                                    </button>
                                </div>

                                {/* Quotation Selection List (Conditional) */}
                                {creationMode === 'linked' && showQuotationSelect && !selectedQuotation && (
                                    <div className="SalesOrder-quotation-link-container">
                                        <div className="SalesOrder-form-group SalesOrder-mb-4">
                                            <label className="SalesOrder-form-label-sm">Select Customer First</label>
                                            <select
                                                className="SalesOrder-form-select-large"
                                                value={quotationFilterCustomerId}
                                                onChange={(e) => setQuotationFilterCustomerId(e.target.value)}
                                            >
                                                <option value="">Choose Customer...</option>
                                                {customers.map(c => {
                                                    const quoteCount = activeQuotations.filter(q => q.customerId === c.id).length;
                                                    return (
                                                        <option key={c.id} value={c.id}>
                                                            {c.name} ({quoteCount} Quotations)
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        </div>

                                        <div className="SalesOrder-flex SalesOrder-justify-between SalesOrder-items-center SalesOrder-mb-4">
                                            <h3 className="SalesOrder-text-sm SalesOrder-font-bold SalesOrder-text-gray-700">
                                                {quotationFilterCustomerId
                                                    ? `Available Quotations (${filteredQuotationList.length})`
                                                    : 'All Available Quotations'}
                                            </h3>
                                            <div className="SalesOrder-quotation-search-mini">
                                                <Search size={14} className="SalesOrder-q-search-icon-mini" />
                                                <input
                                                    type="text"
                                                    placeholder="Search quotes..."
                                                    className="SalesOrder-q-search-input-mini"
                                                    value={quotationSearchTerm}
                                                    onChange={(e) => setQuotationSearchTerm(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="SalesOrder-quote-grid">
                                            {filteredQuotationList.length === 0 ? (
                                                <div className="SalesOrder-text-center SalesOrder-py-8 SalesOrder-text-gray-400 SalesOrder-col-span-full">
                                                    No matching quotations found
                                                </div>
                                            ) : (
                                                filteredQuotationList.map(quo => (
                                                    <div key={quo.id} className="SalesOrder-quote-link-card" onClick={() => handleSelectQuotation(quo)}>
                                                        <div className="SalesOrder-q-card-header">
                                                            <span className="SalesOrder-q-id SalesOrder-text-blue-600 SalesOrder-font-bold">{quo.quotationNumber}</span>
                                                            <span className="SalesOrder-q-date SalesOrder-text-gray-400 SalesOrder-text-xs">{new Date(quo.date).toLocaleDateString()}</span>
                                                        </div>
                                                        <div className="SalesOrder-q-card-body SalesOrder-mt-2">
                                                            <span className="SalesOrder-q-customer SalesOrder-font-semibold">{quo.customer?.name}</span>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Top Section: Company & Document Meta */}
                                <div className="SalesOrder-form-section-grid">
                                    <div className="SalesOrder-company-section">
                                        <div className="SalesOrder-logo-upload-box">
                                            {companyDetails.logo ? (
                                                <img src={companyDetails.logo} alt="Company Logo" style={{ maxWidth: '100%', maxHeight: '50px', objectFit: 'contain' }} />
                                            ) : (
                                                <h1 className="SalesOrder-company-logo-text">BOOK</h1>
                                            )}
                                        </div>
                                        <div className="SalesOrder-company-inputs">
                                            <input type="text" className="SalesOrder-full-width-input SalesOrder-user-editable"
                                                value={companyDetails.name} onChange={(e) => setCompanyDetails({ ...companyDetails, name: e.target.value })} />
                                            <input type="text" className="SalesOrder-full-width-input SalesOrder-user-editable"
                                                value={companyDetails.address} onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })} />
                                            <input type="text" className="SalesOrder-full-width-input SalesOrder-user-editable"
                                                value={companyDetails.email} onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="SalesOrder-meta-section">
                                        <div className="SalesOrder-meta-row">
                                            <label>Order No.</label>
                                            <input type="text" value={editingId ? salesOrders.find(o => o.id === editingId)?.orderNumber || "" : "SO-2024-NEW"} disabled className="SalesOrder-meta-input SalesOrder-disabled" />
                                        </div>
                                        <div className="SalesOrder-meta-row">
                                            <label>Manual Ref</label>
                                            <input type="text" placeholder="e.g. PO-REF-001"
                                                value={orderMeta.manualNo} onChange={(e) => setOrderMeta({ ...orderMeta, manualNo: e.target.value })}
                                                className="SalesOrder-meta-input" />
                                        </div>
                                        <div className="SalesOrder-meta-row">
                                            <label>Order Date</label>
                                            <input type="date"
                                                value={orderMeta.date} onChange={(e) => setOrderMeta({ ...orderMeta, date: e.target.value })}
                                                className="SalesOrder-meta-input" />
                                        </div>
                                        <div className="SalesOrder-meta-row">
                                            <label>Delivery Due</label>
                                            <input type="date"
                                                value={orderMeta.deliveryDate} onChange={(e) => setOrderMeta({ ...orderMeta, deliveryDate: e.target.value })}
                                                className="SalesOrder-meta-input" />
                                        </div>
                                        <div className="SalesOrder-status-indicator" style={{ color: '#3b82f6', borderColor: '#3b82f6' }}>
                                            SALES ORDER
                                        </div>
                                    </div>
                                </div>

                                <hr className="SalesOrder-divider" />

                                {/* Customer Section */}
                                <div className="SalesOrder-customer-section">
                                    <div className="SalesOrder-form-group SalesOrder-mb-6">
                                        <label className="SalesOrder-form-label-sm">Select Customer</label>
                                        <select
                                            className="SalesOrder-form-select-large"
                                            value={customerId}
                                            onChange={(e) => {
                                                const id = e.target.value;
                                                setCustomerId(id);
                                                const c = customers.find(cust => cust.id === parseInt(id));
                                                if (c) {
                                                    setCustomerDetails({
                                                        billingName: c.billingName || c.name || '',
                                                        billingAddress: c.billingAddress || '',
                                                        billingCity: c.billingCity || '',
                                                        billingState: c.billingState || '',
                                                        billingZipCode: c.billingZipCode || '',
                                                        billingCountry: c.billingCountry || '',
                                                        email: c.email || '',
                                                        phone: c.phone || '',
                                                        shippingName: c.shippingName || '',
                                                        shippingAddress: c.shippingAddress || '',
                                                        shippingCity: c.shippingCity || '',
                                                        shippingState: c.shippingState || '',
                                                        shippingZipCode: c.shippingZipCode || '',
                                                        shippingCountry: c.shippingCountry || ''
                                                    });
                                                    setCustomerShippingAddresses(c.shippingaddress || []);
                                                }
                                            }}
                                            disabled={creationMode === 'linked'}
                                        >
                                            <option value="">Select Customer...</option>
                                            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                    </div>

                                    <div className="SalesOrder-address-container-grid">
                                        <div className="SalesOrder-address-box">
                                            <div className="SalesOrder-address-header">
                                                <label className="SalesOrder-form-label-sm">Bill To</label>
                                            </div>
                                            <input type="text" placeholder="Billing Name" className="SalesOrder-detail-input SalesOrder-mb-2"
                                                disabled={isViewMode}
                                                value={customerDetails.billingName} onChange={(e) => setCustomerDetails({ ...customerDetails, billingName: e.target.value })} />
                                            <textarea placeholder="Billing Address" className="SalesOrder-detail-textarea"
                                                disabled={isViewMode} rows="3"
                                                value={customerDetails.billingAddress} onChange={(e) => setCustomerDetails({ ...customerDetails, billingAddress: e.target.value })} />
                                            <div className="SalesOrder-customer-contact-grid SalesOrder-mt-2">
                                                <input type="email" placeholder="Email Address" className="SalesOrder-detail-input"
                                                    disabled={isViewMode}
                                                    value={customerDetails.email} onChange={(e) => setCustomerDetails({ ...customerDetails, email: e.target.value })} />
                                                <input type="tel" placeholder="Phone Number" className="SalesOrder-detail-input"
                                                    disabled={isViewMode}
                                                    value={customerDetails.phone} onChange={(e) => setCustomerDetails({ ...customerDetails, phone: e.target.value })} />
                                            </div>
                                        </div>

                                        <div className="SalesOrder-address-box">
                                            <div className="SalesOrder-address-header flex justify-between items-center">
                                                <label className="SalesOrder-form-label-sm">Ship To</label>
                                                {customerId && !isViewMode && (
                                                    <select
                                                        className="SalesOrder-shipping-selector text-xs p-1 border rounded"
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            if (val === 'primary') {
                                                                const c = customers.find(cust => cust.id === parseInt(customerId));
                                                                if (c) {
                                                                    setCustomerDetails({
                                                                        ...customerDetails,
                                                                        shippingName: c.shippingName || '',
                                                                        shippingAddress: c.shippingAddress || '',
                                                                        shippingCity: c.shippingCity || '',
                                                                        shippingState: c.shippingState || '',
                                                                        shippingZipCode: c.shippingZipCode || '',
                                                                        shippingCountry: c.shippingCountry || ''
                                                                    });
                                                                }
                                                            } else {
                                                                const addr = customerShippingAddresses.find(a => a.id === parseInt(val));
                                                                if (addr) {
                                                                    setCustomerDetails({
                                                                        ...customerDetails,
                                                                        shippingName: addr.name || '',
                                                                        shippingAddress: addr.address || '',
                                                                        shippingCity: addr.city || '',
                                                                        shippingState: addr.state || '',
                                                                        shippingZipCode: addr.zipCode || '',
                                                                        shippingCountry: addr.country || ''
                                                                    });
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        <option value="">Choose Address...</option>
                                                        <option value="primary">Primary Address</option>
                                                        {customerShippingAddresses.map(addr => (
                                                            <option key={addr.id} value={addr.id}>
                                                                {addr.name} - {addr.city}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}
                                            </div>
                                            <input type="text" placeholder="Shipping Name" className="SalesOrder-detail-input SalesOrder-mb-2"
                                                disabled={isViewMode}
                                                value={customerDetails.shippingName} onChange={(e) => setCustomerDetails({ ...customerDetails, shippingName: e.target.value })} />
                                            <textarea placeholder="Shipping Address" className="SalesOrder-detail-textarea SalesOrder-mb-2"
                                                disabled={isViewMode} rows="2"
                                                value={customerDetails.shippingAddress} onChange={(e) => setCustomerDetails({ ...customerDetails, shippingAddress: e.target.value })} />
                                            <div className="grid grid-cols-2 gap-2 mb-2">
                                                <input type="text" placeholder="City" className="SalesOrder-detail-input"
                                                    disabled={isViewMode} value={customerDetails.shippingCity}
                                                    onChange={(e) => setCustomerDetails({ ...customerDetails, shippingCity: e.target.value })} />
                                                <input type="text" placeholder="State" className="SalesOrder-detail-input"
                                                    disabled={isViewMode} value={customerDetails.shippingState}
                                                    onChange={(e) => setCustomerDetails({ ...customerDetails, shippingState: e.target.value })} />
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <input type="text" placeholder="Zip Code" className="SalesOrder-detail-input"
                                                    disabled={isViewMode} value={customerDetails.shippingZipCode}
                                                    onChange={(e) => setCustomerDetails({ ...customerDetails, shippingZipCode: e.target.value })} />
                                                <input type="text" placeholder="Country" className="SalesOrder-detail-input"
                                                    disabled={isViewMode} value={customerDetails.shippingCountry}
                                                    onChange={(e) => setCustomerDetails({ ...customerDetails, shippingCountry: e.target.value })} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {creationMode === 'linked' && selectedQuotation && (
                                    <div className="SalesOrder-linked-indicator mb-6">
                                        <FileSearch size={14} /> Linked to Quotation: <strong>{selectedQuotation.quotationNumber || selectedQuotation.id}</strong>
                                        <button className="SalesOrder-change-link-btn" onClick={() => setShowQuotationSelect(true)}>Change</button>
                                    </div>
                                )}

                                {/* Items Table */}
                                <div className="SalesOrder-items-section-new">
                                    {creationMode === 'direct' && (
                                        <button className="SalesOrder-btn-add-row" onClick={addItem}>
                                            <Plus size={14} /> Add Line Item
                                        </button>
                                    )}
                                    <div className="SalesOrder-table-responsive">
                                        <table className="SalesOrder-new-items-table">
                                            <thead>
                                                <tr>
                                                    <th style={{ width: '25%' }}>ITEM NAME</th>
                                                    <th style={{ width: '15%' }}>WAREHOUSE</th>
                                                    <th style={{ width: '10%' }}>QTY</th>
                                                    <th style={{ width: '12%' }}>RATE</th>
                                                    <th style={{ width: '10%' }}>TAX %</th>
                                                    <th style={{ width: '10%' }}>DISC.</th>
                                                    <th style={{ width: '12%' }}>AMOUNT</th>
                                                    <th style={{ width: '6%' }}></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items.map(item => (
                                                    <tr key={item.id}>
                                                        <td>
                                                            <select className="SalesOrder-full-width-input"
                                                                value={item.productId ? `p-${item.productId}` : item.serviceId ? `s-${item.serviceId}` : ''}
                                                                disabled={isViewMode || creationMode === 'linked'}
                                                                onChange={(e) => {
                                                                    const val = e.target.value;
                                                                    if (val.startsWith('p-')) {
                                                                        const pId = val.split('-')[1];
                                                                        const p = allProducts.find(x => x.id === parseInt(pId));
                                                                        if (p) {
                                                                            updateItem(item.id, 'productId', pId);
                                                                            updateItem(item.id, 'serviceId', '');
                                                                            updateItem(item.id, 'rate', p.sellPrice || 0);
                                                                            updateItem(item.id, 'tax', p.taxRate || 0);
                                                                            if (!item.description) updateItem(item.id, 'description', p.name);
                                                                        }
                                                                    } else if (val.startsWith('s-')) {
                                                                        const sId = val.split('-')[1];
                                                                        const s = allServices.find(x => x.id === parseInt(sId));
                                                                        if (s) {
                                                                            updateItem(item.id, 'serviceId', sId);
                                                                            updateItem(item.id, 'productId', '');
                                                                            updateItem(item.id, 'rate', s.price || 0);
                                                                            if (!item.description) updateItem(item.id, 'description', s.name);
                                                                        }
                                                                    }
                                                                }}>
                                                                <option value="">Select Product/Service...</option>
                                                                <optgroup label="Products">
                                                                    {allProducts.map(p => <option key={`p-${p.id}`} value={`p-${p.id}`}>{p.name}</option>)}
                                                                </optgroup>
                                                                <optgroup label="Services">
                                                                    {allServices.map(s => <option key={`s-${s.id}`} value={`s-${s.id}`}>{s.name}</option>)}
                                                                </optgroup>
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <select className="SalesOrder-full-width-input" value={item.warehouseId} onChange={(e) => updateItem(item.id, 'warehouseId', e.target.value)}>
                                                                <option value="">Select Warehouse...</option>
                                                                {allWarehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <input type="number" value={item.qty} disabled={creationMode === 'linked'}
                                                                onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                                                                className="SalesOrder-qty-input" />
                                                        </td>
                                                        <td>
                                                            <input type="number" value={item.rate} disabled={creationMode === 'linked'}
                                                                onChange={(e) => updateItem(item.id, 'rate', e.target.value)}
                                                                className="SalesOrder-rate-input" />
                                                        </td>
                                                        <td>
                                                            <input type="number" value={item.tax} disabled={creationMode === 'linked'}
                                                                onChange={(e) => updateItem(item.id, 'tax', e.target.value)}
                                                                className="SalesOrder-tax-input" />
                                                        </td>
                                                        <td>
                                                            <input type="number" value={item.discount} disabled={creationMode === 'linked'}
                                                                onChange={(e) => updateItem(item.id, 'discount', e.target.value)}
                                                                className="SalesOrder-discount-input" />
                                                        </td>
                                                        <td>
                                                            <input type="text" value={formatCurrency(item.total || 0)} disabled className="SalesOrder-amount-input SalesOrder-disabled" />
                                                        </td>
                                                        <td className="SalesOrder-text-center">
                                                            {creationMode === 'direct' && !isViewMode && (
                                                                <button className="SalesOrder-btn-delete-row" onClick={() => removeItem(item.id)}>
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Totals Section */}
                                <div className="SalesOrder-totals-layout">
                                    <div className="SalesOrder-totals-spacer"></div>
                                    <div className="SalesOrder-totals-box">
                                        <div className="SalesOrder-t-row">
                                            <span>Sub Total:</span>
                                            <span>{formatCurrency(totalsData.subTotal)}</span>
                                        </div>
                                        <div className="SalesOrder-t-row">
                                            <span>Discount:</span>
                                            <span className="SalesOrder-text-red-500">-{formatCurrency(totalsData.discount)}</span>
                                        </div>
                                        <div className="SalesOrder-t-row">
                                            <span>Tax Total:</span>
                                            <span>{formatCurrency(totalsData.tax)}</span>
                                        </div>

                                        <div className="SalesOrder-t-row items-center gap-2 mt-4 pt-4 border-t border-dashed">
                                            <span className="flex-1">Overall Discount:</span>
                                            {!isViewMode ? (
                                                <div className="flex items-center gap-1">
                                                    <input
                                                        type="number"
                                                        className="SalesOrder-rate-input w-20 text-xs"
                                                        value={overallDiscount}
                                                        onChange={(e) => setOverallDiscount(e.target.value)}
                                                    />
                                                    <select
                                                        className="SalesOrder-shipping-selector text-xs p-1"
                                                        value={overallDiscountType}
                                                        onChange={(e) => setOverallDiscountType(e.target.value)}
                                                    >
                                                        <option value="percentage">%</option>
                                                        <option value="fixed">Fixed</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                <span>{overallDiscountType === 'percentage' ? `${overallDiscount}%` : formatCurrency(overallDiscount)}</span>
                                            )}
                                        </div>

                                        <div className="SalesOrder-t-row SalesOrder-total">
                                            <span>Grand Total:</span>
                                            <span>{formatCurrency(totalsData.finalTotal)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Footer Grid */}
                                <div className="SalesOrder-form-footer-grid">
                                    <div className="SalesOrder-notes-col">
                                        <label className="SalesOrder-section-label">Notes</label>
                                        <textarea className="SalesOrder-notes-area SalesOrder-h-32"
                                            disabled={isViewMode}
                                            value={notes} onChange={(e) => setNotes(e.target.value)}></textarea>
                                    </div>
                                    <div className="SalesOrder-terms-col">
                                        <label className="SalesOrder-section-label">Terms & Conditions</label>
                                        <textarea className="SalesOrder-terms-area SalesOrder-h-32"
                                            disabled={isViewMode}
                                            value={terms} onChange={(e) => setTerms(e.target.value)}></textarea>
                                    </div>
                                </div>

                            </div>
                            <div className="SalesOrder-modal-footer-simple">
                                <button className="SalesOrder-btn-plain" onClick={() => setShowAddModal(false)}>Close</button>
                                {isViewMode && (
                                    <button className="SalesOrder-btn-primary-green" onClick={handlePrint}>
                                        <Printer size={18} className="mr-2" /> Print Order
                                    </button>
                                )}
                                {!isViewMode && (
                                    <button className="SalesOrder-btn-primary-green" onClick={handleSave}>
                                        {editingId ? 'Update Order' : 'Confirm Order'}
                                    </button>
                                )}
                            </div >
                        </div >
                    </div >
                )
            }

            {/* Delete Confirmation Modal - User Design Match */}
            {
                showDeleteConfirm && (
                    <div className="SalesOrder-modal-overlay">
                        <div className="SalesOrder-delete-confirmation-box">
                            <div className="SalesOrder-delete-modal-header">
                                <h3 className="SalesOrder-delete-modal-title">Delete Order?</h3>
                                <button className="SalesOrder-delete-close-btn" onClick={() => setShowDeleteConfirm(false)}>
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="SalesOrder-delete-modal-body">
                                <p>Are you sure you want to delete this sales order? This action cannot be undone.</p>
                            </div>
                            <div className="SalesOrder-delete-modal-footer">
                                <button className="SalesOrder-btn-cancel" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
                                <button className="SalesOrder-btn-delete-confirm" onClick={confirmDelete}>Delete</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default SalesOrder;
