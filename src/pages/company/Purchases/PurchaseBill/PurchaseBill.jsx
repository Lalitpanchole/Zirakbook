import React, { useState, useEffect, useContext, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CompanyContext } from '../../../../context/CompanyContext';
import { AuthContext } from '../../../../context/AuthContext';
import {
    Search, Plus, Pencil, Trash2, X, ChevronDown,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Eye, Printer, FilePlus, Check, ArrowLeft
} from 'lucide-react';

import toast from 'react-hot-toast';
import '../Purchase.css';
import './PurchaseBill.css';
import './PurchaseBillInvoiceView.css';
import '../../Sales/Invoice/Invoice.css'; // Global template styles
import purchaseBillService from '../../../../services/purchaseBillService';
import vendorService from '../../../../services/vendorService';
import productService from '../../../../api/productService';
import warehouseService from '../../../../api/warehouseService';
import purchaseOrderService from '../../../../services/purchaseOrderService';
import goodsReceiptNoteService from '../../../../services/goodsReceiptNoteService';
import companyService from '../../../../api/companyService';
import GetCompanyId from '../../../../api/GetCompanyId';

const PurchaseBill = () => {
    const { formatCurrency } = useContext(CompanyContext);
    const { hasPermission } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const sourceData = location.state?.sourceData;

    // --- State Management ---
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [vendors, setVendors] = useState([]);
    const [products, setProducts] = useState([]);
    const [warehouses, setWarehouses] = useState([]);

    const [showAddModal, setShowAddModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isViewMode, setIsViewMode] = useState(false);
    const [viewBill, setViewBill] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [expandedGroups, setExpandedGroups] = useState({});

    const toggleGroup = (groupId) => {
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    // Source Selection State
    const [showSourceModal, setShowSourceModal] = useState(false);
    const [sourceStep, setSourceStep] = useState('type');
    const [selectedSourceType, setSelectedSourceType] = useState(null);
    const [sourceDocs, setSourceDocs] = useState([]);
    const [linkedSource, setLinkedSource] = useState(null);

    // Form State
    const [companyDetails, setCompanyDetails] = useState({
        name: '', address: '', email: '', phone: '', logo: '', notes: '', terms: ''
    });
    const [billMeta, setBillMeta] = useState({
        manualNo: '', date: new Date().toISOString().split('T')[0], dueDate: ''
    });
    const [vendorId, setVendorId] = useState('');

    const [items, setItems] = useState([
        { id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }
    ]);
    const [notes, setNotes] = useState('');
    const [terms, setTerms] = useState('');
    const [overallDiscount, setOverallDiscount] = useState(0);
    const [overallDiscountType, setOverallDiscountType] = useState('percentage');
    const [bankDetails, setBankDetails] = useState({
        accountName: '', bankName: '', accountNo: '', branch: '', ifsc: ''
    });
    const [billingAddress, setBillingAddress] = useState({
        name: '', address: '', city: '', state: '', zipCode: '', country: '', phone: ''
    });
    const [shippingAddress, setShippingAddress] = useState({
        name: '', address: '', city: '', state: '', zipCode: '', country: '', phone: ''
    });
    const [vendorShippingAddresses, setVendorShippingAddresses] = useState([]);
    const [shippingSameAsBilling, setShippingSameAsBilling] = useState(true);
    const [nextBillNumber, setNextBillNumber] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [sourceSearchTerm, setSourceSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [billFilterVendorId, setBillFilterVendorId] = useState('');

    const fetchNextBillNumber = async () => {
        try {
            const companyId = GetCompanyId();
            if (companyId) {
                const res = await purchaseBillService.getNextNumber(companyId);
                if (res.success && res.nextNumber) {
                    setNextBillNumber(res.nextNumber);
                    return res.nextNumber;
                }
            }
        } catch (error) {
            console.error("Error generating next bill number:", error);
        }
        return '';
    };

    useEffect(() => {
        fetchInitialData();
        fetchBills();
    }, []);

    // Handle Deep Link from Navigation State
    useEffect(() => {
        const fetchTarget = async () => {
            if (location.state && location.state.targetBillId) {
                try {
                    const companyId = GetCompanyId();
                    const response = await purchaseBillService.getBillById(location.state.targetBillId, companyId);
                    if (response.success) {
                        setViewBill(response.data);
                        setIsViewMode(true);
                    }
                } catch (error) {
                    console.error("Error loading target purchase bill", error);
                }
            }
        };
        fetchTarget();
    }, [location.state]);

    // Handle vendor change to populate addresses
    useEffect(() => {
        if (vendorId && vendors.length > 0) {
            const v = vendors.find(v => v.id == vendorId);
            if (v) {
                setBillingAddress({
                    name: v.billingName || v.name || '',
                    address: v.billingAddress || '',
                    city: v.billingCity || '',
                    state: v.billingState || '',
                    zipCode: v.billingZipCode || '',
                    country: v.billingCountry || '',
                    phone: v.billingPhone || v.phone || ''
                });

                // Default shipping address
                setShippingAddress({
                    name: v.shippingName || v.name || '',
                    address: v.shippingAddress || '',
                    city: v.shippingCity || '',
                    state: v.shippingState || '',
                    zipCode: v.shippingZipCode || '',
                    country: v.shippingCountry || v.billingCountry || '',
                    phone: v.shippingPhone || v.phone || ''
                });

                setVendorShippingAddresses(v.shippingaddress || []);
            }
        } else {
            setBillingAddress({ name: '', address: '', city: '', state: '', zipCode: '', country: '', phone: '' });
            setShippingAddress({ name: '', address: '', city: '', state: '', zipCode: '', country: '', phone: '' });
            setVendorShippingAddresses([]);
        }
    }, [vendorId, vendors]);

    // Update shipping if same as billing
    useEffect(() => {
        if (shippingSameAsBilling) {
            setShippingAddress({ ...billingAddress });
        }
    }, [billingAddress, shippingSameAsBilling]);

    const handleShippingAddressSelect = (addrId) => {
        if (addrId === 'default') {
            const v = vendors.find(v => v.id == vendorId);
            if (v) {
                setShippingAddress({
                    name: v.shippingName || v.name || '',
                    address: v.shippingAddress || '',
                    city: v.shippingCity || '',
                    state: v.shippingState || '',
                    zipCode: v.shippingZipCode || '',
                    country: v.shippingCountry || v.billingCountry || '',
                    phone: v.shippingPhone || v.phone || ''
                });
                setShippingSameAsBilling(false);
            }
        } else if (addrId === 'billing') {
            setShippingSameAsBilling(true);
        } else {
            const addr = vendorShippingAddresses.find(a => a.id == addrId);
            if (addr) {
                setShippingAddress({
                    name: addr.name || '',
                    address: addr.address || '',
                    city: addr.city || '',
                    state: addr.state || '',
                    zipCode: addr.zipCode || '',
                    country: addr.country || '',
                    phone: addr.phone || ''
                });
                setShippingSameAsBilling(false);
            }
        }
    };

    useEffect(() => {
        if (sourceData && !editingId && vendors.length > 0) {
            setVendorId(sourceData.vendorId);
            setNotes(sourceData.notes || '');
            setTerms(sourceData.terms || '');

            if (sourceData.items) {
                const billItems = sourceData.items.map(item => {
                    let rate = item.rate || 0;
                    let tax = item.taxRate || item.tax || 0;
                    let discount = item.discount || 0;

                    // If we have a GRN source with PO items linked in sourceData (unlikely but safe)
                    if (sourceData.sourceType === 'grn' && sourceData.poItems) {
                        const poItem = sourceData.poItems.find(pi => pi.productId === item.productId);
                        if (poItem) {
                            rate = poItem.rate || 0;
                            tax = poItem.taxRate || 0;
                            discount = poItem.discount || 0;
                        }
                    }

                    return {
                        id: Date.now() + Math.random(),
                        productId: item.productId || item.product?.id || '',
                        warehouseId: item.warehouseId || item.warehouse?.id || '',
                        qty: item.receivedQty || item.quantity || item.qty || 1,
                        rate,
                        tax,
                        discount,
                        total: 0,
                        description: item.description || ''
                    };
                });

                const calculatedItems = billItems.map(i => {
                    const sub = i.qty * i.rate;
                    const taxAmt = ((sub - i.discount) * i.tax) / 100;
                    return { ...i, total: (sub - i.discount) + taxAmt };
                });

                setItems(calculatedItems);
            }
            setShowAddModal(true);
        }
    }, [sourceData, editingId, vendors, warehouses]);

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
            const companyRes = companyId ? results[3] : null;

            setVendors(vendorRes.data || vendorRes || []);
            setProducts(productRes.data || productRes || []);
            setWarehouses(warehouseRes.data || warehouseRes || []);

            if (companyRes && companyRes.data) {
                const cData = companyRes.data;
                setCompanyDetails({
                    name: cData.name || '',
                    email: cData.email || '',
                    phone: cData.phone || '',
                    address: `${cData.address || ''}, ${cData.city || ''}`,
                    logo: cData.invoiceLogo || cData.logo || '',
                    template: cData.invoiceTemplate || 'New York',
                    color: cData.invoiceColor || '#004aad',
                    showQrCode: cData.showQrCode !== undefined ? cData.showQrCode : true,
                    accountHolder: cData.accountHolder || '',
                    bankName: cData.bankName || '',
                    accountNumber: cData.accountNumber || '',
                    ifsc: cData.ifsc || '',
                    notes: cData.notes || '',
                    terms: cData.terms || ''
                });
                setNotes(cData.notes || '');
                setTerms(cData.terms || '');
                setBankDetails({
                    accountName: cData.accountHolder || '',
                    bankName: cData.bankName || '',
                    accountNo: cData.accountNumber || '',
                    branch: '',
                    ifsc: cData.ifsc || ''
                });
                if (cData.notes) setNotes(cData.notes);
                if (cData.terms) setTerms(cData.terms);
            }

        } catch (error) {
            console.error(error);
            toast.error("Failed to load initial data");
        }
    };

    const filteredBills = useMemo(() => {
        return bills.filter(b => {
            const query = searchTerm.toLowerCase();
            const billNo = (b.billNumber || '').toLowerCase();
            const vendorName = (b.vendor?.name || '').toLowerCase();
            const poRef = (b.purchaseorder?.orderNumber || '').toLowerCase();

            const matchesSearch = !query ||
                billNo.includes(query) ||
                vendorName.includes(query) ||
                poRef.includes(query);

            const bDate = new Date(b.date);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;

            if (start) start.setHours(0, 0, 0, 0);
            if (end) end.setHours(23, 59, 59, 999);

            const matchesDate = (!start || bDate >= start) && (!end || bDate <= end);

            return matchesSearch && matchesDate;
        });
    }, [bills, searchTerm, startDate, endDate]);

    const filteredSourceDocs = useMemo(() => {
        return sourceDocs.filter(doc => {
            const query = sourceSearchTerm.toLowerCase();
            const docRef = (doc.poNumber || doc.grnNumber || doc.billNumber || doc.id || '').toString().toLowerCase();
            const vendorName = (doc.vendor?.name || '').toLowerCase();
            const amount = (doc.totalAmount || 0).toString();

            const matchesSearch = !query ||
                docRef.includes(query) ||
                vendorName.includes(query) ||
                amount.includes(query);

            const matchesVendor = !billFilterVendorId || doc.vendorId === parseInt(billFilterVendorId);

            return matchesSearch && matchesVendor;
        });
    }, [sourceDocs, sourceSearchTerm, billFilterVendorId]);

    const fetchBills = async () => {
        setLoading(true);
        try {
            const companyId = GetCompanyId();
            const res = await purchaseBillService.getBills(companyId);
            if (res.success) {
                setBills(res.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setIsViewMode(false);
        setViewBill(null);
        setVendorId('');
        setBillMeta({ manualNo: '', date: new Date().toISOString().split('T')[0], dueDate: '' });
        setItems([{ id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
        setNotes(companyDetails.notes || '');
        setTerms(companyDetails.terms || '');
        setShowAddModal(false);
        setShowSourceModal(false);
        setSourceStep('type');
        setSourceDocs([]);
        setLinkedSource(null);
        setSourceSearchTerm('');
        setBillFilterVendorId('');
        setOverallDiscount(0);
        setOverallDiscountType('percentage');
        fetchInitialData();
    };

    const handleAddNew = () => {
        resetForm();
        setShowSourceModal(true);
    };

    const handleSourceTypeSelect = async (type) => {
        setSelectedSourceType(type);
        if (type === 'manual') {
            setShowSourceModal(false);
            const nextNum = await fetchNextBillNumber();
            setBillMeta(prev => ({ ...prev, manualNo: nextNum }));
            setShowAddModal(true);
        } else if (type === 'po') {
            setLoading(true);
            try {
                const companyId = GetCompanyId();
                const res = await purchaseOrderService.getOrders(companyId);
                const orders = res.data || res || [];
                // Filter out POs that are already completed OR already have linked bills
                setSourceDocs(orders.filter(o => o.status !== 'COMPLETED' && (!o.purchaseBills || o.purchaseBills.length === 0)));
                setSourceStep('list');
            } catch (err) {
                toast.error('Failed to fetch Purchase Orders');
            } finally {
                setLoading(false);
            }
        } else if (type === 'grn') {
            setLoading(true);
            try {
                const companyId = GetCompanyId();
                const res = await goodsReceiptNoteService.getGRNs(companyId);
                const grns = res.data || res || [];
                // Filter out GRNs that are already invoiced OR already have linked bills
                setSourceDocs(grns.filter(g => g.status !== 'Invoiced' && (!g.purchaseBills || g.purchaseBills.length === 0)));
                setSourceStep('list');
            } catch (err) {
                toast.error('Failed to fetch GRNs');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSourceDocSelect = async (doc) => {
        setVendorId(doc.vendorId);
        setNotes(doc.notes || '');
        setTerms(doc.terms || '');

        let mappedItems = [];
        const itemsList = doc.purchaseorderitem || doc.goodsreceiptnoteitem || doc.items || [];
        if (itemsList.length > 0) {
            mappedItems = itemsList.map(item => {
                let rate = item.rate || 0;
                let tax = item.taxRate || item.tax || 0;
                let discount = item.discount || 0;

                // For GRN, pull rates/taxes from the linked Purchase Order
                if (selectedSourceType === 'grn' && doc.purchaseorder?.purchaseorderitem) {
                    const poItem = doc.purchaseorder.purchaseorderitem.find(pi => pi.productId === item.productId);
                    if (poItem) {
                        rate = poItem.rate || 0;
                        tax = poItem.taxRate || 0;
                        discount = poItem.discount || 0;
                    }
                }

                return {
                    id: Date.now() + Math.random(),
                    productId: item.productId || item.product?.id || '',
                    warehouseId: item.warehouseId || item.warehouse?.id || '',
                    qty: item.receivedQty || item.quantity || item.qty || 1,
                    rate,
                    tax,
                    discount,
                    total: 0,
                    description: item.description || ''
                };
            });

            mappedItems = mappedItems.map(i => {
                const sub = i.qty * i.rate;
                const taxAmt = ((sub - i.discount) * i.tax) / 100;
                return { ...i, total: (sub - i.discount) + taxAmt };
            });
            setItems(mappedItems);
        }

        if (selectedSourceType === 'po') {
            setLinkedSource({ purchaseOrderId: doc.id });
            const nextNum = await fetchNextBillNumber();
            setBillMeta(prev => ({ ...prev, manualNo: nextNum || `BILL-PO-${doc.poNumber || doc.id}` }));
        } else if (selectedSourceType === 'grn') {
            setLinkedSource({ grnId: doc.id, purchaseOrderId: doc.purchaseOrderId });
            const nextNum = await fetchNextBillNumber();
            setBillMeta(prev => ({ ...prev, manualNo: nextNum || `BILL-GRN-${doc.grnNumber || doc.id}` }));
        }

        setShowSourceModal(false);
        setShowAddModal(true);
    };

    const handleView = async (bill) => {
        try {
            const companyId = GetCompanyId();
            const res = await purchaseBillService.getBillById(bill.id, companyId);
            if (res.success && res.data) {
                const billData = res.data;
                resetForm();
                setViewBill(billData);
                setEditingId(billData.id);
                setVendorId(billData.vendorId);
                setBillMeta({
                    manualNo: billData.billNumber,
                    date: billData.date.split('T')[0],
                    dueDate: billData.dueDate ? billData.dueDate.split('T')[0] : ''
                });
                setNotes(billData.notes || '');

                const itemsData = billData.purchasebillitem || billData.items;
                if (itemsData) {
                    const mappedItems = itemsData.map(i => ({
                        id: i.id || Date.now() + Math.random(),
                        productId: i.productId || '',
                        warehouseId: i.warehouseId || '',
                        qty: i.quantity,
                        rate: i.rate,
                        tax: i.taxRate,
                        discount: i.discount,
                        total: i.amount,
                        description: i.description
                    }));
                    setItems(mappedItems);
                }
                setOverallDiscount(billData.overallDiscount || 0);
                setOverallDiscountType(billData.overallDiscountType || 'percentage');

                // Set address details
                setBillingAddress({
                    name: billData.billingName || (billData.vendor?.billingName || billData.vendor?.name || ''),
                    address: billData.billingAddress || (billData.vendor?.billingAddress || ''),
                    city: billData.billingCity || (billData.vendor?.billingCity || ''),
                    state: billData.billingState || (billData.vendor?.billingState || ''),
                    zipCode: billData.billingZipCode || (billData.vendor?.billingZipCode || ''),
                    country: billData.billingCountry || (billData.vendor?.billingCountry || ''),
                    phone: billData.vendor?.billingPhone || billData.vendor?.phone || ''
                });

                setShippingAddress({
                    name: billData.shippingName || (billData.vendor?.shippingName || billData.vendor?.name || ''),
                    address: billData.shippingAddress || (billData.vendor?.shippingAddress || ''),
                    city: billData.shippingCity || (billData.vendor?.shippingCity || ''),
                    state: billData.shippingState || (billData.vendor?.shippingState || ''),
                    zipCode: billData.shippingZipCode || (billData.vendor?.shippingZipCode || ''),
                    country: billData.shippingCountry || (billData.vendor?.shippingCountry || ''),
                    phone: billData.vendor?.shippingPhone || billData.vendor?.phone || ''
                });

                setIsViewMode(true);
                // setShowAddModal(true);
            }
        } catch (error) {
            console.error("Error fetching bill details", error);
            toast.error("Failed to fetch bill details");
        }
    };

    const handleVendorView = (group) => {
        resetForm();
        setViewBill({
            ...group,
            isStatement: true,
            billingName: group.vendor?.billingName || group.vendor?.name || '',
            billingAddress: group.vendor?.billingAddress || '',
            billingCity: group.vendor?.billingCity || '',
            billingState: group.vendor?.billingState || '',
            billingZipCode: group.vendor?.billingZipCode || '',
            billingCountry: group.vendor?.billingCountry || '',
            shippingName: group.vendor?.shippingName || group.vendor?.name || '',
            shippingAddress: group.vendor?.shippingAddress || group.vendor?.billingAddress || '',
            shippingCity: group.vendor?.city || '',
            shippingState: group.vendor?.state || '',
            shippingZipCode: group.vendor?.zipCode || '',
            shippingCountry: group.vendor?.country || ''
        });
        setIsViewMode(true);
    };

    const handlePrint = () => {
        window.print();
    };

    const handleEdit = async (id) => {
        try {
            const companyId = GetCompanyId();
            const res = await purchaseBillService.getBillById(id, companyId);
            if (res.success && res.data) {
                const billToEdit = res.data;
                resetForm();
                setEditingId(id);
                setVendorId(billToEdit.vendorId);
                setBillMeta({
                    manualNo: billToEdit.billNumber,
                    date: billToEdit.date.split('T')[0],
                    dueDate: billToEdit.dueDate ? billToEdit.dueDate.split('T')[0] : ''
                });
                setNotes(billToEdit.notes || '');

                const itemsData = billToEdit.purchasebillitem || billToEdit.items;
                if (itemsData) {
                    const mappedItems = itemsData.map(i => ({
                        id: i.id || Date.now() + Math.random(),
                        productId: i.productId || '',
                        warehouseId: i.warehouseId || '',
                        qty: i.quantity,
                        rate: i.rate,
                        tax: i.taxRate,
                        discount: i.discount,
                        total: i.amount,
                        description: i.description
                    }));
                    setItems(mappedItems);
                }
                setOverallDiscount(billToEdit.overallDiscount || 0);
                setOverallDiscountType(billToEdit.overallDiscountType || 'percentage');

                // Set address details
                setBillingAddress({
                    name: billToEdit.billingName || (billToEdit.vendor?.billingName || billToEdit.vendor?.name || ''),
                    address: billToEdit.billingAddress || (billToEdit.vendor?.billingAddress || ''),
                    city: billToEdit.billingCity || (billToEdit.vendor?.billingCity || ''),
                    state: billToEdit.billingState || (billToEdit.vendor?.billingState || ''),
                    zipCode: billToEdit.billingZipCode || (billToEdit.vendor?.billingZipCode || ''),
                    country: billToEdit.billingCountry || (billToEdit.vendor?.billingCountry || ''),
                    phone: billToEdit.vendor?.billingPhone || billToEdit.vendor?.phone || ''
                });

                setShippingAddress({
                    name: billToEdit.shippingName || (billToEdit.vendor?.shippingName || billToEdit.vendor?.name || ''),
                    address: billToEdit.shippingAddress || (billToEdit.vendor?.shippingAddress || ''),
                    city: billToEdit.shippingCity || (billToEdit.vendor?.shippingCity || ''),
                    state: billToEdit.shippingState || (billToEdit.vendor?.shippingState || ''),
                    zipCode: billToEdit.shippingZipCode || (billToEdit.vendor?.shippingZipCode || ''),
                    country: billToEdit.shippingCountry || (billToEdit.vendor?.shippingCountry || ''),
                    phone: billToEdit.vendor?.shippingPhone || billToEdit.vendor?.phone || ''
                });

                setShowAddModal(true);
            }
        } catch (error) {
            console.error("Error fetching bill details", error);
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
            await purchaseBillService.deleteBill(deleteId, companyId);
            toast.success("Bill deleted");
            fetchBills();
        } catch (error) {
            console.error(error);
        }
        setShowDeleteConfirm(false);
        setDeleteId(null);
    };

    const safeFloat = (val) => {
        const num = parseFloat(val);
        return isNaN(num) ? 0 : num;
    };

    const handleSave = async () => {
        if (!vendorId) {
            toast.error("Please select a vendor");
            return;
        }

        const totals = calculateTotals();

        const companyId = GetCompanyId();
        const payload = {
            companyId,
            purchaseOrderId: sourceData?.purchaseOrderId || linkedSource?.purchaseOrderId || null,
            grnId: sourceData?.grnId || linkedSource?.grnId || null,
            vendorId: parseInt(vendorId),
            billNumber: billMeta.manualNo || `BILL-${Date.now()}`,
            date: billMeta.date,
            dueDate: billMeta.dueDate,
            totalAmount: safeFloat(totals.total),
            taxAmount: safeFloat(totals.tax),
            discountAmount: safeFloat(totals.discount),
            overallDiscount: safeFloat(overallDiscount),
            overallDiscountType: overallDiscountType,
            items: items.map(item => ({
                productId: parseInt(item.productId),
                warehouseId: item.warehouseId ? parseInt(item.warehouseId) : null,
                description: item.description,
                quantity: safeFloat(item.qty),
                rate: safeFloat(item.rate),
                discount: safeFloat(item.discount),
                taxRate: safeFloat(item.tax),
                amount: safeFloat(item.total)
            })),
            notes,
            billingName: billingAddress.name,
            billingAddress: billingAddress.address,
            billingCity: billingAddress.city,
            billingState: billingAddress.state,
            billingZipCode: billingAddress.zipCode,
            billingCountry: billingAddress.country,
            shippingName: shippingAddress.name,
            shippingAddress: shippingAddress.address,
            shippingCity: shippingAddress.city,
            shippingState: shippingAddress.state,
            shippingZipCode: shippingAddress.zipCode,
            shippingCountry: shippingAddress.country
        };

        try {
            if (editingId) {
                await purchaseBillService.updateBill(editingId, payload);
                toast.success("Bill updated successfully");
                setEditingId(null);
                setShowAddModal(false);
                fetchBills();
            } else {
                await purchaseBillService.createBill(payload);
                toast.success("Bill created successfully");
                setShowAddModal(false);
                fetchBills();
            }
        } catch (error) {
            console.error(error);
            toast.error(error.message || "Failed to save bill");
        }
    };

    const handleMakePayment = (bill) => {
        navigate('/company/purchases/payment', {
            state: {
                sourceData: {
                    vendorId: bill.vendorId,
                    amount: bill.totalAmount,
                    billNumber: bill.billNumber,
                    billId: bill.id
                }
            }
        });
    };

    const addItem = () => {
        setItems([...items, { id: Date.now(), productId: '', warehouseId: '', qty: 1, rate: 0, tax: 0, discount: 0, total: 0, description: '' }]);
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
                        updatedItem.description = prod.description || '';
                    }
                }

                if (['qty', 'rate', 'tax', 'discount'].includes(field) || field === 'productId') {
                    const qty = parseFloat(updatedItem.qty) || 0;
                    const rate = parseFloat(updatedItem.rate) || 0;
                    const tax = parseFloat(updatedItem.tax) || 0;
                    const discount = parseFloat(updatedItem.discount) || 0;

                    const subtotal = qty * rate;
                    const taxable = subtotal - discount;
                    const taxAmount = (taxable * tax) / 100;

                    const totalVal = taxable + taxAmount;
                    updatedItem.total = isNaN(totalVal) ? 0 : totalVal;
                }
                return updatedItem;
            }
            return item;
        }));
    };

    const calculateTotals = () => {
        const totalsObj = items.reduce((acc, item) => {
            const qty = parseFloat(item.qty) || 0;
            const rate = parseFloat(item.rate) || 0;
            const discount = parseFloat(item.discount) || 0;
            const subtotal = qty * rate;
            const tax = parseFloat(item.tax) || 0;
            const taxable = subtotal - discount;
            const taxAmount = (taxable * tax) / 100;

            acc.subTotal += subtotal;
            acc.discount += discount;
            acc.tax += taxAmount;
            acc.total += item.total;
            return acc;
        }, { subTotal: 0, tax: 0, discount: 0, total: 0 });

        let finalTotal = totalsObj.total;
        if (overallDiscount && overallDiscount > 0) {
            if (overallDiscountType === 'percentage') {
                finalTotal -= (finalTotal * parseFloat(overallDiscount)) / 100;
            } else {
                finalTotal -= parseFloat(overallDiscount);
            }
        }
        totalsObj.total = Math.max(0, finalTotal);
        return totalsObj;
    };

    const totals = calculateTotals();

    const purchaseProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'purchase-order', label: 'Purchase Order', icon: ShoppingCart, status: 'completed' },
        { id: 'grn', label: 'Goods Receipt', icon: Truck, status: 'completed' },
        { id: 'bill', label: 'Bill', icon: Receipt, status: 'active' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'pending' },
    ];

    if (isViewMode && viewBill) {
        return (
            <div className="PBILL-page-full-view">
                <div className="PBILL-view-header no-print">
                    <button className="PBILL-back-btn" onClick={() => {
                        if (location.state && location.state.targetBillId) {
                            navigate(-1);
                        } else {
                            setIsViewMode(false);
                            setViewBill(null);
                            navigate('/company/purchases/bill', { replace: true, state: {} });
                        }
                    }}>
                        <ArrowLeft size={18} /> Back
                    </button>
                    <div className="PBILL-view-actions">
                        <button className="PBILL-btn-print" onClick={handlePrint}>
                            <Printer size={18} /> Print
                        </button>
                    </div>
                </div>

                <div className="PBILL-view-content-pane printable-area">
                        <div
                            className={`invoice-preview-container template-${(companyDetails.template || 'newyork').toLowerCase().replace(/\s+/g, '')}`}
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
                            {/* Header Section */}
                            <div className="invoice-header-wrapper">
                                <div className="invoice-preview-header">
                                    <div className="invoice-header-left">
                                        {companyDetails.logo ? (
                                            <img src={companyDetails.logo} alt="Company Logo" className="invoice-logo-large" />
                                        ) : (
                                            <h2 style={{ color: companyDetails.color, margin: 0, textTransform: 'uppercase' }}>{companyDetails.name}</h2>
                                        )}

                                        <div className="invoice-company-details">
                                            <strong>{companyDetails.name}</strong><br />
                                            {companyDetails.email}<br />
                                            {companyDetails.phone}<br />
                                            {companyDetails.address}
                                        </div>
                                    </div>
                                     <div className="invoice-header-right">
                                        <div className="invoice-title-large">{viewBill.isStatement ? 'VENDOR STATEMENT' : 'PURCHASE BILL'}</div>
                                        <div className="invoice-meta-info">
                                            {viewBill.isStatement ? (
                                                <>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">Vendor:</span> {viewBill.vendor?.name}
                                                    </div>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">Total Bills:</span> {viewBill.bills.length}
                                                    </div>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">As of:</span> {new Date().toLocaleDateString()}
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">Bill No:</span> {viewBill.billNumber}
                                                    </div>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">Date:</span> {new Date(viewBill.date).toLocaleDateString()}
                                                    </div>
                                                    <div className="invoice-meta-row">
                                                        <span className="invoice-label">Due Date:</span> {viewBill.dueDate ? new Date(viewBill.dueDate).toLocaleDateString() : 'N/A'}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                        {companyDetails.showQrCode && (
                                            <div className="invoice-qr-box" style={{ 
                                                marginTop: '15px', 
                                                display: 'flex', 
                                                justifyContent: 'flex-end',
                                                visibility: 'visible',
                                                opacity: 1
                                            }}>
                                                <img 
                                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(`${window.location.origin}/view/bill/${viewBill.id}`)}`} 
                                                    alt="QR" 
                                                    style={{ width: '100px', height: '100px', display: 'block' }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                             {/* Addresses Section */}
                            <div className="invoice-addresses">
                                <div className="invoice-bill-to">
                                    <div className="invoice-section-header">Vendor Details:</div>
                                    <div className="font-bold">{viewBill.billingName || viewBill.vendor?.name || 'N/A'}</div>
                                    <div className="invoice-company-details">
                                        {viewBill.billingAddress || viewBill.vendor?.billingAddress || 'N/A'}<br />
                                        {[viewBill.billingCity || viewBill.vendor?.city, viewBill.billingState || viewBill.vendor?.state, viewBill.billingZipCode || viewBill.vendor?.zipCode].filter(Boolean).join(', ')}
                                    </div>
                                </div>
                                <div className="invoice-ship-to" style={{ textAlign: 'right' }}>
                                    <div className="invoice-section-header">Vendor Shipping:</div>
                                    <div className="font-bold">{viewBill.shippingName || viewBill.vendor?.name || 'N/A'}</div>
                                    <div className="invoice-company-details">
                                        {viewBill.shippingAddress || viewBill.vendor?.shippingAddress || viewBill.vendor?.billingAddress}<br />
                                        {[viewBill.shippingCity || viewBill.vendor?.city, viewBill.shippingState || viewBill.vendor?.state, viewBill.shippingZipCode || viewBill.vendor?.zipCode].filter(Boolean).join(', ')}
                                    </div>
                                </div>
                            </div>

                             {/* Items Table / Bills Table */}
                            {viewBill.isStatement ? (
                                <table className="invoice-table-preview">
                                    <thead>
                                        <tr>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Bill No</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Date</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Item</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Warehouse</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'center' }}>Qty</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Bill Total</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Paid</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Due</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {viewBill.bills.map((bill, bIdx) => {
                                            const items = bill.purchasebillitem || bill.items || [];
                                            return items.map((item, iIdx) => (
                                                <tr key={`${bIdx}-${iIdx}`}>
                                                    <td style={{ fontWeight: iIdx === 0 ? 600 : 400, color: iIdx === 0 ? 'inherit' : '#94a3b8' }}>
                                                        {iIdx === 0 ? bill.billNumber : ''}
                                                    </td>
                                                    <td style={{ color: iIdx === 0 ? 'inherit' : '#94a3b8' }}>
                                                        {iIdx === 0 ? new Date(bill.date).toLocaleDateString() : ''}
                                                    </td>
                                                    <td style={{ fontWeight: 500 }}>{item.product?.name || 'N/A'}</td>
                                                    <td>{item.warehouse?.name || 'N/A'}</td>
                                                    <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        {iIdx === 0 ? formatCurrency(bill.totalAmount) : ''}
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        {iIdx === 0 ? formatCurrency(bill.totalAmount - bill.balanceAmount) : ''}
                                                    </td>
                                                    <td style={{ textAlign: 'right', fontWeight: iIdx === 0 ? 600 : 400 }}>
                                                        {iIdx === 0 ? formatCurrency(bill.balanceAmount) : ''}
                                                    </td>
                                                </tr>
                                            ));
                                        })}
                                    </tbody>
                                </table>
                            ) : (
                                <table className="invoice-table-preview">
                                    <thead>
                                        <tr>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Item Description</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>HSN</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)' }}>Warehouse</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'center' }}>Qty</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Rate</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Tax %</th>
                                            <th style={{ backgroundColor: 'var(--header-bg)', color: 'var(--header-text)', textAlign: 'right' }}>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(viewBill.purchasebillitem || viewBill.items || []).map((item, idx) => (
                                            <tr key={idx}>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{item.product?.name || 'Unknown Product'}</div>
                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>{item.description}</div>
                                                </td>
                                                <td>{item.product?.hsnCode || item.product?.sku || '-'}</td>
                                                <td>{item.warehouse?.name || '-'}</td>
                                                <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                                <td style={{ textAlign: 'right' }}>{formatCurrency(item.rate)}</td>
                                                <td style={{ textAlign: 'right' }}>{item.taxRate}%</td>
                                                <td style={{ textAlign: 'right' }}>{formatCurrency(item.amount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                             {/* Totals Section */}
                            <div className="invoice-total-section">
                                <div className="invoice-totals">
                                    {viewBill.isStatement ? (
                                        <>
                                            <div className="invoice-total-row">
                                                <span className="invoice-label">Total Bill Amount:</span>
                                                <span>{formatCurrency(viewBill.totalBillAmount)}</span>
                                            </div>
                                            <div className="invoice-final-total">
                                                <span>Total Amount Paid:</span>
                                                <span style={{ color: '#16a34a' }}>{formatCurrency(viewBill.totalBillAmount - viewBill.balanceAmount)}</span>
                                            </div>
                                            <div className="invoice-final-total" style={{ borderTop: '1px solid #ef4444', marginTop: '5px', paddingTop: '5px', color: '#ef4444' }}>
                                                <span>Total Balance Due:</span>
                                                <span>{formatCurrency(viewBill.balanceAmount)}</span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="invoice-total-row">
                                                <span className="invoice-label">Sub Total:</span>
                                                <span>{formatCurrency(viewBill.totalAmount - (viewBill.taxAmount || 0) + (viewBill.discountAmount || 0))}</span>
                                            </div>
                                            <div className="invoice-total-row">
                                                <span className="invoice-label">Discount:</span>
                                                <span style={{ color: '#ef4444' }}>- {formatCurrency(viewBill.discountAmount || 0)}</span>
                                            </div>
                                            <div className="invoice-total-row">
                                                <span className="invoice-label">Tax:</span>
                                                <span>+ {formatCurrency(viewBill.taxAmount || 0)}</span>
                                            </div>
                                            <div className="invoice-final-total">
                                                <span>Total Amount:</span>
                                                <span>{formatCurrency(viewBill.totalAmount)}</span>
                                            </div>
                                            <div className="invoice-total-row" style={{ marginTop: '5px', fontWeight: '600', color: '#16a34a' }}>
                                                <span className="invoice-label">Amount Paid:</span>
                                                <span>{formatCurrency(viewBill.paidAmount || 0)}</span>
                                            </div>
                                            <div className="invoice-total-row" style={{ borderTop: '1px solid #e2e8f0', marginTop: '5px', paddingTop: '5px', fontWeight: '700', color: '#ef4444' }}>
                                                <span className="invoice-label">Balance Due:</span>
                                                <span>{formatCurrency(viewBill.balanceAmount)}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Bank Details & Signature Section */}
                            {/* <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
                                <div style={{ flex: 1 }}>
                                    <div className="invoice-section-header">Bank Details:</div>
                                    <div style={{ fontSize: '0.9rem', color: '#1e293b' }}>
                                        <strong>Account Name:</strong> {companyDetails.accountHolder || 'N/A'}<br />
                                        <strong>Bank Name:</strong> {companyDetails.bankName || 'N/A'}<br />
                                        <strong>Account No:</strong> {companyDetails.accountNumber || 'N/A'}<br />
                                        <strong>IFSC Code:</strong> {companyDetails.ifsc || 'N/A'}
                                    </div>
                                </div>
                                <div style={{ flex: 1, textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-end' }}>
                                    <div style={{ width: '200px', borderTop: '1px solid #1e293b', marginTop: '3rem', paddingTop: '0.5rem', textAlign: 'center', fontWeight: '700' }}>
                                        Authorized Signatory
                                    </div>
                                </div>
                            </div> */}

                            {/* Notes Section */}
                            {viewBill.notes && (
                                <div style={{ marginTop: '2rem' }}>
                                    <h3 className="invoice-section-header">Notes</h3>
                                    <p style={{ color: '#64748b', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{viewBill.notes}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

    return (
        <div className="PBILL-page">
            <div className="PBILL-header">
                <div>
                    <h1 className="PBILL-title">Purchase Bill</h1>
                    <p className="PBILL-subtitle">Record vendor bills and invoices</p>
                </div>
                {hasPermission('create purchase bill') && (
                    <button className="PBILL-btn-add" onClick={handleAddNew}>
                        <Plus size={18} /> Create Bill
                    </button>
                )}
            </div>

            <div className="PBILL-tracker-card">
                <div className="PBILL-tracker-wrapper">
                    {purchaseProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`PBILL-tracker-step ${step.status}`}>
                                <div className="PBILL-step-icon-box">
                                    <step.icon size={20} />
                                </div>
                                <span className="PBILL-step-label">{step.label}</span>
                            </div>
                            {index < purchaseProcess.length - 1 && (
                                <div className={`PBILL-tracker-divider ${purchaseProcess[index + 1].status !== 'pending' ? 'active' : ''}`} />
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div className="PBILL-table-card">
                <div className="PBILL-table-controls">
                    <div className="PBILL-search-wrapper">
                        <Search className="PBILL-search-icon" size={18} />
                        <input
                            type="text"
                            placeholder="Search by ID, PO or Vendor..."
                            className="PBILL-search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="PBILL-date-filters">
                        <div className="PBILL-filter-group">
                            <label>From:</label>
                            <input
                                type="date"
                                className="PBILL-date-input"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="PBILL-filter-group">
                            <label>To:</label>
                            <input
                                type="date"
                                className="PBILL-date-input"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                        {(searchTerm || startDate || endDate) && (
                            <button
                                className="PBILL-clear-btn"
                                onClick={() => { setSearchTerm(''); setStartDate(''); setEndDate(''); }}
                            >
                                Clear All
                            </button>
                        )}
                    </div>
                </div>
                <div className="PBILL-table-container">
                    <table className="PBILL-table">
                        <thead>
                            <tr>
                                <th>BILL ID</th>
                                <th>PO REF</th>
                                <th>VENDOR</th>
                                <th>DATE</th>
                                <th>DUE DATE</th>
                                <th>AMOUNT</th>
                                <th>STATUS</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                const groupedMap = {};
                                
                                bills.filter(b => {
                                    const query = searchTerm.toLowerCase();
                                    const billNo = (b.billNumber || '').toLowerCase();
                                    const vendorName = (b.vendor?.name || '').toLowerCase();
                                    const matchesSearch = !query || billNo.includes(query) || vendorName.includes(query);
                                    
                                    const bDate = new Date(b.date);
                                    const start = startDate ? new Date(startDate) : null;
                                    const end = endDate ? new Date(endDate) : null;
                                    if (start) start.setHours(0, 0, 0, 0);
                                    if (end) end.setHours(23, 59, 59, 999);
                                    const matchesDate = (!start || bDate >= start) && (!end || bDate <= end);
                                    
                                    return matchesSearch && matchesDate;
                                }).forEach(b => {
                                    const key = `VENDOR-${b.vendorId}`;
                                    if (!groupedMap[key]) {
                                        groupedMap[key] = {
                                            id: key,
                                            vendor: b.vendor,
                                            bills: [],
                                            returns: [],
                                            totalBillAmount: 0,
                                            totalReturnAmount: 0,
                                            balanceAmount: 0,
                                            earliestDate: b.date,
                                            latestDueDate: b.dueDate
                                        };
                                    }
                                    groupedMap[key].bills.push(b);
                                    groupedMap[key].totalBillAmount += b.totalAmount;
                                    groupedMap[key].balanceAmount += b.balanceAmount;
                                    
                                    if (b.purchasereturn) {
                                        b.purchasereturn.forEach(ret => {
                                            groupedMap[key].returns.push(ret);
                                            groupedMap[key].totalReturnAmount += ret.totalAmount || 0;
                                        });
                                    }

                                    if (new Date(b.date) < new Date(groupedMap[key].earliestDate)) groupedMap[key].earliestDate = b.date;
                                    if (b.dueDate && (!groupedMap[key].latestDueDate || new Date(b.dueDate) > new Date(groupedMap[key].latestDueDate))) {
                                        groupedMap[key].latestDueDate = b.dueDate;
                                    }
                                });

                                if (Object.keys(groupedMap).length === 0) {
                                    return <tr><td colSpan="9" style={{ textAlign: 'center', padding: '40px' }}>No records found</td></tr>;
                                }

                                return Object.values(groupedMap).map(group => (
                                    <React.Fragment key={group.id}>
                                        <tr className="PBILL-group-row">
                                            <td className="px-4 py-3">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <button 
                                                        className={`PBILL-toggle-btn ${expandedGroups[group.id] ? 'expanded' : ''}`}
                                                        onClick={(e) => { e.stopPropagation(); toggleGroup(group.id); }}
                                                        style={{ background: 'none', border: 'none', cursor: 'pointer', transition: 'transform 0.2s', transform: expandedGroups[group.id] ? 'rotate(180deg)' : 'rotate(0deg)' }}
                                                    >
                                                        <ChevronDown size={14} />
                                                    </button>
                                                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                                                        <span className="font-bold text-blue-600">
                                                            {group.vendor?.name}
                                                        </span>
                                                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '500', background: '#f1f5f9', padding: '2px 8px', borderRadius: '12px' }}>
                                                            ({group.bills.length} Total Bills)
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>-</td>
                                            <td>{group.vendor?.name}</td>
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
                                                <span className={`PBILL-status-pill ${group.balanceAmount === 0 ? 'paid' : 'pending'}`}>
                                                    {group.balanceAmount === 0 ? 'Paid' : 'Vendor Account'}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="PBILL-action-group">
                                                    <button className="PBILL-btn-icon view" onClick={() => handleVendorView(group)} title="View Vendor Statement"><Eye size={16} /></button>
                                                    {hasPermission('edit purchase bill') && (
                                                        <button className="PBILL-btn-icon edit" onClick={() => handleEdit(group.bills[0].id)} title="Quick Edit First"><Pencil size={16} /></button>
                                                    )}
                                                    {hasPermission('delete purchase bill') && (
                                                        <button className="PBILL-btn-icon delete" onClick={() => handleDelete(group.bills[0].id)} title="Quick Delete First"><Trash2 size={16} /></button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>

                                        {expandedGroups[group.id] && (
                                            <tr>
                                                <td colSpan="9" style={{ padding: '0', backgroundColor: '#ffffff' }}>
                                                    <div style={{ padding: '20px 30px'}}>
                                                        <div className="PBILL-sub-table-wrapper" style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                                                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                                                <thead style={{ background: '#f8fafc' }}>
                                                                    <tr>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>TYPE</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>DOC #</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>DATE</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>TOTAL</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>DUE</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'left' }}>STATUS</th>
                                                                        <th style={{ padding: '10px', fontSize: '0.75rem', textAlign: 'right' }}>ACTION</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {group.bills.map(pb => (
                                                                        <tr key={`pb-${pb.id}`} style={{ borderTop: '1px solid #f1f5f9' }}>
                                                                            <td style={{ padding: '10px', fontWeight: 'bold', color: '#64748b' }}>BILL</td>
                                                                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{pb.billNumber}</td>
                                                                            <td style={{ padding: '10px' }}>{new Date(pb.date).toLocaleDateString()}</td>
                                                                            <td style={{ padding: '10px' }}>{formatCurrency(pb.totalAmount)}</td>
                                                                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{formatCurrency(pb.balanceAmount)}</td>
                                                                            <td style={{ padding: '10px' }}>
                                                                                <span className={`PBILL-status-pill ${pb.status?.toLowerCase()}`}>{pb.status}</span>
                                                                            </td>
                                                                            <td style={{ padding: '10px', textAlign: 'right' }}>
                                                                                <div className="PBILL-action-group" style={{ justifyContent: 'flex-end' }}>
                                                                                    <button className="PBILL-btn-icon view" onClick={() => handleView(pb)}><Eye size={14} /></button>
                                                                                    {hasPermission('edit purchase bill') && (
                                                                                        <button className="PBILL-btn-icon edit" onClick={() => handleEdit(pb.id)}><Pencil size={14} /></button>
                                                                                    )}
                                                                                    {hasPermission('delete purchase bill') && (
                                                                                        <button className="PBILL-btn-icon delete" onClick={() => handleDelete(pb.id)}><Trash2 size={14} /></button>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                    {group.returns.map(pr => (
                                                                        <tr key={`pr-${pr.id}`} style={{ borderTop: '1px solid #f1f5f9', background: '#fff1f2' }}>
                                                                            <td style={{ padding: '10px', fontWeight: 'bold', color: '#be123c' }}>RETURN</td>
                                                                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{pr.returnNumber}</td>
                                                                            <td style={{ padding: '10px' }}>{new Date(pr.date).toLocaleDateString()}</td>
                                                                            <td style={{ padding: '10px', color: '#ef4444', fontWeight: 'bold' }}>-{formatCurrency(pr.totalAmount)}</td>
                                                                            <td style={{ padding: '10px' }}>-</td>
                                                                            <td style={{ padding: '10px' }}><span className="PBILL-status-pill" style={{ background: '#be123c', color: 'white' }}>Credited</span></td>
                                                                            <td style={{ padding: '10px', textAlign: 'right' }}>
                                                                                <button className="PBILL-btn-icon view" onClick={() => handleView(pr)}><Eye size={14} /></button>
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

            {/* Modal - ONLY FOR ADD/EDIT NOW */}
            {showAddModal && !isViewMode && (
                <div className="PBILL-modal-overlay">
                    <div className="PBILL-form-modal">
                        <div className="PBILL-modal-header no-print">
                            <div>
                                <h1 className="PBILL-modal-title">
                                    {editingId ? 'Edit Bill' : 'New Purchase Bill'}
                                </h1>
                                <p className="PBILL-modal-subtitle">Complete the fields below to finalize the bill</p>
                            </div>
                            <div className="PBILL-modal-actions">
                                <button className="PBILL-close-btn" onClick={() => setShowAddModal(false)}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="PBILL-modal-body">
                            <div className="PBILL-form-scroll-area">
                                <div className="PBILL-form-header-grid">
                                    {/* ... Form Content starts here ... */}
                                    <div className="PBILL-company-info-section">
                                        <div className="PBILL-logo-uploader">
                                            {companyDetails.logo ? (
                                                <img src={companyDetails.logo} alt="Logo" />
                                            ) : (
                                                <div className="PBILL-logo-placeholder">
                                                    <Plus size={24} />
                                                    <span>Upload Logo</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="PBILL-company-inputs">
                                            <input
                                                type="text"
                                                className="PBILL-input-brand"
                                                value={companyDetails.name}
                                                onChange={(e) => setCompanyDetails({ ...companyDetails, name: e.target.value })}
                                                placeholder="Company Name"
                                            />
                                            <input
                                                type="text"
                                                className="PBILL-input-sub"
                                                value={companyDetails.address}
                                                onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })}
                                                placeholder="Company Address"
                                            />
                                            <div className="PBILL-input-wrapper-row">
                                                <input
                                                    type="text"
                                                    className="PBILL-input-field"
                                                    value={companyDetails.email}
                                                    onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })}
                                                    placeholder="Email Address"
                                                />
                                                <input
                                                    type="text"
                                                    className="PBILL-input-field"
                                                    value={companyDetails.phone}
                                                    onChange={(e) => setCompanyDetails({ ...companyDetails, phone: e.target.value })}
                                                    placeholder="Phone Number"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="PBILL-meta-config-card">
                                        <div className="PBILL-meta-field">
                                            <label>Bill Number</label>
                                            <input type="text" value={billMeta.manualNo || nextBillNumber} onChange={(e) => setBillMeta({ ...billMeta, manualNo: e.target.value })} placeholder="Auto-Generated" />
                                        </div>
                                        <div className="PBILL-meta-field">
                                            <label>Date</label>
                                            <input type="date" value={billMeta.date} onChange={(e) => setBillMeta({ ...billMeta, date: e.target.value })} />
                                        </div>
                                        <div className="PBILL-meta-field">
                                            <label>Due Date</label>
                                            <input type="date" value={billMeta.dueDate} onChange={(e) => setBillMeta({ ...billMeta, dueDate: e.target.value })} />
                                        </div>
                                        <div className="PBILL-status-indicator">UNPAID</div>
                                    </div>
                                </div>

                                <div className="PBILL-vendor-section">
                                    <div className="PBILL-section-header">
                                        <label className="PBILL-field-label">Bill To Vendor</label>
                                    </div>
                                    <div className="PBILL-vendor-selection-box">
                                        <select
                                            className="PBILL-select-vendor"
                                            value={vendorId}
                                            onChange={(e) => setVendorId(e.target.value)}
                                            disabled={!!sourceData}
                                        >
                                            <option value="">Choose a Vendor...</option>
                                            {vendors.map(v => (
                                                <option key={v.id} value={v.id}>{v.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="PBILL-address-grid">
                                        {/* Billing Address Section */}
                                        <div className="PBILL-address-col">
                                            <div className="PBILL-address-header">
                                                <label className="PBILL-address-title">BILLING ADDRESS</label>
                                            </div>
                                            <div className="PBILL-address-inputs">
                                                <input
                                                    type="text"
                                                    placeholder="Billing Name"
                                                    value={billingAddress.name}
                                                    onChange={e => setBillingAddress({ ...billingAddress, name: e.target.value })}
                                                />
                                                <textarea
                                                    placeholder="Billing Address"
                                                    value={billingAddress.address}
                                                    onChange={e => setBillingAddress({ ...billingAddress, address: e.target.value })}
                                                />
                                                <div className="PBILL-input-row-3">
                                                    <input
                                                        type="text"
                                                        placeholder="City"
                                                        value={billingAddress.city}
                                                        onChange={e => setBillingAddress({ ...billingAddress, city: e.target.value })}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="State"
                                                        value={billingAddress.state}
                                                        onChange={e => setBillingAddress({ ...billingAddress, state: e.target.value })}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Zip"
                                                        value={billingAddress.zipCode}
                                                        onChange={e => setBillingAddress({ ...billingAddress, zipCode: e.target.value })}
                                                    />
                                                </div>
                                                <input
                                                    type="text"
                                                    placeholder="Country"
                                                    value={billingAddress.country}
                                                    onChange={e => setBillingAddress({ ...billingAddress, country: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        {/* Shipping Address Section */}
                                        <div className="PBILL-address-col">
                                            <div className="PBILL-address-header">
                                                <label className="PBILL-address-title">SHIP TO</label>
                                                <div className="PBILL-same-billing">
                                                    <input
                                                        type="checkbox"
                                                        id="sameBilling"
                                                        checked={shippingSameAsBilling}
                                                        onChange={e => setShippingSameAsBilling(e.target.checked)}
                                                    />
                                                    <label htmlFor="sameBilling">Same as billing</label>
                                                </div>
                                                {!shippingSameAsBilling && (
                                                    <select
                                                        className="PBILL-select-address-mini"
                                                        onChange={(e) => handleShippingAddressSelect(e.target.value)}
                                                    >
                                                        <option value="default">Default</option>
                                                        {vendorShippingAddresses.map(addr => (
                                                            <option key={addr.id} value={addr.id}>
                                                                {addr.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}
                                            </div>
                                            <div className={`PBILL-address-inputs ${shippingSameAsBilling ? 'disabled' : ''}`}>
                                                <input
                                                    type="text"
                                                    placeholder="Shipping Name"
                                                    value={shippingAddress.name}
                                                    onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, name: e.target.value })}
                                                    disabled={shippingSameAsBilling}
                                                />
                                                <textarea
                                                    placeholder="Shipping Address"
                                                    value={shippingAddress.address}
                                                    onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, address: e.target.value })}
                                                    disabled={shippingSameAsBilling}
                                                />
                                                <div className="PBILL-input-row-3">
                                                    <input
                                                        type="text"
                                                        placeholder="City"
                                                        value={shippingAddress.city}
                                                        onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, city: e.target.value })}
                                                        disabled={shippingSameAsBilling}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="State"
                                                        value={shippingAddress.state}
                                                        onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, state: e.target.value })}
                                                        disabled={shippingSameAsBilling}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Zip"
                                                        value={shippingAddress.zipCode}
                                                        onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, zipCode: e.target.value })}
                                                        disabled={shippingSameAsBilling}
                                                    />
                                                </div>
                                                <input
                                                    type="text"
                                                    placeholder="Country"
                                                    value={shippingAddress.country}
                                                    onChange={e => !shippingSameAsBilling && setShippingAddress({ ...shippingAddress, country: e.target.value })}
                                                    disabled={shippingSameAsBilling}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="PBILL-vendor-quick-meta">
                                        <div className="PBILL-meta-info-pill">
                                            <label>Email</label>
                                            <span>{vendors.find(v => v.id == vendorId)?.email || 'N/A'}</span>
                                        </div>
                                        <div className="PBILL-meta-info-pill">
                                            <label>Phone</label>
                                            <span>{vendors.find(v => v.id == vendorId)?.phone || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="PBILL-items-section">
                                    <div className="PBILL-section-header">
                                        <h3 className="PBILL-inner-title">Line Items</h3>
                                        <button className="PBILL-btn-add-line" onClick={addItem}>
                                            <Plus size={16} /> Add Line Item
                                        </button>
                                    </div>
                                    <div className="PBILL-table-container">
                                        <table className="PBILL-form-table">
                                            <thead>
                                                <tr>
                                                    <th>Item Details</th>
                                                    <th>Warehouse</th>
                                                    <th className="PBILL-w-80">Qty</th>
                                                    <th className="PBILL-w-120">Rate</th>
                                                    <th className="PBILL-w-80">Tax %</th>
                                                    <th className="PBILL-w-100">Disc.</th>
                                                    <th className="PBILL-w-140">Amount</th>
                                                    <th className="PBILL-w-50"></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items.map(item => (
                                                    <tr key={item.id}>
                                                        <td>
                                                            <select
                                                                className="PBILL-item-select"
                                                                value={item.productId || ''}
                                                                onChange={(e) => updateItem(item.id, 'productId', e.target.value)}
                                                            >
                                                                <option value="">Search Product...</option>
                                                                {products.map(p => (
                                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <select
                                                                className="PBILL-item-select"
                                                                value={item.warehouseId || ''}
                                                                onChange={(e) => updateItem(item.id, 'warehouseId', e.target.value)}
                                                            >
                                                                <option value="">Search Warehouse...</option>
                                                                {warehouses.map(w => (
                                                                    <option key={w.id} value={w.id}>{w.name}</option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <input type="number" className="PBILL-item-input center" value={item.qty} onChange={(e) => updateItem(item.id, 'qty', e.target.value)} />
                                                        </td>
                                                        <td>
                                                            <input type="number" className="PBILL-item-input right" value={item.rate} onChange={(e) => updateItem(item.id, 'rate', e.target.value)} />
                                                        </td>
                                                        <td>
                                                            <input type="number" className="PBILL-item-input center" value={item.tax} onChange={(e) => updateItem(item.id, 'tax', e.target.value)} />
                                                        </td>
                                                        <td>
                                                            <input type="number" className="PBILL-item-input center" value={item.discount} onChange={(e) => updateItem(item.id, 'discount', e.target.value)} />
                                                        </td>
                                                        <td>
                                                            <div className="PBILL-item-total">{formatCurrency(item.total)}</div>
                                                        </td>
                                                        <td className="PBILL-text-center">
                                                            <button className="PBILL-btn-remove" onClick={() => removeItem(item.id)}>
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="PBILL-footer-details">
                                    <div className="PBILL-left-col">
                                        <div className="PBILL-footer-block">
                                            <h3 className="PBILL-inner-title">Bank Details</h3>
                                            <div className="PBILL-bank-input-grid">
                                                <div className="PBILL-info-field">
                                                    <label>Account Holder</label>
                                                    <input type="text" value={bankDetails.accountName} onChange={e => setBankDetails({ ...bankDetails, accountName: e.target.value })} placeholder="Name on Account" />
                                                </div>
                                                <div className="PBILL-info-field">
                                                    <label>Account No.</label>
                                                    <input type="text" value={bankDetails.accountNo} onChange={e => setBankDetails({ ...bankDetails, accountNo: e.target.value })} placeholder="0000 0000 0000" />
                                                </div>
                                                <div className="PBILL-info-field">
                                                    <label>Bank Name</label>
                                                    <input type="text" value={bankDetails.bankName} onChange={e => setBankDetails({ ...bankDetails, bankName: e.target.value })} placeholder="HDFC / SBI / etc." />
                                                </div>
                                                <div className="PBILL-info-field">
                                                    <label>IFSC Code</label>
                                                    <input type="text" value={bankDetails.ifsc} onChange={e => setBankDetails({ ...bankDetails, ifsc: e.target.value })} placeholder="HDFC0001234" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="PBILL-footer-block">
                                            <h3 className="PBILL-inner-title">Additional Notes</h3>
                                            <textarea
                                                className="PBILL-notes-area"
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                placeholder="Terms, internal records, or shipping instructions..."
                                            ></textarea>
                                        </div>
                                    </div>

                                    <div className="PBILL-right-col">
                                        <div className="PBILL-summary-card">
                                            <div className="PBILL-summary-row">
                                                <span>Sub Total</span>
                                                <span>{formatCurrency(totals.subTotal)}</span>
                                            </div>
                                            <div className="PBILL-summary-row PBILL-discount">
                                                <span>Total Discount</span>
                                                <span>-{formatCurrency(totals.discount)}</span>
                                            </div>
                                            <div className="PBILL-summary-row">
                                                <span>Tax Amount</span>
                                                <span>{formatCurrency(totals.tax)}</span>
                                            </div>
                                            <div className="PBILL-summary-row PBILL-discount">
                                                <span>Overall Discount</span>
                                                <div className="PBILL-discount-input-group">
                                                    <input
                                                        type="number"
                                                        className="PBILL-discount-number-input"
                                                        value={overallDiscount}
                                                        onChange={(e) => setOverallDiscount(e.target.value)}
                                                    />
                                                    <select
                                                        className="PBILL-discount-type-select"
                                                        value={overallDiscountType}
                                                        onChange={(e) => setOverallDiscountType(e.target.value)}
                                                    >
                                                        <option value="percentage">%</option>
                                                        <option value="fixed">Amt</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="PBILL-summary-row PBILL-grand-total">
                                                <span>Grand Total</span>
                                                <span>{formatCurrency(totals.total)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="PBILL-form-actions">
                                    <button className="PBILL-btn-cancel" onClick={() => setShowAddModal(false)}>Discard changes</button>
                                    <button className="PBILL-btn-primary" onClick={handleSave}>
                                        {editingId ? 'Update Bill' : 'Confirm & Save Bill'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Source Selection Modal */}
            {
                showSourceModal && (
                    <div className="PBILL-modal-overlay">
                        <div className="PBILL-source-modal">
                            <div className="PBILL-source-header">
                                <h2 className="PBILL-source-title">{sourceStep === 'type' ? 'Select Invoice Source' : (selectedSourceType === 'po' ? 'Pick a Purchase Order' : 'Pick a Goods Receipt')}</h2>
                                <button className="PBILL-close-btn" onClick={() => setShowSourceModal(false)}><X size={18} /></button>
                            </div>
                            <div className="PBILL-source-body">
                                {sourceStep === 'type' ? (
                                    <div className="PBILL-source-grid">
                                        <div className="PBILL-src-card PBILL-manual" onClick={() => handleSourceTypeSelect('manual')}>
                                            <div className="PBILL-src-icon"><FilePlus size={24} /></div>
                                            <div className="PBILL-src-text">
                                                <h4>Direct Billing</h4>
                                                <p>Create a bill from scratch manually</p>
                                            </div>
                                        </div>
                                        <div className="PBILL-src-card PBILL-po" onClick={() => handleSourceTypeSelect('po')}>
                                            <div className="PBILL-src-icon"><ShoppingCart size={24} /></div>
                                            <div className="PBILL-src-text">
                                                <h4>From Purchase Order</h4>
                                                <p>Pull details from an existing PO</p>
                                            </div>
                                        </div>
                                        <div className="PBILL-src-card PBILL-grn" onClick={() => handleSourceTypeSelect('grn')}>
                                            <div className="PBILL-src-icon"><Truck size={24} /></div>
                                            <div className="PBILL-src-text">
                                                <h4>From Goods Receipt</h4>
                                                <p>Pull details from received goods</p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="PBILL-doc-list-wrapper">
                                        <div className="PBILL-source-filters flex gap-3 mb-4">
                                            <div className="PBILL-doc-search-mini flex-grow">
                                                <select
                                                    className="PBILL-vendor-filter-select w-full"
                                                    value={billFilterVendorId}
                                                    onChange={(e) => setBillFilterVendorId(e.target.value)}
                                                >
                                                    <option value="">All Vendors</option>
                                                    {vendors.map(v => {
                                                        const count = sourceDocs.filter(d => d.vendorId === v.id).length;
                                                        return (
                                                            <option key={v.id} value={v.id}>
                                                                {v.name} ({count} {selectedSourceType === 'po' ? 'Orders' : 'Receipts'})
                                                            </option>
                                                        );
                                                    })}
                                                </select>
                                            </div>
                                            <div className="PBILL-doc-search-mini flex-grow">
                                                <Search size={14} className="PBILL-doc-search-icon" />
                                                <input
                                                    type="text"
                                                    placeholder="Search by vendor, reference..."
                                                    value={sourceSearchTerm}
                                                    onChange={(e) => setSourceSearchTerm(e.target.value)}
                                                    autoFocus
                                                />
                                            </div>
                                        </div>
                                        {filteredSourceDocs.length === 0 ? (
                                            <div className="PBILL-empty-state">
                                                {sourceSearchTerm ? `No documents matching "${sourceSearchTerm}"` : 'No available documents found.'}
                                            </div>
                                        ) : (
                                            <div className="PBILL-doc-scroll">
                                                {filteredSourceDocs.map(doc => (
                                                    <div key={doc.id} className="PBILL-doc-item" onClick={() => handleSourceDocSelect(doc)}>
                                                        <div className="PBILL-doc-main">
                                                            <span className="PBILL-doc-ref">{doc.poNumber || doc.grnNumber || doc.billNumber || doc.id}</span>
                                                            <span className="PBILL-doc-date">{new Date(doc.createdAt || doc.date).toLocaleDateString()}</span>
                                                        </div>
                                                        <div className="PBILL-doc-sub">
                                                            <span>{doc.vendor?.name || 'Unknown Vendor'}</span>
                                                            <span className="PBILL-doc-price">{formatCurrency(doc.totalAmount || 0)}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        <button className="PBILL-back-link" onClick={() => {
                                            setSourceStep('type');
                                            setSourceSearchTerm('');
                                        }}>
                                            <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} /> Back to Selection
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Delete Confirmation Modal */}
            {
                showDeleteConfirm && (
                    <div className="PBILL-modal-overlay">
                        <div className="PBILL-delete-card">
                            <div className="PBILL-delete-icon"><Trash2 size={32} /></div>
                            <h3>Permanently Delete Bill?</h3>
                            <p>This action will remove the record and cannot be reversed. Linked ledger entries will be updated accordingly.</p>
                            <div className="PBILL-delete-actions">
                                <button className="PBILL-btn-alt" onClick={() => setShowDeleteConfirm(false)}>Keep it</button>
                                <button className="PBILL-btn-danger" onClick={confirmDelete}>Yes, Delete Bill</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default PurchaseBill;
