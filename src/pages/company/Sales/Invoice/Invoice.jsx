import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CompanyContext } from '../../../../context/CompanyContext';
import { AuthContext } from '../../../../context/AuthContext';
import {
    Search, Plus, Pencil, Trash2, X, ChevronDown,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Download, Send, Printer,
    Eye, Copy, ArrowLeft, AlertTriangle
} from 'lucide-react';
import './Invoice.css';
import salesInvoiceService from '../../../../api/salesInvoiceService';
import salesOrderService from '../../../../api/salesOrderService';
import customerService from '../../../../api/customerService';
import productService from '../../../../api/productService';
import warehouseService from '../../../../api/warehouseService';
import servicesService from '../../../../api/servicesService';
import companyService from '../../../../api/companyService';
import deliveryChallanService from '../../../../api/deliveryChallanService';
import posService from '../../../../services/posService';
import GetCompanyId from '../../../../api/GetCompanyId';

const Invoice = () => {
    const { formatCurrency } = useContext(CompanyContext);
    const { hasPermission } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    // --- State Management ---
    const [invoices, setInvoices] = useState([]);
    const [nextInvoiceNumber, setNextInvoiceNumber] = useState('');
    const [activeOrders, setActiveOrders] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [allWarehouses, setAllWarehouses] = useState([]);
    const [allServices, setAllServices] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sourceSearchTerm, setSourceSearchTerm] = useState('');

    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // View Request State
    const [viewMode, setViewMode] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [invoiceToDelete, setInvoiceToDelete] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [invoiceFilterCustomerId, setInvoiceFilterCustomerId] = useState('');
    const [expandedGroups, setExpandedGroups] = useState({});

    const toggleGroup = (groupId) => {
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const [creationMode, setCreationMode] = useState('direct');
    const [overallDiscount, setOverallDiscount] = useState(0);
    const [overallDiscountType, setOverallDiscountType] = useState('percentage');
    const [customerShippingAddresses, setCustomerShippingAddresses] = useState([]);

    const handleEdit = async (invoice) => {
        try {
            const companyId = GetCompanyId();
            const response = await salesInvoiceService.getById(invoice.id, companyId);
            if (response.data.success) {
                const inv = response.data.data;
                setEditingId(inv.id);
                setCustomerId(inv.customerId);
                setBillingDetails({
                    name: inv.billingName || inv.customer?.billingName || inv.customer?.name || '',
                    address: inv.billingAddress || inv.customer?.billingAddress || '',
                    city: inv.billingCity || inv.customer?.billingCity || '',
                    state: inv.billingState || inv.customer?.billingState || '',
                    zipCode: inv.billingZipCode || inv.customer?.billingZipCode || '',
                    country: inv.billingCountry || inv.customer?.billingCountry || ''
                });
                setShippingDetails({
                    name: inv.shippingName || inv.customer?.shippingName || inv.customer?.name || '',
                    address: inv.shippingAddress || inv.customer?.shippingAddress || '',
                    city: inv.shippingCity || inv.customer?.shippingCity || '',
                    state: inv.shippingState || inv.customer?.shippingState || '',
                    zipCode: inv.shippingZipCode || inv.customer?.shippingZipCode || '',
                    country: inv.shippingCountry || inv.customer?.shippingCountry || ''
                });
                setOverallDiscount(inv.overallDiscount || 0);
                setOverallDiscountType(inv.overallDiscountType || 'percentage');
                setCustomerShippingAddresses(inv.customer?.shippingaddress || []);
                setInvoiceMeta({
                    manualNo: inv.invoiceNumber,
                    date: new Date(inv.date).toISOString().split('T')[0],
                    dueDate: inv.dueDate ? new Date(inv.dueDate).toISOString().split('T')[0] : ''
                });
                setNotes(inv.notes || '');
                setItems((inv.invoiceitem || inv.items || []).map(i => ({
                    id: i.id,
                    productId: i.productId,
                    serviceId: i.serviceId,
                    warehouseId: i.warehouseId,
                    description: i.description,
                    qty: i.quantity,
                    rate: i.rate,
                    tax: i.taxRate,
                    discount: i.discount,
                    total: i.amount
                })));
                setShowAddModal(true);
            }
        } catch (error) {
            console.error('Error fetching invoice for edit:', error);
        }
    };

    const handleUpdate = async () => {
        try {
            if (!editingId) return;

            const companyId = GetCompanyId();
            const data = {
                invoiceNumber: invoiceMeta.manualNo,
                date: invoiceMeta.date,
                dueDate: invoiceMeta.dueDate,
                customerId: parseInt(customerId),
                companyId: parseInt(companyId),
                notes: notes,
                billingName: billingDetails.name,
                billingAddress: billingDetails.address,
                billingCity: billingDetails.city,
                billingState: billingDetails.state,
                billingZipCode: billingDetails.zipCode,
                billingCountry: billingDetails.country,
                shippingName: shippingDetails.name,
                shippingAddress: shippingDetails.address,
                shippingCity: shippingDetails.city,
                shippingState: shippingDetails.state,
                shippingZipCode: shippingDetails.zipCode,
                shippingCountry: shippingDetails.country,
                overallDiscount: parseFloat(overallDiscount) || 0,
                overallDiscountType: overallDiscountType,
                items: items.map(item => ({
                    productId: item.productId ? parseInt(item.productId) : null,
                    serviceId: item.serviceId ? parseInt(item.serviceId) : null,
                    warehouseId: item.warehouseId ? parseInt(item.warehouseId) : null,
                    description: item.description,
                    quantity: parseFloat(item.qty),
                    rate: parseFloat(item.rate),
                    discount: parseFloat(item.discount) || 0,
                    taxRate: parseFloat(item.tax)
                }))
            };

            const response = await salesInvoiceService.update(editingId, data, companyId);
            if (response.data.success) {
                fetchData();
                resetForm();
                setEditingId(null);
            }
        } catch (error) {
            console.error('Error updating invoice:', error);
        }
    };
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedChallan, setSelectedChallan] = useState(null);
    const [activeChallans, setActiveChallans] = useState([]);
    const [showSelectionModal, setShowSelectionModal] = useState(false);

    // Form State
    const [companyDetails, setCompanyDetails] = useState({
        name: 'Zirak Books', address: '123 Business Avenue, Suite 404', email: 'info@zirakbooks.com', phone: '123-456-7890', logo: null, notes: '', terms: '', showQr: true
    });
    const [invoiceMeta, setInvoiceMeta] = useState({
        manualNo: '', date: new Date().toISOString().split('T')[0], dueDate: ''
    });
    const [customerId, setCustomerId] = useState('');
    const [items, setItems] = useState([
        { id: Date.now(), productId: '', serviceId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }
    ]);

    const [billingDetails, setBillingDetails] = useState({
        name: '', address: '', city: '', state: '', zipCode: '', country: ''
    });
    const [shippingDetails, setShippingDetails] = useState({
        name: '', address: '', city: '', state: '', zipCode: '', country: ''
    });
    const [shippingSameAsBilling, setShippingSameAsBilling] = useState(true);

    // Sync shipping when billing changes if "Same as Billing" is checked
    useEffect(() => {
        if (shippingSameAsBilling) {
            setShippingDetails({ ...billingDetails });
        }
    }, [billingDetails, shippingSameAsBilling]);

    // Initial Fetch
    useEffect(() => {
        fetchData();
        fetchDropdowns();
        fetchCompanyDetails();
    }, []);

    // Handle Deep Link from Navigation State
    useEffect(() => {
        if (location.state && location.state.targetInvoiceId) {
            const fetchTarget = async () => {
                try {
                    const companyId = GetCompanyId();
                    let response;
                    
                    if (location.state.type === 'POS_INVOICE') {
                        response = await posService.getPOSInvoiceById(location.state.targetInvoiceId, companyId);
                        if (response && response.success) {
                            setSelectedInvoice({ ...response.data, type: 'POS_INVOICE' });
                            setViewMode(true);
                        }
                    } else {
                        response = await salesInvoiceService.getById(location.state.targetInvoiceId, companyId);
                        if (response.data && response.data.success) {
                            setSelectedInvoice({ ...response.data.data, type: 'TAX_INVOICE' });
                            setViewMode(true);
                        }
                    }
                } catch (error) {
                    console.error("Error loading target invoice", error);
                }
            };
            fetchTarget();
            // Clear location state after handling to prevent re-opening on re-renders
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, navigate]);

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
                    terms: data.terms || '',
                    showQr: data.showQrCode !== undefined ? data.showQrCode : true,
                    template: data.invoiceTemplate || 'New York',
                    color: data.invoiceColor || '#004aad'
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
            const response = await salesInvoiceService.getAll(companyId);

            if (response.data.success) {
                setInvoices(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching invoices:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDropdowns = async () => {
        try {
            const companyId = GetCompanyId();
            const [custRes, prodRes, whRes, servRes, orderRes, challanRes] = await Promise.all([
                customerService.getAll(companyId),
                productService.getAll(companyId),
                warehouseService.getAll(companyId),
                servicesService.getAll(companyId),
                salesOrderService.getAll(companyId),
                deliveryChallanService.getAll(companyId)
            ]);
            if (custRes.data.success) setCustomers(custRes.data.data);
            if (prodRes.data.success) setAllProducts(prodRes.data.data);
            if (whRes.data.success) setAllWarehouses(whRes.data.data);
            if (servRes.data.success) setAllServices(servRes.data.data);
            if (orderRes.data.success) {
                setActiveOrders(orderRes.data.data.filter(o => o.status !== 'COMPLETED'));
            }
            if (challanRes.data.success) {
                setActiveChallans(challanRes.data.data.filter(c => c.status !== 'COMPLETED'));
            }
        } catch (error) {
            console.error('Error fetching dropdowns:', error);
        }
    };

    // Footer
    const [bankDetails, setBankDetails] = useState({
        bankName: 'HDFC Bank',
        accNo: '50200012345678',
        holderName: 'Zirak Trading Pvt Ltd',
        ifsc: 'HDFC0000456'
    });

    const [notes, setNotes] = useState('');
    const [terms, setTerms] = useState('"Payment is due within 15 days.",\n"Late payments are subject to interest."');

    const resetForm = () => {
        setCustomerId('');
        setBillingDetails({ name: '', address: '', city: '', state: '', zipCode: '', country: '' });
        setShippingDetails({ name: '', address: '', city: '', state: '', zipCode: '', country: '' });
        setOverallDiscount(0);
        setOverallDiscountType('percentage');
        setCustomerShippingAddresses([]);
        setShippingSameAsBilling(true);
        setInvoiceMeta({ manualNo: '', date: new Date().toISOString().split('T')[0], dueDate: '' });
        setItems([{ id: Date.now(), productId: '', serviceId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
        setNotes(companyDetails.notes || '');
        setTerms(companyDetails.terms || '');
        setCreationMode('direct');
        setSelectedOrder(null);
        setSelectedChallan(null);
        setSourceSearchTerm('');
        setInvoiceFilterCustomerId('');
        setShowSelectionModal(false);
        setShowAddModal(false);
    };

    const handleAddNew = async () => {
        resetForm();
        setShowSelectionModal(true);
        try {
            const companyId = GetCompanyId();
            if (companyId) {
                const res = await salesInvoiceService.getNextNumber(companyId);
                if (res.data.success) {
                    setNextInvoiceNumber(res.data.nextNumber);
                    // Also set manualNo as fallback if needed, or just let backend handle if empty
                    setInvoiceMeta(prev => ({ ...prev, manualNo: res.data.nextNumber }));
                }
            }
        } catch (error) {
            console.error('Error fetching next invoice number:', error);
        }
    };

    const salesProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'sales-order', label: 'Sales Order', icon: ShoppingCart, status: 'completed' },
        { id: 'delivery', label: 'Delivery', icon: Truck, status: 'completed' },
        { id: 'invoice', label: 'Invoice', icon: Receipt, status: 'active' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'pending' },
    ];

    const addItem = () => {
        setItems([...items, { id: Date.now(), productId: '', serviceId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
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
                    const taxable = subtotal - discount;
                    const taxAmount = (taxable * tax) / 100;

                    updatedItem.total = taxable + taxAmount;
                }
                return updatedItem;
            }
            return item;
        }));
    };

    const calculateTotals = () => {
        const totalsData = items.reduce((acc, item) => {
            const qty = parseFloat(item.qty) || 0;
            const rate = parseFloat(item.rate) || 0;
            const itemDiscount = parseFloat(item.discount) || 0;
            const taxRate = parseFloat(item.tax) || 0;

            const lineGross = qty * rate;
            const lineTaxable = lineGross - itemDiscount;
            const lineTax = (lineTaxable * taxRate) / 100;
            const lineTotal = lineTaxable + lineTax;

            acc.subTotal += lineGross;
            acc.discount += itemDiscount;
            acc.tax += lineTax;
            acc.total += lineTotal;
            return acc;
        }, { subTotal: 0, tax: 0, discount: 0, total: 0 });

        const baseTotal = (totalsData.subTotal - totalsData.discount) + totalsData.tax;
        let ovDiscountAmt = 0;
        const ovVal = parseFloat(overallDiscount) || 0;
        if (overallDiscountType === 'percentage') {
            ovDiscountAmt = (baseTotal * ovVal) / 100;
        } else {
            ovDiscountAmt = ovVal;
        }

        totalsData.ovDiscountAmt = ovDiscountAmt;
        totalsData.finalTotal = Math.max(0, baseTotal - ovDiscountAmt);
        return totalsData;
    };

    const totals = calculateTotals();

    // Helper to get status class
    const getStatusClass = (status) => {
        if (!status) return 'Invoice-pending';
        const s = status.toLowerCase();
        if (s.includes('paid')) {
            if (s.includes('partial') || s.includes('partially')) return 'Invoice-partial';
            if (s.includes('fully') || s === 'paid') return 'Invoice-paid';
        }
        if (s.includes('linked')) return 'Invoice-sent';
        if (s.includes('return')) return 'Invoice-overdue';
        if (s.includes('sent')) return 'Invoice-sent';
        if (s.includes('overdue')) return 'Invoice-overdue';
        if (s.includes('unpaid')) return 'Invoice-overdue';
        return 'Invoice-pending';
    };

    // --- Actions Handlers ---

    const handleView = async (invoice) => {
        try {
            // POS invoices already have all data from the list fetch
            if (invoice.type === 'POS_INVOICE') {
                setSelectedInvoice(invoice);
                setViewMode(true);
                return;
            }
            const companyId = GetCompanyId();
            const response = await salesInvoiceService.getById(invoice.id, companyId);
            if (response.data.success) {
                setSelectedInvoice(response.data.data);
                setViewMode(true);
            } else {
                // Fallback to invoice data if fetch fails
                setSelectedInvoice(invoice);
                setViewMode(true);
            }
        } catch (error) {
            console.error('Error fetching invoice details:', error);
            // Fallback to invoice data
            setSelectedInvoice(invoice);
            setViewMode(true);
        }
    };

    const handleCombinedView = (group) => {
        const allItems = [];
        group.invoices.forEach(inv => {
            const items = inv.invoiceitem || inv.posinvoiceitem || inv.items || [];
            items.forEach(item => {
                allItems.push({
                    ...item,
                    docPaidAmount: inv.paidAmount !== undefined ? inv.paidAmount : (inv.totalAmount - (inv.balanceAmount || 0)),
                    docNumber: inv.invoiceNumber
                });
            });
        });

        const combinedInvoice = {
            id: `combined-${group.id}`,
            invoiceNumber: `COMBINED-${group.id}`,
            date: group.earliestDate,
            dueDate: group.latestDueDate,
            type: 'COMBINED',
            customer: group.customer,
            billingName: group.customer?.name,
            billingAddress: group.customer?.billingAddress,
            billingCity: group.customer?.billingCity,
            billingState: group.customer?.billingState,
            billingZipCode: group.customer?.billingZipCode,
            billingCountry: group.customer?.billingCountry,
            shippingName: group.customer?.name,
            shippingAddress: group.customer?.billingAddress,
            shippingCity: group.customer?.billingCity,
            shippingState: group.customer?.billingState,
            shippingZipCode: group.customer?.billingZipCode,
            shippingCountry: group.customer?.billingCountry,
            items: allItems,
            subtotal: group.totalInvoiceAmount - (group.invoices.reduce((acc, inv) => acc + (inv.taxAmount || 0), 0)),
            taxAmount: group.invoices.reduce((acc, inv) => acc + (inv.taxAmount || 0), 0),
            totalAmount: group.totalInvoiceAmount,
            paidAmount: group.totalPaidAmount,
            balanceAmount: group.balanceAmount,
            notes: `Overall summary for ${group.customer?.name} - includes ${group.invoices.length} invoices.`,
            status: 'Partial'
        };
        setSelectedInvoice(combinedInvoice);
        setViewMode(true);
    };

    const handleSave = async () => {
        try {
            const companyId = GetCompanyId();
            const data = {
                invoiceNumber: invoiceMeta.manualNo || `INV-${Date.now()}`,
                date: invoiceMeta.date,
                dueDate: invoiceMeta.dueDate,
                customerId: parseInt(customerId),
                companyId: parseInt(companyId),
                salesOrderId: selectedOrder ? parseInt(selectedOrder.id) : null,
                deliveryChallanId: selectedChallan ? parseInt(selectedChallan.id) : null,
                notes: notes,
                billingName: billingDetails.name,
                billingAddress: billingDetails.address,
                billingCity: billingDetails.city,
                billingState: billingDetails.state,
                billingZipCode: billingDetails.zipCode,
                billingCountry: billingDetails.country,
                shippingName: shippingDetails.name,
                shippingAddress: shippingDetails.address,
                shippingCity: shippingDetails.city,
                shippingState: shippingDetails.state,
                shippingZipCode: shippingDetails.zipCode,
                shippingCountry: shippingDetails.country,
                overallDiscount: parseFloat(overallDiscount) || 0,
                overallDiscountType: overallDiscountType,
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

            const response = await salesInvoiceService.create(data);
            if (response.data.success) {
                fetchData();
                resetForm();
            }
        } catch (error) {
            console.error('Error saving invoice:', error);
        }
    };

    const handleSelectOrder = (order) => {
        setSelectedOrder(order);
        setCustomerId(order.customerId);
        setBillingDetails({
            name: order.customer?.billingName || order.customer?.name || '',
            address: order.customer?.billingAddress || '',
            city: order.customer?.billingCity || '',
            state: order.customer?.billingState || '',
            zipCode: order.customer?.billingZipCode || '',
            country: order.customer?.billingCountry || ''
        });
        setCustomerShippingAddresses(order.customer?.shippingaddress || []);
        setShippingDetails({
            name: order.customer?.shippingName || order.customer?.name || '',
            address: order.customer?.shippingAddress || order.customer?.billingAddress || '',
            city: order.customer?.shippingCity || order.customer?.billingCity || '',
            state: order.customer?.shippingState || order.customer?.billingState || '',
            zipCode: order.customer?.shippingZipCode || order.customer?.billingZipCode || '',
            country: order.customer?.shippingCountry || order.customer?.billingCountry || ''
        });
        setShippingSameAsBilling(false); // If coming from order, we might want to preserve their specific shipping
        const sourceItems = order.salesorderitem || order.items || [];
        setItems(sourceItems.map(item => ({
            id: Date.now() + Math.random(),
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
        setCreationMode('salesorder');
        setShowSelectionModal(false);
    };

    const handleSelectChallan = (challan) => {
        setSelectedChallan(challan);
        setSelectedOrder(null);
        setCustomerId(challan.customerId);
        setBillingDetails({
            name: challan.customer?.billingName || challan.customer?.name || '',
            address: challan.customer?.billingAddress || '',
            city: challan.customer?.billingCity || '',
            state: challan.customer?.billingState || '',
            zipCode: challan.customer?.billingZipCode || ''
        });
        setShippingDetails({
            name: challan.customer?.shippingName || challan.customer?.name || '',
            address: challan.shippingAddress || challan.customer?.shippingAddress || challan.customer?.billingAddress || '',
            city: challan.shippingCity || challan.customer?.shippingCity || challan.customer?.billingCity || '',
            state: challan.shippingState || challan.customer?.shippingState || challan.customer?.billingState || '',
            zipCode: challan.shippingZipCode || challan.customer?.shippingZipCode || challan.customer?.billingZipCode || '',
            country: challan.shippingCountry || challan.customer?.shippingCountry || challan.customer?.billingCountry || ''
        });
        setCustomerShippingAddresses(challan.customer?.shippingaddress || []);
        setShippingSameAsBilling(false); // Challan usually has specific shipping info

        // Match items with Sales Order to get rates/tax
        const soItems = challan.salesorder?.salesorderitem || [];

        const sourceChallanItems = challan.deliverychallanitem || challan.items || [];
        setItems(sourceChallanItems.map(item => {
            const matchedSOItem = soItems.find(soi => soi.productId === item.productId);
            const rate = matchedSOItem?.rate || 0;
            const tax = matchedSOItem?.taxRate || 0;
            const disc = matchedSOItem?.discount || 0;
            const qty = item.quantity;

            const taxable = (rate * qty) - disc;
            const total = taxable + (taxable * tax / 100);

            return {
                id: Date.now() + Math.random(),
                productId: item.productId || '',
                serviceId: '',
                warehouseId: item.warehouseId || '',
                description: item.description || matchedSOItem?.description || '',
                qty: qty,
                rate: rate,
                tax: tax,
                discount: disc,
                total: total
            };
        }));
        setCreationMode('challan');
        setShowSelectionModal(false);
    };

    const handleDelete = (invoice) => {
        setInvoiceToDelete(invoice);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (invoiceToDelete) {
            try {
                const companyId = GetCompanyId();
                if (invoiceToDelete.type === 'POS_INVOICE') {
                    await posService.deletePOSInvoice(invoiceToDelete.id);
                } else {
                    await salesInvoiceService.delete(invoiceToDelete.id, companyId);
                }
                setInvoices(invoices.filter(inv => !(inv.id === invoiceToDelete.id && inv.type === invoiceToDelete.type)));
                setShowDeleteModal(false);
                setInvoiceToDelete(null);
                if (viewMode) setViewMode(false);
            } catch (error) {
                console.error('Error deleting invoice:', error);
            }
        }
    };



    const handlePrint = () => {
        window.print();
    };

    // --- RENDER FULL PAGE VIEW IF IN VIEW MODE ---
    if (viewMode && selectedInvoice) {
        return (
            <div className="Invoice-invoice-full-page-view">
                <div className="Invoice-view-page-header Invoice-no-print">
                    <button className="Invoice-btn-back" onClick={() => setViewMode(false)}>
                        <ArrowLeft size={18} /> Back to Invoices
                    </button>
                    <div className="Invoice-view-actions">
                        <button className="Invoice-btn-print" onClick={handlePrint}>
                            <Printer size={18} /> Print
                        </button>
                    </div>
                </div>

                <div className="Invoice-view-content-wrapper Invoice-printable-area">
                    <div
                        className={`invoice-preview-container template-${(companyDetails.template || 'Invoice-newyork').toLowerCase().replace(/\s+/g, '').replace('invoice-', '')}`}
                        id="invoice-print-content"
                        style={{ 
                            '--header-bg': companyDetails.color || '#004aad',
                            '--header-text': (() => {
                                const hex = (companyDetails.color || '#004aad').replace('#', '');
                                const r = parseInt(hex.substr(0, 2), 16);
                                const g = parseInt(hex.substr(2, 2), 16);
                                const b = parseInt(hex.substr(4, 2), 16);
                                const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
                                return (yiq >= 150) ? '#1e293b' : '#ffffff';
                            })()
                        }}
                    >
                        <div className="invoice-header-wrapper" style={{ border: 'none', padding: '0', margin: '0' }}>
                            {/* Row 1: Logo and Title */}
                            <div className="invoice-preview-header" style={{ marginBottom: '10px' }}>
                                <div className="invoice-header-left">
                                    {companyDetails.logo && (
                                        <img src={companyDetails.logo} alt="Company Logo" className="invoice-logo-large" style={{ margin: '0' }} />
                                    )}
                                </div>
                                <div className="invoice-header-right">
                                    <div className="invoice-title-large" style={{ color: companyDetails.color, margin: '0' }}>INVOICE</div>
                                </div>
                            </div>

                            {/* Row 2: Company Details and Meta Info */}
                            <div className="invoice-preview-header" style={{ alignItems: 'flex-start' }}>
                                <div className="invoice-header-left">
                                    <div className="invoice-company-details">
                                        <h2 style={{ color: companyDetails.color, margin: '0 0 5px 0', fontSize: '1.6rem', fontWeight: '900' }}>
                                            {(() => {
                                                const name = companyDetails.name || '';
                                                const arabicRegex = /[\u0600-\u06FF]/;
                                                const match = name.match(arabicRegex);
                                                if (match) return name.substring(0, match.index).trim();
                                                return name;
                                            })()}
                                        </h2>
                                        {(() => {
                                            const name = companyDetails.name || '';
                                            const arabicRegex = /[\u0600-\u06FF]/;
                                            const match = name.match(arabicRegex);
                                            if (match) {
                                                return (
                                                    <div style={{ color: companyDetails.color, fontSize: '1.3rem', fontWeight: '700', marginBottom: '8px' }}>
                                                        {name.substring(match.index).trim()}
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                        <p>{companyDetails.address}</p>
                                        <p>{companyDetails.email} | {companyDetails.phone}</p>
                                    </div>
                                </div>
                                <div className="invoice-header-right">
                                    <div className="invoice-meta-info">
                                        <div className="invoice-meta-row">
                                            <span className="invoice-label">Number:</span> <span>#{selectedInvoice?.invoiceNumber || 'N/A'}</span>
                                        </div>
                                        <div className="invoice-meta-row">
                                            <span className="invoice-label">Issue:</span> <span>{selectedInvoice?.date ? new Date(selectedInvoice.date).toLocaleDateString() : 'N/A'}</span>
                                        </div>
                                        <div className="invoice-meta-row">
                                            <span className="invoice-label">Due Date:</span> <span>{selectedInvoice?.dueDate ? new Date(selectedInvoice.dueDate).toLocaleDateString() : 'N/A'}</span>
                                        </div>
                                    </div>
                                    {companyDetails.showQr && selectedInvoice?.id && (
                                        <div className="invoice-qr-box" style={{ marginTop: '1rem' }}>
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${window.location.origin}/view/invoice/${selectedInvoice.id}`)}`}
                                                alt="QR"
                                                className="invoice-qr-code"
                                                style={{ width: '80px', height: '80px', margin: '0' }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="invoice-addresses" style={{ display: 'flex', justifyContent: 'space-between', width: '100% !important', marginTop: '2.5rem', gap: '3rem' }}>
                            <div className="invoice-bill-to" style={{ flex: 1, textAlign: 'left', minWidth: '0' }}>
                                <div className="invoice-section-header">Bill To:</div>
                                <div className="font-bold" style={{ fontSize: '1.2rem', color: '#1e293b' }}>
                                    {(() => {
                                        const name = selectedInvoice?.billingName || selectedInvoice?.customer?.name || 'N/A';
                                        const arabicRegex = /[\u0600-\u06FF]/;
                                        const match = name.match(arabicRegex);
                                        if (match) {
                                            const eng = name.replace(/[\u0600-\u06FF\s]+/g, ' ').trim();
                                            return eng || name;
                                        }
                                        return name;
                                    })()}
                                </div>
                                {(() => {
                                    const name = selectedInvoice?.billingName || selectedInvoice?.customer?.name || '';
                                    const arabicRegex = /[\u0600-\u06FF]/;
                                    const match = name.match(arabicRegex);
                                    const explicitArabic = selectedInvoice?.customer?.nameArabic;
                                    
                                    if (explicitArabic) return <div className="invoice-arabic-name" style={{ fontSize: '1.1rem', marginTop: '2px', color: '#475569', fontWeight: '600' }}>{explicitArabic}</div>;
                                    
                                    if (match) {
                                        const arb = name.match(/[\u0600-\u06FF\s]+/g)?.join('').trim();
                                        if (arb) return <div className="invoice-arabic-name" style={{ fontSize: '1.1rem', marginTop: '2px', color: '#475569', fontWeight: '600' }}>{arb}</div>;
                                    }
                                    return null;
                                })()}
                                <div style={{ marginTop: '8px', color: '#475569', fontWeight: '500', fontSize: '0.95rem', lineHeight: '1.4' }}>
                                    {selectedInvoice?.billingAddress || selectedInvoice?.customer?.billingAddress}
                                </div>
                                <div style={{ color: '#475569', fontWeight: '500', fontSize: '0.95rem' }}>
                                    {[selectedInvoice?.billingCity, selectedInvoice?.billingState, selectedInvoice?.billingZipCode].filter(Boolean).join(', ')}
                                </div>
                            </div>
                            <div className="invoice-ship-to" style={{ flex: 1, textAlign: 'right', minWidth: '0' }}>
                                <div className="invoice-section-header">Ship To:</div>
                                <div className="font-bold" style={{ fontSize: '1.2rem', color: '#1e293b' }}>
                                    {(() => {
                                        const name = selectedInvoice?.shippingName || selectedInvoice?.customer?.name || 'N/A';
                                        const arabicRegex = /[\u0600-\u06FF]/;
                                        const match = name.match(arabicRegex);
                                        if (match) {
                                            const eng = name.replace(/[\u0600-\u06FF\s]+/g, ' ').trim();
                                            return eng || name;
                                        }
                                        return name;
                                    })()}
                                </div>
                                {(() => {
                                    const name = selectedInvoice?.shippingName || selectedInvoice?.customer?.name || '';
                                    const arabicRegex = /[\u0600-\u06FF]/;
                                    const match = name.match(arabicRegex);
                                    const explicitArabic = selectedInvoice?.customer?.nameArabic;
                                    
                                    if (explicitArabic) return <div className="invoice-arabic-name" style={{ fontSize: '1.1rem', marginTop: '2px', color: '#475569', fontWeight: '600' }}>{explicitArabic}</div>;
                                    
                                    if (match) {
                                        const arb = name.match(/[\u0600-\u06FF\s]+/g)?.join('').trim();
                                        if (arb) return <div className="invoice-arabic-name" style={{ fontSize: '1.1rem', marginTop: '2px', color: '#475569', fontWeight: '600' }}>{arb}</div>;
                                    }
                                    return null;
                                })()}
                                <div style={{ marginTop: '8px', color: '#475569', fontWeight: '500', fontSize: '0.95rem', lineHeight: '1.4' }}>
                                    {selectedInvoice?.shippingAddress || selectedInvoice?.shippingAddress || selectedInvoice?.customer?.billingAddress}
                                </div>
                                <div style={{ color: '#475569', fontWeight: '500', fontSize: '0.95rem' }}>
                                    {[selectedInvoice?.shippingCity, selectedInvoice?.shippingState, selectedInvoice?.shippingZipCode, selectedInvoice?.shippingCountry].filter(Boolean).join(', ')}
                                </div>
                            </div>
                        </div>

                        <table className="invoice-table-preview">
                            <thead>
                                <tr>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>ITEM</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>WAREHOUSE</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>QUANTITY</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>RATE</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>AMOUNT PAID</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>TAX (%)</th>
                                    <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>PRICE</th>
                                </tr>
                            </thead>
                            <tbody>
                                {((selectedInvoice?.invoiceitem || selectedInvoice?.posinvoiceitem || selectedInvoice?.items) || []).map((item, idx) => {
                                    const productName = item.product?.name || item.service?.name || item.description || 'Item';
                                    const arabicRegex = /[\u0600-\u06FF]/;
                                    const match = productName.match(arabicRegex);
                                    let englishPart = productName;
                                    let arabicPart = '';
                                    if (match) {
                                        englishPart = productName.substring(0, match.index).trim();
                                        arabicPart = productName.substring(match.index).trim();
                                    }

                                    return (
                                        <tr key={idx}>
                                            <td style={{ width: '35%' }}>
                                                <div className="font-bold" style={{ fontSize: '1rem', color: '#1e293b' }}>{englishPart}</div>
                                                {arabicPart && (
                                                    <div style={{ fontSize: '0.9rem', color: '#475569', marginTop: '2px', fontWeight: '500' }}>
                                                        {arabicPart}
                                                    </div>
                                                )}
                                                {item.description && item.description !== productName && (
                                                    <div className="Invoice-text-xs Invoice-text-slate-500" style={{ marginTop: '4px' }}>{item.description}</div>
                                                )}
                                            </td>
                                            <td>{item.warehouse?.name || (item.warehouseId ? `WH #${item.warehouseId}` : 'Main Warehouse')}</td>
                                            <td>{item.quantity}</td>
                                            <td>{formatCurrency(item.rate)}</td>
                                            <td style={{ color: companyDetails.color, fontWeight: '700' }}>
                                                {(() => {
                                                    const totalAmount = selectedInvoice.totalAmount || 1;
                                                    const paidAmount = item.docPaidAmount !== undefined ? item.docPaidAmount : (selectedInvoice.paidAmount || 0);
                                                    const itemTotal = item.amount || 0;
                                                    const proportionalPaid = (itemTotal / totalAmount) * paidAmount;
                                                    return formatCurrency(proportionalPaid);
                                                })()}
                                            </td>
                                            <td>{item.taxRate}%</td>
                                            <td style={{ textAlign: 'right', fontWeight: '600' }}>{formatCurrency(item.amount)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        <div className="invoice-total-section">
                            <div className="invoice-totals">
                                <div className="invoice-total-row">
                                    <span>Sub Total</span>
                                    <span>{formatCurrency(Object.values(selectedInvoice?.invoiceitem || selectedInvoice?.items || []).reduce((acc, item) => acc + (item.quantity * item.rate), 0))}</span>
                                </div>
                                <div className="invoice-total-row">
                                    <span>Tax</span>
                                    <span>{formatCurrency(selectedInvoice?.taxAmount || 0)}</span>
                                </div>

                                <div className="invoice-final-total">
                                    <span>Total</span>
                                    <span>{formatCurrency(selectedInvoice?.totalAmount || 0)}</span>
                                </div>

                                <>
                                    <div className="invoice-total-row" style={{ marginTop: '0.8rem', borderTop: '1px solid #edf2f7', paddingTop: '0.8rem' }}>
                                        <span style={{ fontWeight: '600' }}>Amount Paid</span>
                                        <span style={{ fontWeight: '700', color: '#10b981' }}>{formatCurrency(selectedInvoice?.paidAmount || 0)}</span>
                                    </div>
                                    <div className="invoice-total-row">
                                        <span style={{ fontWeight: '600' }}>Balance Due</span>
                                        <span style={{ fontWeight: '700', color: '#ef4444' }}>{formatCurrency(selectedInvoice?.balanceAmount || 0)}</span>
                                    </div>
                                </>
                            </div>
                        </div>

                        {/* Notes Section */}
                        {companyDetails.notes && (
                            <div style={{ marginTop: '2rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                                <h3 className="invoice-section-header">Notes</h3>
                                <p style={{ color: '#64748b', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{companyDetails.notes}</p>
                            </div>
                        )}
                    </div>
                </div>


            </div>
        );
    }

    // --- DEFAULT RENDER (LIST) ---
    return (
        <div className="Invoice-invoice-page">
            <div className="Invoice-page-header">
                <div>
                    <h1 className="Invoice-page-title">Invoices</h1>
                    <p className="Invoice-page-subtitle">Manage billing and payments</p>
                </div>
                {hasPermission('create sales invoice') && (
                    <button className="Invoice-btn-add" onClick={handleAddNew}>
                        <Plus size={18} className="mr-2" /> CREATE INVOICE
                    </button>
                )}
            </div>

            <div className="Invoice-filters-card mb-4">
                <div className="Invoice-filters-grid">
                    <div className="Invoice-filter-group search">
                        <label>Search</label>
                        <div className="Invoice-search-inner">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder="Invoice #, Customer..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="Invoice-filter-group date">
                        <label>From Date</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="Invoice-filter-group date">
                        <label>To Date</label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <div className="Invoice-filter-group actions">
                        <button className="Invoice-btn-reset" onClick={() => { setSearchTerm(''); setStartDate(''); setEndDate(''); }}>
                            Clear Filters
                        </button>
                    </div>
                </div>
            </div>

            <div className="Invoice-process-tracker-card">
                <div className="Invoice-tracker-wrapper">
                    {salesProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`Invoice-tracker-step ${step.status}`}>
                                <div className="Invoice-step-icon-wrapper">
                                    <step.icon size={20} />
                                    {step.status === 'completed' && <CheckCircle2 className="Invoice-status-badge" size={14} />}
                                    {step.status === 'active' && <Clock className="Invoice-status-badge" size={14} />}
                                </div>
                                <span className="Invoice-step-label">{step.label}</span>
                            </div>
                            {index < salesProcess.length - 1 && (
                                <div className={`Invoice-tracker-divider ${salesProcess[index + 1].status !== 'pending' ? 'Invoice-active' : ''}`}>
                                    <ArrowRight size={16} />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div className="Invoice-table-card mt-6">
                <div className="Invoice-table-container">
                    <table className="Invoice-invoice-table">
                        <thead>
                            <tr>
                                <th>INVOICE</th>
                                <th>CUSTOMER</th>
                                <th>ISSUE DATE</th>
                                <th>DUE DATE</th>
                                <th>AMOUNT DUE</th>
                                <th>STATUS</th>
                                <th className="text-right">ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                // Grouping Logic (Now by Customer)
                                const groupedMap = {};

                                invoices.filter(inv => {
                                    const matchesSearch = (inv.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                        inv.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                        inv.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                        inv.totalAmount?.toString().includes(searchTerm));
                                    const invoiceDate = new Date(inv.date).setHours(0, 0, 0, 0);
                                    const matchStart = startDate ? invoiceDate >= new Date(startDate).setHours(0, 0, 0, 0) : true;
                                    const matchEnd = endDate ? invoiceDate <= new Date(endDate).setHours(0, 0, 0, 0) : true;
                                    return matchesSearch && matchStart && matchEnd;
                                }).forEach(inv => {
                                    const key = inv.customerId ? `CUST-${inv.customerId}` : `WALKIN-${inv.type || 'NONE'}`;
                                    if (!groupedMap[key]) {
                                        groupedMap[key] = {
                                            id: key,
                                            isGroup: true,
                                            invoices: [],
                                            returns: [],
                                            totalInvoiceAmount: 0,
                                            totalReturnAmount: 0,
                                            balanceAmount: 0,
                                            totalPaidAmount: 0,
                                            customer: inv.customer || { name: 'Walk-in Customer' },
                                            earliestDate: inv.date,
                                            latestDueDate: inv.dueDate,
                                            isSingle: false
                                        };
                                    }
                                    groupedMap[key].invoices.push(inv);
                                    groupedMap[key].totalInvoiceAmount += inv.totalAmount;
                                    groupedMap[key].balanceAmount += (inv.balanceAmount || 0);
                                    const effectivePaid = inv.paidAmount !== undefined ? inv.paidAmount : (inv.totalAmount - (inv.balanceAmount || 0));
                                    groupedMap[key].totalPaidAmount += effectivePaid;

                                    if (inv.salesreturn) {
                                        inv.salesreturn.forEach(ret => {
                                            groupedMap[key].returns.push(ret);
                                            groupedMap[key].totalReturnAmount += ret.totalAmount || 0;
                                        });
                                    }

                                    if (new Date(inv.date) < new Date(groupedMap[key].earliestDate)) groupedMap[key].earliestDate = inv.date;
                                    if (inv.dueDate && new Date(inv.dueDate) > new Date(groupedMap[key].latestDueDate)) groupedMap[key].latestDueDate = inv.dueDate;
                                });

                                return Object.values(groupedMap).map(group => (
                                    <React.Fragment key={group.id}>
                                        <tr className="Invoice-group-row">
                                            <td className="px-4 py-3">
                                                <div className="Invoice-flex Invoice-items-center Invoice-gap-2">
                                                    <button
                                                        className={`Invoice-toggle-btn ${expandedGroups[group.id] ? 'expanded' : ''}`}
                                                        onClick={(e) => { e.stopPropagation(); toggleGroup(group.id); }}
                                                    >
                                                        <ChevronDown size={14} />
                                                    </button>
                                                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                                                        <span className="font-bold text-blue-600">
                                                            {group.customer?.name}
                                                        </span>
                                                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '500', background: '#f1f5f9', padding: '2px 8px', borderRadius: '12px' }}>
                                                            ({group.invoices.length} Total Records)
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{group.customer?.name}</td>
                                            <td>{new Date(group.earliestDate).toLocaleDateString()}</td>
                                            <td> {group.latestDueDate ? new Date(group.latestDueDate).toLocaleDateString() : 'N/A'}</td>
                                            <td className="font-bold">
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                    <span>{formatCurrency(group.balanceAmount)}</span>
                                                    {group.totalReturnAmount > 0 && (
                                                        <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                                            Return Impact: -{formatCurrency(group.totalReturnAmount)}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`Invoice-invoice-status-pill ${getStatusClass(group.isGroup ? (group.balanceAmount === 0 ? 'Paid' : 'Linked Invoices') : group.invoices[0].status)}`}>
                                                    {group.isSingle ? group.invoices[0].status : (group.balanceAmount === 0 ? 'Fully Paid' : 'Combined View')}
                                                </span>
                                            </td>
                                             <td className="text-right">
                                                <div className="Invoice-invoice-action-buttons">
                                                    {!group.isSingle ? (
                                                        <button 
                                                            className="Invoice-btn-combined-view" 
                                                            onClick={() => handleCombinedView(group)}
                                                            style={{ 
                                                                background: '#f59e0b', 
                                                                color: 'white', 
                                                                padding: '6px 16px', 
                                                                borderRadius: '6px', 
                                                                fontSize: '0.75rem', 
                                                                fontWeight: '700',
                                                                border: 'none',
                                                                cursor: 'pointer',
                                                                boxShadow: '0 4px 6px -1px rgba(245, 158, 11, 0.3)'
                                                            }}
                                                        >
                                                            Combined View
                                                        </button>
                                                    ) : (
                                                        <button className="Invoice-invoice-action-btn Invoice-view" onClick={() => handleView(group.invoices[0])}><Eye size={16} /></button>
                                                    )}
                                                    {group.isSingle && (
                                                        <>
                                                            {hasPermission('edit sales invoice') && (
                                                                <button className="Invoice-invoice-action-btn Invoice-edit" onClick={() => handleEdit(group.invoices[0])}><Pencil size={16} /></button>
                                                            )}
                                                            {hasPermission('delete sales invoice') && (
                                                                <button className="Invoice-invoice-action-btn Invoice-delete" onClick={() => handleDelete(group.invoices[0])}><Trash2 size={16} /></button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>

                                        {/* EXPANDED CONTENT */}
                                        {group.isGroup && expandedGroups[group.id] && (
                                            <tr>
                                                <td colSpan="8" className="Invoice-expanded-cell">
                                                    <div className="Invoice-expanded-content">

                                                        {/* SUB-TABLE */}
                                                        <div className="Invoice-sub-table-wrapper">
                                                            <table className="Invoice-sub-table-dropdown">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Type</th>
                                                                        <th>Doc #</th>
                                                                        <th>Date</th>
                                                                        <th>Total</th>
                                                                        <th>Due</th>
                                                                        <th>Status</th>
                                                                        <th className="text-right">Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {group.invoices.map(si => (
                                                                        <tr key={`si-${si.id}-${si.type}`}>
                                                                            <td>
                                                                                <span style={{ 
                                                                                    fontSize: '10px', 
                                                                                    padding: '2px 8px', 
                                                                                    borderRadius: '4px', 
                                                                                    background: si.type === 'POS_INVOICE' ? '#f0fdf4' : '#eff6ff', 
                                                                                    color: si.type === 'POS_INVOICE' ? '#16a34a' : '#2563eb',
                                                                                    fontWeight: '800',
                                                                                    border: `1px solid ${si.type === 'POS_INVOICE' ? '#bbf7d0' : '#bfdbfe'}`
                                                                                }}>
                                                                                    {si.type === 'POS_INVOICE' ? 'POS' : 'INVOICE'}
                                                                                </span>
                                                                            </td>
                                                                            <td className="font-bold">{si.invoiceNumber}</td>
                                                                            <td>{new Date(si.date).toLocaleDateString()}</td>
                                                                            <td>{formatCurrency(si.totalAmount)}</td>
                                                                            <td className="font-bold">{formatCurrency(si.balanceAmount)}</td>
                                                                            <td><span className={`Invoice-invoice-status-pill ${getStatusClass(si.status)}`}>{si.status}</span></td>
                                                                            <td className="text-right">
                                                                                <div className="Invoice-invoice-action-buttons">
                                                                                    <button className="Invoice-invoice-action-btn Invoice-view" onClick={() => handleView(si)}><Eye size={14} /></button>
                                                                                    {si.type !== 'POS_INVOICE' && (
                                                                                        <>
                                                                                            {hasPermission('edit sales invoice') && (
                                                                                                <button className="Invoice-invoice-action-btn Invoice-edit" onClick={() => handleEdit(si)}><Pencil size={14} /></button>
                                                                                            )}
                                                                                            {hasPermission('delete sales invoice') && (
                                                                                                <button className="Invoice-invoice-action-btn Invoice-delete" onClick={() => handleDelete(si)}><Trash2 size={14} /></button>
                                                                                            )}
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                    {group.returns.map(sr => (
                                                                        <tr key={`sr-${sr.id}`} style={{ background: '#fff1f2' }}>
                                                                            <td className="font-bold text-red-500">RETURN</td>
                                                                            <td className="font-bold">{sr.returnNumber}</td>
                                                                            <td>{new Date(sr.date).toLocaleDateString()}</td>
                                                                            <td className="text-red-600 font-bold">-{formatCurrency(sr.totalAmount)}</td>
                                                                            <td>-</td>
                                                                            <td><span className="Invoice-invoice-status-pill" style={{ background: '#ef4444' }}>Credited</span></td>
                                                                            <td className="text-right">
                                                                                <button className="Invoice-invoice-action-btn Invoice-view" onClick={() => handleView(sr)}><Eye size={14} /></button>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ));
                            })()}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Premium Create Modal */}
            {showAddModal && (
                <div className="Invoice-modal-overlay">
                    <div className="Invoice-modal-content Invoice-invoice-form-modal">
                        <div className="Invoice-modal-header-simple">
                            <h2 className="text-xl font-bold text-gray-800">{editingId ? 'Edit Invoice' : 'New Invoice'}</h2>
                            <button className="Invoice-close-btn-simple" onClick={() => { setShowAddModal(false); resetForm(); setEditingId(null); }}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="Invoice-modal-body-scrollable">
                            {/* ... (Existing Create Modal Content) ... */}
                            {/* Top Section */}
                            <div className="Invoice-form-section-grid">
                                <div className="Invoice-company-section">
                                    <div className="Invoice-logo-upload-box">
                                        {companyDetails.logo ? (
                                            <img src={companyDetails.logo} alt="Company Logo" style={{ maxWidth: '100%', maxHeight: '50px', objectFit: 'contain' }} />
                                        ) : (
                                            <h1 className="Invoice-company-logo-text">BOOK</h1>
                                        )}
                                    </div>
                                    <div className="Invoice-company-inputs">
                                        <input type="text" className="Invoice-full-width-input Invoice-user-editable"
                                            value={companyDetails.name} onChange={(e) => setCompanyDetails({ ...companyDetails, name: e.target.value })} />
                                        <input type="text" className="Invoice-full-width-input Invoice-user-editable"
                                            value={companyDetails.address} onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })} />
                                        <input type="text" className="Invoice-full-width-input Invoice-user-editable"
                                            value={companyDetails.email} onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })} />
                                        <input type="text" className="Invoice-full-width-input Invoice-user-editable"
                                            value={companyDetails.phone} onChange={(e) => setCompanyDetails({ ...companyDetails, phone: e.target.value })} />
                                    </div>
                                </div>
                                <div className="Invoice-meta-section">
                                    <div className="Invoice-meta-row">
                                        <label>Invoice No.</label>
                                        <input type="text"
                                            value={invoiceMeta.manualNo}
                                            onChange={(e) => setInvoiceMeta({ ...invoiceMeta, manualNo: e.target.value })}
                                            placeholder="Auto-Generated"
                                            className="Invoice-meta-input" />
                                    </div>
                                    <div className="Invoice-meta-row">
                                        <label>Date</label>
                                        <input type="date"
                                            value={invoiceMeta.date} onChange={(e) => setInvoiceMeta({ ...invoiceMeta, date: e.target.value })}
                                            className="Invoice-meta-input" />
                                    </div>
                                    <div className="Invoice-meta-row">
                                        <label>Due Date</label>
                                        <input type="date"
                                            value={invoiceMeta.dueDate} onChange={(e) => setInvoiceMeta({ ...invoiceMeta, dueDate: e.target.value })}
                                            className="Invoice-meta-input" />
                                    </div>
                                    <div className="Invoice-status-indicator" style={{ color: '#ef4444', borderColor: '#ef4444' }}>
                                        UNPAID
                                    </div>
                                </div>
                            </div>
                            <hr className="Invoice-divider" />
                            {/* Customer & Address Section */}
                            <div className="Invoice-customer-address-section">
                                <div className="Invoice-customer-select-row">
                                    <label className="Invoice-form-label-sm font-bold">Bill To Customer</label>
                                    <select className="Invoice-form-select-large" value={customerId} onChange={async (e) => {
                                        const id = e.target.value;
                                        setCustomerId(id);
                                        if (!id) {
                                            setCustomerShippingAddresses([]);
                                            return;
                                        }

                                        try {
                                            const companyId = GetCompanyId();
                                            const response = await customerService.getById(id, companyId);
                                            if (response.data.success) {
                                                const c = response.data.data;

                                                // Create a list of shipping addresses, starting with the primary one if it exists
                                                const addresses = [];
                                                if (c.shippingAddress) {
                                                    addresses.push({
                                                        id: -1, // Special ID for primary
                                                        name: c.shippingName || "Primary Address",
                                                        address: c.shippingAddress,
                                                        city: c.shippingCity,
                                                        state: c.shippingState,
                                                        country: c.shippingCountry,
                                                        zipCode: c.shippingZipCode
                                                    });
                                                }
                                                // Add alternate addresses from the database
                                                if (c.shippingaddress && Array.isArray(c.shippingaddress)) {
                                                    addresses.push(...c.shippingaddress);
                                                }

                                                setCustomerShippingAddresses(addresses);
                                                setBillingDetails({
                                                    name: c.billingName || c.name || '',
                                                    address: c.billingAddress || '',
                                                    city: c.billingCity || '',
                                                    state: c.billingState || '',
                                                    zipCode: c.billingZipCode || '',
                                                    country: c.billingCountry || ''
                                                });
                                                if (shippingSameAsBilling) {
                                                    setShippingDetails({
                                                        name: c.shippingName || c.name || '',
                                                        address: c.shippingAddress || c.billingAddress || '',
                                                        city: c.shippingCity || c.billingCity || '',
                                                        state: c.shippingState || c.billingState || '',
                                                        zipCode: c.shippingZipCode || c.billingZipCode || '',
                                                        country: c.shippingCountry || c.billingCountry || ''
                                                    });
                                                }
                                            }
                                        } catch (error) {
                                            console.error("Error fetching customer addresses", error);
                                        }
                                    }}>
                                        <option value="">Select Customer...</option>
                                        {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>

                                <div className="Invoice-addresses-grid mt-4">
                                    <div className="Invoice-address-col">
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="Invoice-section-label-sm font-bold uppercase text-xs text-gray-500">Billing Address</label>
                                        </div>
                                        <div className="Invoice-address-inputs">
                                            <input type="text" placeholder="Billing Name" className="Invoice-addr-input mb-1"
                                                value={billingDetails.name} onChange={(e) => setBillingDetails({ ...billingDetails, name: e.target.value })} />
                                            <textarea placeholder="Billing Address" className="Invoice-addr-area mb-1"
                                                value={billingDetails.address} onChange={(e) => setBillingDetails({ ...billingDetails, address: e.target.value })} />
                                            <div className="Invoice-addr-row">
                                                <input type="text" placeholder="City" className="Invoice-addr-input"
                                                    value={billingDetails.city} onChange={(e) => setBillingDetails({ ...billingDetails, city: e.target.value })} />
                                                <input type="text" placeholder="State" className="Invoice-addr-input"
                                                    value={billingDetails.state} onChange={(e) => setBillingDetails({ ...billingDetails, state: e.target.value })} />
                                                <input type="text" placeholder="Zip" className="Invoice-addr-input"
                                                    value={billingDetails.zipCode} onChange={(e) => setBillingDetails({ ...billingDetails, zipCode: e.target.value })} />
                                                <input type="text" placeholder="Country" className="Invoice-addr-input"
                                                    value={billingDetails.country} onChange={(e) => setBillingDetails({ ...billingDetails, country: e.target.value })} />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="Invoice-address-col">
                                        <div className="flex justify-between items-center gap-4 mb-2">
                                            <div className="flex items-center gap-3">
                                                <label className="Invoice-section-label-sm font-bold uppercase text-xs text-gray-500">SHIP TO</label>
                                                {!shippingSameAsBilling && customerShippingAddresses.length > 0 && (
                                                    <select
                                                        className="text-[10px] border rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                        style={{ maxWidth: '180px' }}
                                                        onChange={(e) => {
                                                            const addrId = e.target.value;
                                                            if (!addrId) return;
                                                            const addr = customerShippingAddresses.find(a => a.id === parseInt(addrId));
                                                            if (addr) {
                                                                setShippingDetails({
                                                                    name: addr.name || '',
                                                                    address: addr.address || '',
                                                                    city: addr.city || '',
                                                                    state: addr.state || '',
                                                                    zipCode: addr.zipCode || '',
                                                                    country: addr.country || ''
                                                                });
                                                            }
                                                        }}
                                                    >
                                                        <option value="">Choose Address...</option>
                                                        {customerShippingAddresses.map(addr => (
                                                            <option key={addr.id} value={addr.id}>
                                                                {addr.name} {addr.city ? `- ${addr.city}` : ''}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}
                                            </div>
                                            <div className="flex flex-col items-end gap-2 pr-2">
                                                <label className="flex items-center gap-2 text-xs cursor-pointer">
                                                    <input type="checkbox" checked={shippingSameAsBilling} onChange={(e) => {
                                                        const checked = e.target.checked;
                                                        setShippingSameAsBilling(checked);
                                                        if (checked) {
                                                            setShippingDetails({ ...billingDetails });
                                                        }
                                                    }} />
                                                    Same as billing
                                                </label>
                                            </div>
                                        </div>

                                        <div className="Invoice-address-inputs">
                                            <input type="text" placeholder="Shipping Name" className="Invoice-addr-input mb-1"
                                                disabled={shippingSameAsBilling}
                                                value={shippingDetails.name} onChange={(e) => setShippingDetails({ ...shippingDetails, name: e.target.value })} />
                                            <textarea placeholder="Shipping Address" className="Invoice-addr-area mb-1"
                                                disabled={shippingSameAsBilling}
                                                value={shippingDetails.address} onChange={(e) => setShippingDetails({ ...shippingDetails, address: e.target.value })} />
                                            <div className="Invoice-addr-row">
                                                <input type="text" placeholder="City" className="Invoice-addr-input"
                                                    disabled={shippingSameAsBilling}
                                                    value={shippingDetails.city} onChange={(e) => setShippingDetails({ ...shippingDetails, city: e.target.value })} />
                                                <input type="text" placeholder="State" className="Invoice-addr-input"
                                                    disabled={shippingSameAsBilling}
                                                    value={shippingDetails.state} onChange={(e) => setShippingDetails({ ...shippingDetails, state: e.target.value })} />
                                                <input type="text" placeholder="Zip" className="Invoice-addr-input"
                                                    disabled={shippingSameAsBilling}
                                                    value={shippingDetails.zipCode} onChange={(e) => setShippingDetails({ ...shippingDetails, zipCode: e.target.value })} />
                                                <input type="text" placeholder="Country" className="Invoice-addr-input"
                                                    disabled={shippingSameAsBilling}
                                                    value={shippingDetails.country} onChange={(e) => setShippingDetails({ ...shippingDetails, country: e.target.value })} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            {/* Items Table */}
                            <div className="Invoice-items-section-new">
                                <button className="Invoice-btn-add-row" onClick={addItem}>
                                    <Plus size={14} /> Add Line Item
                                </button>
                                <div className="Invoice-table-responsive">
                                    <table className="Invoice-new-items-table">
                                        <thead>
                                            <tr>
                                                <th style={{ width: '25%' }}>ITEM DETAIL</th>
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
                                                        <select className="Invoice-full-width-input"
                                                            value={item.productId ? `p-${item.productId}` : item.serviceId ? `s-${item.serviceId}` : ''}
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
                                                        <select className="Invoice-full-width-input" value={item.warehouseId} onChange={(e) => updateItem(item.id, 'warehouseId', e.target.value)}>
                                                            <option value="">Select Warehouse...</option>
                                                            {allWarehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                                        </select>
                                                    </td>
                                                    <td>
                                                        <input type="number" className="Invoice-qty-input" value={item.qty}
                                                            onChange={(e) => updateItem(item.id, 'qty', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="Invoice-rate-input" value={item.rate}
                                                            onChange={(e) => updateItem(item.id, 'rate', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="Invoice-tax-input" value={item.tax}
                                                            onChange={(e) => updateItem(item.id, 'tax', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input type="number" className="Invoice-discount-input" value={item.discount}
                                                            onChange={(e) => updateItem(item.id, 'discount', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input type="text" className="Invoice-amount-input Invoice-disabled" value={formatCurrency(item.total || 0)} readOnly />
                                                    </td>
                                                    <td className="text-center">
                                                        <button className="Invoice-btn-delete-row" onClick={() => removeItem(item.id)}>
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            {/* Totals Section */}
                            <div className="Invoice-totals-layout">
                                <div className="Invoice-totals-spacer"></div>
                                <div className="Invoice-totals-box">
                                    <div className="Invoice-t-row">
                                        <span>Sub Total:</span>
                                        <span>{formatCurrency(totals.subTotal)}</span>
                                    </div>
                                    <div className="Invoice-t-row">
                                        <span>Discount:</span>
                                        <span className="Invoice-text-red-500">-{formatCurrency(totals.discount)}</span>
                                    </div>
                                    <div className="Invoice-t-row">
                                        <span>Tax Total:</span>
                                        <span>{formatCurrency(totals.tax)}</span>
                                    </div>
                                    <div className="Invoice-t-row" style={{ alignItems: 'center' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Overall Discount:</span>
                                            <div className="Invoice-discount-input-group">
                                                <input
                                                    type="number"
                                                    className="Invoice-discount-number-input"
                                                    value={overallDiscount}
                                                    onChange={(e) => setOverallDiscount(e.target.value)}
                                                />
                                                <select
                                                    className="Invoice-discount-type-select"
                                                    value={overallDiscountType}
                                                    onChange={(e) => setOverallDiscountType(e.target.value)}
                                                >
                                                    <option value="percentage">%</option>
                                                    <option value="fixed">Amt</option>
                                                </select>
                                            </div>
                                        </div>
                                        <span className="Invoice-text-red-500">-{formatCurrency(totals.ovDiscountAmt)}</span>
                                    </div>
                                    <div className="Invoice-t-row Invoice-total" style={{ borderTop: '2px solid #ddd', marginTop: '5px' }}>
                                        <span>Grand Total:</span>
                                        <span>{formatCurrency(totals.finalTotal)}</span>
                                    </div>
                                </div>
                            </div>
                            {/* Footer Grid */}
                            <div className="Invoice-form-footer-grid">
                                <div className="Invoice-bank-terms-col">
                                    <label className="Invoice-section-label">Bank Details</label>
                                    <div className="Invoice-bank-details-box">
                                        <input type="text" className="Invoice-bank-input" placeholder="Bank Name" value={bankDetails.bankName} onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })} />
                                        <input type="text" className="Invoice-bank-input" placeholder="Account No" value={bankDetails.accNo} onChange={(e) => setBankDetails({ ...bankDetails, accNo: e.target.value })} />
                                        <input type="text" className="Invoice-bank-input" placeholder="Account Holder" value={bankDetails.holderName} onChange={(e) => setBankDetails({ ...bankDetails, holderName: e.target.value })} />
                                        <input type="text" className="Invoice-bank-input" placeholder="IFSC / Swift" value={bankDetails.ifsc} onChange={(e) => setBankDetails({ ...bankDetails, ifsc: e.target.value })} />
                                    </div>
                                    <div className="mt-4">
                                        <label className="Invoice-section-label">Attachments</label>
                                        <div className="Invoice-attachments-row">
                                            <button className="Invoice-btn-upload-small">
                                                <span className="Invoice-icon">📷</span> Photos
                                            </button>
                                            <button className="Invoice-btn-upload-small">
                                                <span className="Invoice-icon">📎</span> Files
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="Invoice-notes-col">
                                    <label className="Invoice-section-label">Notes</label>
                                    <textarea className="Invoice-notes-area" value={notes} onChange={(e) => setNotes(e.target.value)}></textarea>
                                </div>
                            </div>
                            <div className="Invoice-terms-section mt-4">
                                <label className="Invoice-section-label">Terms & Conditions</label>
                                <textarea className="Invoice-terms-area" value={terms} onChange={(e) => setTerms(e.target.value)} />
                            </div>
                        </div>
                        <div className="Invoice-modal-footer-simple">
                            <button className="Invoice-btn-plain" onClick={() => { setShowAddModal(false); resetForm(); setEditingId(null); }}>Cancel</button>
                            <button className="Invoice-btn-primary-green" onClick={editingId ? handleUpdate : handleSave}>
                                {editingId ? 'Update Invoice' : 'Generate Invoice'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Selection Modal */}
            {showSelectionModal && (
                <div className="Invoice-modal-overlay">
                    <div className="Invoice-modal-content Invoice-selection-modal-small">
                        <div className="Invoice-modal-header-simple">
                            <h2 className="text-xl font-bold">Select Invoice Source</h2>
                            <button className="Invoice-close-btn-simple" onClick={() => setShowSelectionModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="Invoice-selection-grid-p">
                            <button className="Invoice-sel-btn-p" onClick={() => { setCreationMode('direct'); setShowSelectionModal(false); setShowAddModal(true); }}>
                                <div className="Invoice-sel-icon-p"><FileText /></div>
                                <div className="Invoice-sel-text-p">
                                    <strong>Direct Invoice</strong>
                                    <span>Create manually without link</span>
                                </div>
                            </button>
                            <button className="Invoice-sel-btn-p" onClick={() => setCreationMode('select_so')}>
                                <div className="Invoice-sel-icon-p"><ShoppingCart /></div>
                                <div className="Invoice-sel-text-p">
                                    <strong>From Sales Order</strong>
                                    <span>Fetch data from existing order</span>
                                </div>
                            </button>
                            <button className="Invoice-sel-btn-p" onClick={() => setCreationMode('select_dc')}>
                                <div className="Invoice-sel-icon-p"><Truck /></div>
                                <div className="Invoice-sel-text-p">
                                    <strong>From Delivery Challan</strong>
                                    <span>Fetch data from delivery note</span>
                                </div>
                            </button>
                        </div>

                        {creationMode === 'select_so' && (
                            <div className="Invoice-source-list-container">
                                <h3 className="Invoice-section-title-s">Pick a Sales Order</h3>
                                <div className="Invoice-source-search-box flex gap-3 mb-4">
                                    <div className="Invoice-form-group-mini" style={{ flex: 1 }}>
                                        <select
                                            className="Invoice-full-width-input"
                                            value={invoiceFilterCustomerId}
                                            onChange={(e) => setInvoiceFilterCustomerId(e.target.value)}
                                        >
                                            <option value="">Select Customer First...</option>
                                            {customers.map(c => {
                                                const orderCount = activeOrders.filter(o => o.customerId === c.id).length;
                                                return (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name} ({orderCount} Orders)
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    </div>
                                    <div className="Invoice-source-search-inner" style={{ flex: 1 }}>
                                        <Search size={16} />
                                        <input
                                            type="text"
                                            placeholder="Search Sales Order #..."
                                            value={sourceSearchTerm}
                                            onChange={(e) => setSourceSearchTerm(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="Invoice-source-items-list">
                                    {activeOrders.filter(order => {
                                        const matchesSearch = order.orderNumber?.toLowerCase().includes(sourceSearchTerm.toLowerCase()) ||
                                            order.customer?.name?.toLowerCase().includes(sourceSearchTerm.toLowerCase());
                                        const matchesCustomer = !invoiceFilterCustomerId || order.customerId === parseInt(invoiceFilterCustomerId);
                                        return matchesSearch && matchesCustomer;
                                    }).map(order => (
                                        <div key={order.id} className="Invoice-source-item-row" onClick={() => { handleSelectOrder(order); setShowAddModal(true); setSourceSearchTerm(''); }}>
                                            <div className="Invoice-source-info">
                                                <span className="Invoice-source-id">{order.orderNumber}</span>
                                                <span className="Invoice-source-cust">{order.customer?.name}</span>
                                            </div>
                                            <div className="Invoice-source-meta">
                                                <span>{new Date(order.date).toLocaleDateString()}</span>
                                                <ArrowRight size={14} />
                                            </div>
                                        </div>
                                    ))}
                                    {activeOrders.filter(order =>
                                        order.orderNumber?.toLowerCase().includes(sourceSearchTerm.toLowerCase()) ||
                                        order.customer?.name?.toLowerCase().includes(sourceSearchTerm.toLowerCase())
                                    ).length === 0 && <div className="Invoice-no-source-found">No orders found</div>}
                                </div>
                                <button className="Invoice-btn-back-sel" onClick={() => { setCreationMode('direct'); setSourceSearchTerm(''); }}>Back</button>
                            </div>
                        )}

                        {creationMode === 'select_dc' && (
                            <div className="Invoice-source-list-container">
                                <h3 className="Invoice-section-title-s">Pick a Delivery Challan</h3>
                                <div className="Invoice-source-search-box flex gap-3 mb-4">
                                    <div className="Invoice-form-group-mini" style={{ flex: 1 }}>
                                        <select
                                            className="Invoice-full-width-input"
                                            value={invoiceFilterCustomerId}
                                            onChange={(e) => setInvoiceFilterCustomerId(e.target.value)}
                                        >
                                            <option value="">Select Customer First...</option>
                                            {customers.map(c => {
                                                const dcCount = activeChallans.filter(dc => dc.customerId === c.id).length;
                                                return (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name} ({dcCount} Challans)
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    </div>
                                    <div className="Invoice-source-search-inner" style={{ flex: 1 }}>
                                        <Search size={16} />
                                        <input
                                            type="text"
                                            placeholder="Search Challan #..."
                                            value={sourceSearchTerm}
                                            onChange={(e) => setSourceSearchTerm(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="Invoice-source-items-list">
                                    {activeChallans.filter(dc => {
                                        const matchesSearch = dc.challanNumber?.toLowerCase().includes(sourceSearchTerm.toLowerCase()) ||
                                            dc.customer?.name?.toLowerCase().includes(sourceSearchTerm.toLowerCase());
                                        const matchesCustomer = !invoiceFilterCustomerId || dc.customerId === parseInt(invoiceFilterCustomerId);
                                        return matchesSearch && matchesCustomer;
                                    }).map(dc => (
                                        <div key={dc.id} className="Invoice-source-item-row" onClick={() => { handleSelectChallan(dc); setShowAddModal(true); setSourceSearchTerm(''); }}>
                                            <div className="Invoice-source-info">
                                                <span className="Invoice-source-id">{dc.challanNumber}</span>
                                                <span className="Invoice-source-cust">{dc.customer?.name}</span>
                                            </div>
                                            <div className="Invoice-source-meta">
                                                <span>{new Date(dc.date).toLocaleDateString()}</span>
                                                <ArrowRight size={14} />
                                            </div>
                                        </div>
                                    ))}
                                    {activeChallans.filter(dc =>
                                        dc.challanNumber?.toLowerCase().includes(sourceSearchTerm.toLowerCase()) ||
                                        dc.customer?.name?.toLowerCase().includes(sourceSearchTerm.toLowerCase())
                                    ).length === 0 && <div className="Invoice-no-source-found">No challans found</div>}
                                </div>
                                <button className="Invoice-btn-back-sel" onClick={() => { setCreationMode('direct'); setSourceSearchTerm(''); }}>Back</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showDeleteModal && (
                <div className="InvDelete-modal-overlay">
                    <div className="InvDelete-modal-content">
                        <div className="InvDelete-modal-header">
                            <h2>Delete Invoice</h2>
                            <button className="InvDelete-close-btn" onClick={() => setShowDeleteModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="InvDelete-modal-body">
                            <div className="InvDelete-icon-box">
                                <AlertTriangle size={32} />
                            </div>
                            <h3 className="InvDelete-title">Are you sure?</h3>
                            <p className="InvDelete-desc">You are about to permanently delete invoice</p>
                            <div className="InvDelete-invoice-no">#{invoiceToDelete?.invoiceNumber}</div>
                            <p className="InvDelete-desc" style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>
                                This action cannot be undone and will affect your ledger balances.
                            </p>
                        </div>
                        <div className="InvDelete-modal-footer">
                            <button className="InvDelete-btn-cancel" onClick={() => setShowDeleteModal(false)}>
                                Cancel
                            </button>
                            <button className="InvDelete-btn-confirm" onClick={confirmDelete}>
                                Delete Permanently
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Invoice;