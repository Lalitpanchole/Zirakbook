import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useReactToPrint } from 'react-to-print';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Search, Plus, Pencil, Trash2, X, ChevronDown,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Printer, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useContext } from 'react';
import { AuthContext } from '../../../../context/AuthContext';
import './PurchaseOrder.css';
import purchaseOrderService from '../../../../services/purchaseOrderService';
import vendorService from '../../../../services/vendorService';
import productService from '../../../../api/productService';
import warehouseService from '../../../../api/warehouseService';
import companyService from '../../../../api/companyService';
import purchaseQuotationService from '../../../../services/purchaseQuotationService';
import GetCompanyId from '../../../../api/GetCompanyId';
import { CompanyContext } from '../../../../context/CompanyContext';
import { BASE_URL } from '../../../../api/axiosInstance';

const PurchaseOrder = () => {
    const { hasPermission } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const targetOrderId = location.state?.targetOrderId;
    const sourceData = location.state?.sourceData; // content from Quotation if applicable
    const { formatCurrency } = useContext(CompanyContext);

    // --- State Management ---
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [vendors, setVendors] = useState([]);
    const [products, setProducts] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [quotations, setQuotations] = useState([]);

    const [showAddModal, setShowAddModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isViewMode, setIsViewMode] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteId, setDeleteId] = useState(null);

    // Form State
    const [companyDetails, setCompanyDetails] = useState({
        name: '', address: '', email: '', phone: '', logo: '', notes: '', terms: ''
    });
    const [orderMeta, setOrderMeta] = useState({
        orderNumber: '', date: new Date().toISOString().split('T')[0], deliveryDate: ''
    });
    const [vendorId, setVendorId] = useState('');
    const [items, setItems] = useState([
        { id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }
    ]);
    const [notes, setNotes] = useState('');
    const [terms, setTerms] = useState('');
    const [overallDiscount, setOverallDiscount] = useState(0);
    const [overallDiscountType, setOverallDiscountType] = useState('percentage');

    // Toggle State
    const [orderType, setOrderType] = useState('direct'); // 'direct' | 'quotation'
    const [selectedQuotationId, setSelectedQuotationId] = useState('');
    const [quotationSearchTerm, setQuotationSearchTerm] = useState('');
    const [isQuotationDropdownOpen, setIsQuotationDropdownOpen] = useState(false);
    const quotationDropdownRef = useRef(null);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const printRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `PurchaseOrder_${orderMeta.orderNumber || 'New'}`,
    });

    useEffect(() => {
        fetchInitialData();
        fetchOrders();
    }, []);

    useEffect(() => {
        if (targetOrderId && orders.length > 0) {
            handleView(targetOrderId);
            // Clear navigation state to prevent re-opening on refresh
            navigate(location.pathname, { replace: true, state: { ...location.state, targetOrderId: undefined } });
        }
    }, [targetOrderId, orders]);

    // Handle Source Data (Auto-fill from Quotation)
    useEffect(() => {
        if (sourceData && !editingId && vendors.length > 0) {
            setVendorId(sourceData.vendorId); // ensuring vendorId is passed
            setNotes(sourceData.notes || '');
            if (sourceData.items) {
                const mappedItems = sourceData.items.map(i => ({
                    id: Date.now() + Math.random(),
                    productId: i.productId || '',
                    warehouseId: i.warehouseId || '',
                    qty: i.quantity,
                    rate: i.rate,
                    discount: i.discount,
                    tax: i.taxRate,
                    total: i.amount,
                    description: i.description
                }));
                setItems(mappedItems);
            }
            setShowAddModal(true);
        }
    }, [sourceData, editingId, vendors]);

    const fetchInitialData = async () => {
        try {
            const companyId = GetCompanyId();

            const promises = [
                vendorService.getAllVendors(companyId),
                productService.getProducts(companyId),
                warehouseService.getWarehouses(companyId)
            ];
            if (companyId) {
                promises.push(companyService.getById(companyId));
            }

            const results = await Promise.all(promises);
            const vendorRes = results[0];
            const productRes = results[1];
            const warehouseRes = results[2];
            const companyRes = results[3];

            // Handle Vendors
            if (vendorRes.success && Array.isArray(vendorRes.data)) {
                setVendors(vendorRes.data);
            } else if (Array.isArray(vendorRes)) {
                setVendors(vendorRes);
            } else if (vendorRes.data && Array.isArray(vendorRes.data)) {
                setVendors(vendorRes.data);
            }

            // Handle Products
            if (productRes.success && Array.isArray(productRes.data)) {
                setProducts(productRes.data);
            } else if (Array.isArray(productRes)) {
                setProducts(productRes);
            } else if (productRes.data && Array.isArray(productRes.data)) {
                setProducts(productRes.data);
            }

            // Handle Warehouses
            if (warehouseRes.success && Array.isArray(warehouseRes.data)) {
                setWarehouses(warehouseRes.data);
            }

            // Click outside to close dropdown
            const handleClickOutside = (event) => {
                if (quotationDropdownRef.current && !quotationDropdownRef.current.contains(event.target)) {
                    setIsQuotationDropdownOpen(false);
                }
            };
            document.addEventListener('mousedown', handleClickOutside);

            // Handle Company Details
            if (companyRes && (companyRes.data || companyRes.success)) {
                const data = companyRes.data?.data || companyRes.data || companyRes;
                setCompanyDetails({
                    name: data.companyName || data.name || '',
                    address: data.address || '',
                    email: data.companyEmail || data.email || '',
                    phone: data.phone || '',
                    logo: data.logo || null,
                    notes: data.notes || '',
                    terms: data.terms || ''
                });

                if (data.terms) setTerms(data.terms);
                // Only set notes if not already populated from source data
                if (data.notes && !sourceData) setNotes(data.notes);
            }

        } catch (error) {
            console.error("Error fetching dropdowns", error);
            // toast.error("Failed to load dropdown data");
        }
    };

    const fetchQuotations = async () => {
        try {
            const companyId = GetCompanyId();
            const res = await purchaseQuotationService.getQuotations(companyId);
            if (res.success || Array.isArray(res)) {
                const allQuotes = res.data || res;
                // Only show quotations that are still pending/sent
                setQuotations(allQuotes.filter(q => q.status !== 'ACCEPTED' && q.status !== 'CONVERTED'));
            }
        } catch (error) {
            console.error("Error fetching quotations", error);
        }
    };

    const filteredOrders = useMemo(() => {
        return orders.filter(o => {
            const query = searchTerm.toLowerCase();
            const orderNo = o.orderNumber || `PO-${o.id}`;
            const vendorName = o.vendor?.name || '';

            const matchesSearch = !query ||
                orderNo.toLowerCase().includes(query) ||
                vendorName.toLowerCase().includes(query);

            const oDate = new Date(o.date);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;

            if (start) start.setHours(0, 0, 0, 0);
            if (end) end.setHours(23, 59, 59, 999);

            const matchesDate = (!start || oDate >= start) && (!end || oDate <= end);

            return matchesSearch && matchesDate;
        });
    }, [orders, searchTerm, startDate, endDate]);

    const filteredQuotationList = useMemo(() => {
        return quotations.filter(q => {
            const isUsed = orders.some(o => o.quotationId === q.id || o.quotationId === q._id);
            if (isUsed) return false;

            const query = quotationSearchTerm.toLowerCase();
            const qAmount = q.totalAmount?.toString() || '';
            const qNo = q.quotationNumber?.toLowerCase() || '';
            const vName = q.vendor?.name?.toLowerCase() || '';

            return !query ||
                qNo.includes(query) ||
                vName.includes(query) ||
                qAmount.includes(query);
        });
    }, [quotations, orders, quotationSearchTerm]);

    const handleSelectQuotation = (quote) => {
        setSelectedQuotationId(quote.id);
        setVendorId(quote.vendorId);
        setNotes(quote.notes || '');
        if (quote.terms) setTerms(quote.terms);

        const sourceItems = quote.purchasequotationitem || quote.items || [];
        const mappedItems = sourceItems.map(i => ({
            id: Date.now() + Math.random(),
            productId: i.productId,
            warehouseId: i.warehouseId || '',
            qty: i.quantity,
            rate: i.rate,
            discount: i.discount,
            tax: i.taxRate,
            total: i.amount,
            description: i.description
        }));
        setItems(mappedItems);
    };

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const companyId = GetCompanyId();
            const res = await purchaseOrderService.getOrders(companyId);
            if (res.success) {
                setOrders(res.data);
            }
        } catch (error) {
            console.error("Error fetching orders", error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setVendorId('');
        // Auto-generate PO Number: PO-8digitRandom
        const autoPO = `PO-${Math.floor(10000000 + Math.random() * 90000000)}`;
        setOrderMeta({ orderNumber: autoPO, date: new Date().toISOString().split('T')[0], deliveryDate: '' });
        setItems([{ id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
        setNotes(companyDetails.notes || '');
        setTerms(companyDetails.terms || '');
        setOrderType('direct');
        setSelectedQuotationId('');
        setQuotationSearchTerm('');
        setIsQuotationDropdownOpen(false);
        setOverallDiscount(0);
        setOverallDiscountType('percentage');
        setIsViewMode(false);
        setShowAddModal(false);
    };

    const handleView = async (id) => {
        try {
            const companyId = GetCompanyId();
            const res = await purchaseOrderService.getOrderById(id, companyId);
            if (res.success && res.data) {
                const order = res.data;
                setEditingId(id);
                setVendorId(order.vendorId);
                setOrderMeta({
                    orderNumber: order.orderNumber,
                    date: order.date.split('T')[0],
                    deliveryDate: order.expectedDate ? order.expectedDate.split('T')[0] : ''
                });
                setNotes(order.notes || '');
                const itemsData = order.purchaseorderitem || order.items;
                if (itemsData) {
                    const mappedItems = itemsData.map(i => ({
                        id: i.id || Date.now() + Math.random(),
                        productId: i.productId || '',
                        warehouseId: i.warehouseId || '',
                        qty: i.quantity,
                        rate: i.rate,
                        discount: i.discount,
                        tax: i.taxRate,
                        total: i.amount,
                        description: i.description
                    }));
                    setItems(mappedItems);
                }
                setOverallDiscount(order.overallDiscount || 0);
                setOverallDiscountType(order.overallDiscountType || 'percentage');
                setIsViewMode(true);
                setShowAddModal(true);
            }
        } catch (error) {
            console.error("Error fetching order details", error);
            toast.error("Failed to fetch order details");
        }
    };

    const handleAddNew = () => {
        resetForm();
        setEditingId(null);
        setIsViewMode(false);
        fetchInitialData();
        setShowAddModal(true);
    };

    const handleOrderTypeChange = (type) => {
        setOrderType(type);
        if (type === 'quotation') {
            fetchQuotations();
        } else {
            setSelectedQuotationId('');
            setQuotationSearchTerm('');
        }
    };

    const handleQuotationSelect = (qId) => {
        setSelectedQuotationId(qId);
        if (!qId) return;

        const quote = quotations.find(q => q.id === parseInt(qId));
        if (quote) {
            setVendorId(quote.vendorId);
            setNotes(quote.notes || '');
            if (quote.terms) setTerms(quote.terms);

            const sourceItems = quote.purchasequotationitem || quote.items || [];
            const mappedItems = sourceItems.map(i => ({
                id: Date.now() + Math.random(),
                productId: i.productId,
                warehouseId: i.warehouseId || '',
                qty: i.quantity,
                rate: i.rate,
                discount: i.discount,
                tax: i.taxRate,
                total: i.amount,
                description: i.description
            }));
            setItems(mappedItems);
        }
    };

    const handleEdit = async (id) => {
        try {
            const companyId = GetCompanyId();
            const res = await purchaseOrderService.getOrderById(id, companyId);
            if (res.success && res.data) {
                const orderToEdit = res.data;
                setEditingId(id);
                setIsViewMode(false);
                setVendorId(orderToEdit.vendorId);
                setOrderMeta({
                    orderNumber: orderToEdit.orderNumber,
                    date: orderToEdit.date.split('T')[0],
                    deliveryDate: orderToEdit.expectedDate ? orderToEdit.expectedDate.split('T')[0] : ''
                });
                setNotes(orderToEdit.notes || '');

                const itemsData = orderToEdit.purchaseorderitem || orderToEdit.items;
                if (itemsData) {
                    const mappedItems = itemsData.map(i => ({
                        id: i.id || Date.now() + Math.random(),
                        productId: i.productId || '',
                        warehouseId: i.warehouseId || '',
                        qty: i.quantity,
                        rate: i.rate,
                        discount: i.discount,
                        tax: i.taxRate,
                        total: i.amount,
                        description: i.description
                    }));
                    setItems(mappedItems);
                }
                setOverallDiscount(orderToEdit.overallDiscount || 0);
                setOverallDiscountType(orderToEdit.overallDiscountType || 'percentage');
                setShowAddModal(true);
            }
        } catch (error) {
            console.error("Error fetching order details", error);
            toast.error("Failed to fetch details for editing");
        }
    };

    const handleDelete = (id) => {
        setDeleteId(id);
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        try {
            const companyId = GetCompanyId();
            await purchaseOrderService.deleteOrder(deleteId, companyId);
            toast.success("Order deleted");
            fetchOrders();
        } catch (error) {
            toast.error(error.message || "Failed to delete");
        } finally {
            setShowDeleteConfirm(false);
            setDeleteId(null);
        }
    };

    const handleCreateGRN = (order) => {
        navigate('/company/purchases/goods-receipt', {
            state: {
                sourceData: {
                    vendorId: order.vendorId,
                    purchaseOrderId: order.id,
                    items: order.purchaseorderitem || order.items,
                    notes: order.notes
                }
            }
        });
    };

    const handleCreateBill = (order) => {
        navigate('/company/purchases/bill', {
            state: {
                sourceData: {
                    sourceType: 'po',
                    vendorId: order.vendorId,
                    purchaseOrderId: order.id,
                    items: order.purchaseorderitem || order.items || [],
                    notes: order.notes,
                    terms: order.terms,
                    totalAmount: order.totalAmount
                }
            }
        });
    };

    const handleSave = async () => {
        const totals = calculateTotals();

        if (!vendorId) {
            toast.error("Please select a vendor");
            return;
        }

        if (!orderMeta.orderNumber) {
            toast.error("Purchase Order Number is required (PO No.)");
            return;
        }

        const companyId = GetCompanyId();
        const payload = {
            companyId,
            orderNumber: orderMeta.orderNumber,
            date: orderMeta.date,
            expectedDate: orderMeta.deliveryDate,
            vendorId: parseInt(vendorId),
            items: items.map(item => ({
                productId: parseInt(item.productId),
                warehouseId: item.warehouseId ? parseInt(item.warehouseId) : null,
                description: item.description,
                quantity: parseFloat(item.qty),
                rate: parseFloat(item.rate),
                discount: parseFloat(item.discount),
                taxRate: parseFloat(item.tax)
            })),
            notes,
            overallDiscount: overallDiscount,
            overallDiscountType: overallDiscountType,
            quotationId: selectedQuotationId || sourceData?.quotationId // Link if from quotation
        };

        try {
            if (editingId) {
                await purchaseOrderService.updateOrder(editingId, { ...payload, status: 'OPEN' });
                toast.success("Order updated");
            } else {
                await purchaseOrderService.createOrder(payload);
                toast.success("Order created");
            }
            setShowAddModal(false);
            fetchOrders();
        } catch (error) {
            console.error(error);
            toast.error(error.message || "Failed to save");
        }
    };

    // --- Calculation Helpers ---
    const addItem = () => {
        setItems([...items, { id: Date.now(), productId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
    };

    const removeItem = (id) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== id));
        }
    };

    const updateItem = (id, field, value) => {
        setItems(items.map(item => {
            if (item.id === id) {
                let updatedItem = { ...item, [field]: value };

                if (field === 'productId') {
                    const prod = products.find(p => p.id === parseInt(value));
                    if (prod) {
                        updatedItem.rate = prod.purchasePrice || 0;
                        updatedItem.tax = 0;
                        updatedItem.description = prod.description || '';
                    }
                }

                if (['qty', 'rate', 'tax', 'discount'].includes(field) || field === 'productId') {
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
            const tax = parseFloat(item.tax) || 0;
            const taxable = subtotal - discount;
            const taxAmount = (taxable * tax) / 100;

            acc.subTotal += subtotal;
            acc.discount += discount;
            acc.total += item.total;
            acc.tax += taxAmount;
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

    const purchaseProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'purchase-order', label: 'Purchase Order', icon: ShoppingCart, status: 'active' },
        { id: 'grn', label: 'Goods Receipt', icon: Truck, status: 'pending' },
        { id: 'bill', label: 'Bill', icon: Receipt, status: 'pending' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'pending' },
    ];

    return (
        <div className="PurchaseOrder-page">
            <div className="PurchaseOrder-header">
                <div>
                    <h1 className="PurchaseOrder-title">Purchase Order</h1>
                    <p className="PurchaseOrder-subtitle">Manage purchase orders to vendors</p>
                </div>
                {hasPermission('create purchase order') && (
                    <button className="PurchaseOrder-btn-add" onClick={handleAddNew}>
                        <Plus size={18} className="mr-2" /> Create Order
                    </button>
                )}
            </div>

            <div className="PurchaseOrder-tracker-card">
                <div className="PurchaseOrder-tracker-wrapper">
                    {purchaseProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`purchase-module-tracker-step ${step.status}`}>
                                <div className="PurchaseOrder-step-icon">
                                    <step.icon size={20} />
                                    {step.status === 'completed' && <CheckCircle2 className="PurchaseOrder-status-badge" size={14} />}
                                    {step.status === 'active' && <Clock className="PurchaseOrder-status-badge" size={14} />}
                                </div>
                                <span className="PurchaseOrder-step-label">{step.label}</span>
                            </div>
                            {index < purchaseProcess.length - 1 && (
                                <div className={`purchase-module-tracker-divider ${purchaseProcess[index + 1].status !== 'pending' ? 'active' : ''}`}>
                                    <ArrowRight size={16} />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div className="PurchaseOrder-table-card mt-6">
                <div className="PurchaseOrder-table-controls p-4 border-b flex justify-between items-center gap-4 flex-wrap">
                    <div className="PurchaseOrder-search-wrapper">
                        <Search className="PurchaseOrder-search-icon" size={18} />
                        <input
                            type="text"
                            placeholder="Search by ID or Vendor..."
                            className="PurchaseOrder-search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="PurchaseOrder-date-filters flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">From:</span>
                            <input
                                type="date"
                                className="PurchaseOrder-date-input"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">To:</span>
                            <input
                                type="date"
                                className="PurchaseOrder-date-input"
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
                <div className="table-container">
                    <table className="PurchaseOrder-table">
                        <thead>
                            <tr>
                                <th>ORDER ID</th>
                                <th>QUO REF</th>
                                <th>VENDOR</th>
                                <th>DATE</th>
                                <th>DELIVERY DATE</th>
                                <th>AMOUNT</th>
                                <th>STATUS</th>
                                <th className="text-right">ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="9" className="text-center p-4">Loading...</td></tr>
                            ) : filteredOrders.length === 0 ? (
                                <tr><td colSpan="9" className="text-center p-4">No orders found</td></tr>
                            ) : (
                                filteredOrders.map(o => (
                                    <tr key={o.id}>
                                        <td className="font-bold text-blue-600">{o.orderNumber || `PO-${o.id}`}</td>
                                        <td>{o.purchasequotation?.quotationNumber || '-'}</td>
                                        <td>{o.vendor?.name || 'Unknown'}</td>
                                        <td>{new Date(o.date).toLocaleDateString()}</td>
                                        <td>{o.expectedDate ? new Date(o.expectedDate).toLocaleDateString() : '-'}</td>
                                        <td>{formatCurrency(o.totalAmount || 0)}</td>
                                        <td><span className={`purchase-module-status-pill ${o.status?.toLowerCase()}`}>{o.status}</span></td>
                                        <td className="">
                                            <div className="po-action-buttons">
                                                <button className="PurchaseOrder-action-btn view" onClick={() => handleView(o.id)} title="View"><Eye size={16} /></button>
                                                {hasPermission('edit purchase order') && (
                                                    <button className="PurchaseOrder-action-btn edit" onClick={() => handleEdit(o.id)} title="Edit"><Pencil size={16} /></button>
                                                )}
                                                {hasPermission('delete purchase order') && (
                                                    <button className="PurchaseOrder-action-btn delete" onClick={() => handleDelete(o.id)} title="Delete"><Trash2 size={16} /></button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Premium Create/Edit Modal */}
            {showAddModal && (
                <div className="PurchaseOrder-modal-overlay">
                    <div className="PurchaseOrder-form-modal">
                        <div className="PurchaseOrder-header-simple">
                            <h2 className="text-xl font-bold text-gray-800">
                                {isViewMode ? 'Purchase Order Details' : (editingId ? 'Edit Purchase Order' : 'New Purchase Order')}
                            </h2>
                            <div className="flex items-center gap-3">
                                {isViewMode && (
                                    <button className="PurchaseOrder-btn-print-header" onClick={handlePrint}>
                                        <Printer size={20} />
                                    </button>
                                )}
                                <button className="PurchaseOrder-close-btn" onClick={() => setShowAddModal(false)}>
                                    <X size={24} />
                                </button>
                            </div>
                        </div>

                        <div className="PurchaseOrder-body-scrollable" ref={printRef}>

                            {/* Order Type Toggle - ONLY when creating new, not editing */}
                            {!editingId && (
                                <div className="purchase-toggle-wrapper">
                                    <div className="purchase-toggle-container">
                                        <button
                                            className={`purchase-toggle-btn ${orderType === 'direct' ? 'active' : ''}`}
                                            onClick={() => handleOrderTypeChange('direct')}
                                        >
                                            Direct Order
                                        </button>
                                        <button
                                            className={`purchase-toggle-btn ${orderType === 'quotation' ? 'active' : ''}`}
                                            onClick={() => handleOrderTypeChange('quotation')}
                                        >
                                            From Quotation
                                        </button>
                                    </div>

                                    {orderType === 'quotation' && !selectedQuotationId && (
                                        <div className="PurchaseOrder-searchable-dropdown-container" ref={quotationDropdownRef}>
                                            <div
                                                className={`PurchaseOrder-dropdown-selector ${isQuotationDropdownOpen ? 'active' : ''}`}
                                                onClick={() => setIsQuotationDropdownOpen(!isQuotationDropdownOpen)}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <FileText size={16} className="text-gray-400" />
                                                    <span className="text-gray-600">Select Quotation...</span>
                                                </div>
                                                <ChevronDown size={18} className={`transition-transform ${isQuotationDropdownOpen ? 'rotate-180' : ''}`} />
                                            </div>

                                            {isQuotationDropdownOpen && (
                                                <div className="PurchaseOrder-dropdown-menu">
                                                    <div className="PurchaseOrder-dropdown-search-wrapper">
                                                        <Search size={14} className="PurchaseOrder-dropdown-search-icon" />
                                                        <input
                                                            type="text"
                                                            placeholder="Search by vendor, ID or amount..."
                                                            className="PurchaseOrder-dropdown-search-input"
                                                            value={quotationSearchTerm}
                                                            autoFocus
                                                            onChange={(e) => setQuotationSearchTerm(e.target.value)}
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                    </div>
                                                    <div className="PurchaseOrder-dropdown-options-list">
                                                        {filteredQuotationList.length === 0 ? (
                                                            <div className="PurchaseOrder-dropdown-empty">
                                                                No matching quotations found
                                                            </div>
                                                        ) : (
                                                            filteredQuotationList.map(q => (
                                                                <div
                                                                    key={q.id}
                                                                    className="PurchaseOrder-dropdown-option-card"
                                                                    onClick={() => {
                                                                        handleSelectQuotation(q);
                                                                        setIsQuotationDropdownOpen(false);
                                                                    }}
                                                                >
                                                                    <div className="flex justify-between items-start">
                                                                        <div>
                                                                            <div className="text-sm font-bold text-blue-600">{q.quotationNumber}</div>
                                                                            <div className="text-xs font-semibold text-gray-800">{q.vendor?.name}</div>
                                                                        </div>
                                                                        <div className="text-right">
                                                                            <div className="text-sm font-bold text-green-600">{formatCurrency(q.totalAmount)}</div>
                                                                            <div className="text-[10px] text-gray-400">{new Date(q.date).toLocaleDateString()}</div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {selectedQuotationId && orderType === 'quotation' && (
                                        <div className="PurchaseOrder-selected-quote-badge mb-4">
                                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                                        <FileText size={16} />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-green-800">Linked to {quotations.find(q => q.id === parseInt(selectedQuotationId))?.quotationNumber || 'linked'}</div>
                                                        <div className="text-xs text-green-600">{quotations.find(q => q.id === parseInt(selectedQuotationId))?.vendor?.name}</div>
                                                    </div>
                                                </div>
                                                <button
                                                    className="text-gray-400 hover:text-red-500 transition-colors"
                                                    onClick={() => {
                                                        setSelectedQuotationId('');
                                                        setVendorId('');
                                                        setQuotationSearchTerm('');
                                                        setItems([{ id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
                                                    }}
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="PurchaseOrder-section-grid">
                                <div className="PurchaseOrder-company-section">
                                    <div className="PurchaseOrder-logo-upload-box">
                                        {companyDetails.logo ? (
                                            <img
                                                src={companyDetails.logo.startsWith('http') ? companyDetails.logo : `${BASE_URL}/${companyDetails.logo.replace(/\\/g, '/')}`}
                                                alt="Logo"
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                            />
                                        ) : (
                                            <h1 className="PurchaseOrder-logo-text">LOGO</h1>
                                        )}
                                    </div>
                                    <input type="text" className="PurchaseOrder-input" placeholder="Company Name" disabled={isViewMode}
                                        value={companyDetails.name} onChange={e => setCompanyDetails({ ...companyDetails, name: e.target.value })} />
                                    <input type="text" className="PurchaseOrder-input" placeholder="Company Address" disabled={isViewMode}
                                        value={companyDetails.address} onChange={e => setCompanyDetails({ ...companyDetails, address: e.target.value })} />
                                    <input type="text" className="PurchaseOrder-input" placeholder="Company Email" disabled={isViewMode}
                                        value={companyDetails.email} onChange={e => setCompanyDetails({ ...companyDetails, email: e.target.value })} />
                                </div>
                                <div className="PurchaseOrder-meta-section">
                                    <div className="PurchaseOrder-meta-row">
                                        <label>PO No.</label>
                                        <input type="text" value={orderMeta.orderNumber} disabled={isViewMode}
                                            placeholder="Auto-generated"
                                            onChange={(e) => setOrderMeta({ ...orderMeta, orderNumber: e.target.value })}
                                            className="PurchaseOrder-meta-input" />
                                    </div>
                                    <div className="PurchaseOrder-meta-row">
                                        <label>Date</label>
                                        <input type="date" disabled={isViewMode}
                                            value={orderMeta.date} onChange={(e) => setOrderMeta({ ...orderMeta, date: e.target.value })}
                                            className="PurchaseOrder-meta-input" />
                                    </div>
                                    <div className="PurchaseOrder-meta-row">
                                        <label>Delivery Date</label>
                                        <input type="date" disabled={isViewMode}
                                            value={orderMeta.deliveryDate} onChange={(e) => setOrderMeta({ ...orderMeta, deliveryDate: e.target.value })}
                                            className="PurchaseOrder-meta-input" />
                                    </div>
                                </div>
                            </div>

                            <hr className="PurchaseOrder-divider" />

                            <div className="PurchaseOrder-vendor-section">
                                <div className="form-group mb-2">
                                    <label className="form-label-sm">Select Vendor</label>
                                    <select className="PurchaseOrder-select-large" value={vendorId} onChange={(e) => setVendorId(e.target.value)} disabled={!!sourceData || isViewMode}>
                                        <option value="">Select Vendor...</option>
                                        {vendors.map(v => (
                                            <option key={v.id} value={v.id}>{v.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="PurchaseOrder-items-section">
                                {!isViewMode && (
                                    <button className="PurchaseOrder-btn-add-row" onClick={addItem}>
                                        <Plus size={14} /> Add Line Item
                                    </button>
                                )}
                                <div className="table-responsive">
                                    <table className="PurchaseOrder-items-table">
                                        <thead>
                                            <tr>
                                                <th style={{ width: '25%' }}>ITEM DETAIL</th>
                                                <th style={{ width: '15%' }}>WAREHOUSE</th>
                                                <th style={{ width: '10%' }}>QTY</th>
                                                <th style={{ width: '12%' }}>RATE</th>
                                                <th style={{ width: '10%' }}>TAX %</th>
                                                <th style={{ width: '8%' }}>DISC.</th>
                                                <th style={{ width: '12%' }}>AMOUNT</th>
                                                <th style={{ width: '8%' }}></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.map(item => (
                                                <tr key={item.id}>
                                                    <td>
                                                        <select
                                                            className="PurchaseOrder-select-sm"
                                                            value={item.productId || ''}
                                                            onChange={(e) => updateItem(item.id, 'productId', e.target.value)}
                                                            disabled={isViewMode}
                                                        >
                                                            <option value="">Select Product...</option>
                                                            {products.map(p => (
                                                                <option key={p.id} value={p.id}>{p.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td>
                                                        <select
                                                            className="PurchaseOrder-select-sm"
                                                            value={item.warehouseId || ''}
                                                            onChange={(e) => updateItem(item.id, 'warehouseId', e.target.value)}
                                                            disabled={isViewMode}
                                                        >
                                                            <option value="">Select Warehouse...</option>
                                                            {warehouses.map(w => (
                                                                <option key={w.id} value={w.id}>{w.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td>
                                                        <input type="number" className="PurchaseOrder-qty-input" value={item.qty}
                                                            onChange={(e) => updateItem(item.id, 'qty', e.target.value)} disabled={isViewMode} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="PurchaseOrder-rate-input" value={item.rate}
                                                            onChange={(e) => updateItem(item.id, 'rate', e.target.value)} disabled={isViewMode} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="PurchaseOrder-tax-input" value={item.tax}
                                                            onChange={(e) => updateItem(item.id, 'tax', e.target.value)} disabled={isViewMode} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="PurchaseOrder-discount-input" value={item.discount}
                                                            onChange={(e) => updateItem(item.id, 'discount', e.target.value)} disabled={isViewMode} />
                                                    </td>
                                                    <td>
                                                        <input type="text" className="PurchaseOrder-amount-input disabled" value={formatCurrency(item.total)} disabled />
                                                    </td>
                                                    <td className="text-center">
                                                        {!isViewMode && (
                                                            <button className="PurchaseOrder-btn-delete-row" onClick={() => removeItem(item.id)}>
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

                            <div className="PurchaseOrder-footer-grid">
                                <div className="PurchaseOrder-bank-details-box">
                                    <h4 className="text-sm font-bold mb-3 text-gray-700">Bank Details</h4>
                                    {vendorId ? (
                                        <>
                                            <div className="PurchaseOrder-bank-row"><strong>Bank:</strong> {vendors.find(v => v.id === parseInt(vendorId))?.bankNameBranch || 'N/A'}</div>
                                            <div className="PurchaseOrder-bank-row"><strong>Account No:</strong> {vendors.find(v => v.id === parseInt(vendorId))?.bankAccountNumber || 'N/A'}</div>
                                            <div className="PurchaseOrder-bank-row"><strong>IFSC:</strong> {vendors.find(v => v.id === parseInt(vendorId))?.bankIFSC || 'N/A'}</div>
                                        </>
                                    ) : (
                                        <p className="text-sm text-gray-500 italic">Select a vendor to view bank details</p>
                                    )}
                                </div>
                                <div className="PurchaseOrder-totals-box">
                                    <div className="PurchaseOrder-t-row">
                                        <span>Sub Total:</span>
                                        <span>{formatCurrency(totalsData.subTotal)}</span>
                                    </div>
                                    <div className="PurchaseOrder-t-row">
                                        <span>Item Discount:</span>
                                        <span className="text-red-500">-{formatCurrency(totalsData.discount)}</span>
                                    </div>
                                    <div className="PurchaseOrder-t-row">
                                        <span>Tax Total:</span>
                                        <span>{formatCurrency(totalsData.tax)}</span>
                                    </div>

                                    <div className="PurchaseOrder-t-row items-center gap-2 mt-4 pt-4 border-t border-dashed">
                                        <span className="flex-1">Overall Discount:</span>
                                        {!isViewMode ? (
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number"
                                                    className="PurchaseOrder-rate-input w-20 text-xs"
                                                    value={overallDiscount}
                                                    onChange={(e) => setOverallDiscount(e.target.value)}
                                                />
                                                <select
                                                    className="PurchaseOrder-shipping-selector text-xs p-1"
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

                                    <div className="PurchaseOrder-t-row total">
                                        <span>Grand Total:</span>
                                        <span>{formatCurrency(totalsData.finalTotal)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="PurchaseOrder-notes-terms-container">
                                <div className="PurchaseOrder-notes-box">
                                    <label className="section-label mb-2 block text-sm font-semibold">Notes</label>
                                    <textarea className="PurchaseOrder-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} disabled={isViewMode}></textarea>
                                </div>
                                <div className="PurchaseOrder-terms-box">
                                    <label className="section-label mb-2 block text-sm font-semibold">Terms & Conditions</label>
                                    <textarea className="PurchaseOrder-textarea" placeholder="Enter terms..." value={terms} onChange={(e) => setTerms(e.target.value)} disabled={isViewMode}></textarea>
                                </div>
                            </div>

                        </div>

                        <div className="PurchaseOrder-footer-simple">
                            {editingId && !isViewMode && (
                                <>
                                    <button className="PurchaseOrder-btn-plain text-blue-600 border-blue-200 mr-2 hover:bg-blue-50"
                                        onClick={() => handleCreateGRN(orders.find(o => o.id === editingId))}>
                                        Convert to GRN
                                    </button>
                                    <button className="PurchaseOrder-btn-plain text-blue-600 border-blue-200 mr-auto hover:bg-blue-50"
                                        onClick={() => handleCreateBill(orders.find(o => o.id === editingId))}>
                                        Convert to Bill
                                    </button>
                                </>
                            )}
                            <button className="PurchaseOrder-btn-plain" onClick={() => setShowAddModal(false)}>
                                {isViewMode ? 'Close' : 'Cancel'}
                            </button>
                            {isViewMode && (
                                <button className="PurchaseOrder-btn-primary-green" onClick={handlePrint}>
                                    <Printer size={18} className="mr-2" /> Print Order
                                </button>
                            )}
                            {!isViewMode && (
                                <button className="PurchaseOrder-btn-primary-green" onClick={handleSave}>
                                    {editingId ? 'Update Order' : 'Save Order'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Unique Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="PO-unique-delete-overlay">
                    <div className="PO-unique-delete-modal">
                        <div className="PO-unique-delete-header">
                            <h2 className="PO-unique-delete-title">Delete Order?</h2>
                            <button className="PO-unique-delete-close" onClick={() => setShowDeleteConfirm(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="PO-unique-delete-body">
                            <p className="PO-unique-delete-message">
                                Are you sure you want to delete this purchase order? This action cannot be undone and will permanently remove the record from your system.
                            </p>
                        </div>
                        <div className="PO-unique-delete-footer">
                            <button className="PO-unique-delete-btn PO-unique-delete-cancel" onClick={() => setShowDeleteConfirm(false)}>
                                Cancel
                            </button>
                            <button className="PO-unique-delete-btn PO-unique-delete-confirm" onClick={confirmDelete}>
                                <Trash2 size={18} /> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PurchaseOrder;
