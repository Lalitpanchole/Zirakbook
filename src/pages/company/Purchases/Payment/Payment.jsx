import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Search, Plus, Pencil, Trash2, X,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Printer, Eye, Wallet, User
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useContext } from 'react';
import { AuthContext } from '../../../../context/AuthContext';
import './Payment.css';
import './PaymentReceiptView.css';
import './PaymentActionButtons.css';
import purchasePaymentService from '../../../../services/purchasePaymentService';
import purchaseBillService from '../../../../services/purchaseBillService';
import vendorService from '../../../../services/vendorService';
import ledgerService from '../../../../api/ledgerService';
import companyService from '../../../../api/companyService';
import GetCompanyId from '../../../../api/GetCompanyId';
import { CompanyContext } from '../../../../context/CompanyContext';
import { BASE_URL } from '../../../../api/axiosInstance';

const Payment = () => {
    const { hasPermission } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const sourceData = location.state?.sourceData;
    const targetPaymentId = location.state?.targetPaymentId;

    const { formatCurrency } = useContext(CompanyContext);

    // ── List state ──────────────────────────────────────────────
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // ── Dropdown data ────────────────────────────────────────────
    const [vendors, setVendors] = useState([]);
    const [allBills, setAllBills] = useState([]);   // all unpaid bills
    const [accounts, setAccounts] = useState([]);   // all ledger accounts

    // ── Modals ───────────────────────────────────────────────────
    const [showAddModal, setShowAddModal] = useState(false);
    const [showVendorSelect, setShowVendorSelect] = useState(false);
    const [showBillSelect, setShowBillSelect] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [isViewMode, setIsViewMode] = useState(false);
    const [viewPayment, setViewPayment] = useState(null);

    // ── Vendor / Bill selection searches ─────────────────────────
    const [vendorSearch, setVendorSearch] = useState('');
    const [billSearch, setBillSearch] = useState('');

    // ── Company details ──────────────────────────────────────────
    const [companyDetails, setCompanyDetails] = useState({
        name: 'My Company', address: '', email: '', phone: '', logo: null
    });

    // ── Form state ───────────────────────────────────────────────
    const [selectedVendorId, setSelectedVendorId] = useState('');
    const [selectedVendorName, setSelectedVendorName] = useState('');
    const [selectedBill, setSelectedBill] = useState(null);
    const [accountId, setAccountId] = useState('');
    const [amount, setAmount] = useState(0);
    const [paymentMeta, setPaymentMeta] = useState({
        manualNo: '', date: new Date().toISOString().split('T')[0], mode: 'Bank Transfer'
    });
    const [notes, setNotes] = useState('');

    // ── Initial load ─────────────────────────────────────────────
    useEffect(() => {
        fetchInitialData();
        fetchPayments();
    }, []);

    useEffect(() => {
        if (targetPaymentId && payments.length > 0) {
            const p = payments.find(pay => pay.id === targetPaymentId);
            if (p) {
                handleView(p);
                // Clear navigation state
                navigate(location.pathname, { replace: true, state: { ...location.state, targetPaymentId: undefined } });
            }
        }
    }, [targetPaymentId, payments]);

    // Handle source data auto-fill (from Bill page)
    useEffect(() => {
        if (sourceData && !editingId && allBills.length > 0) {
            const bill = allBills.find(b => b.id === parseInt(sourceData.billId));
            if (bill) {
                const vendor = vendors.find(v => v.id === bill.vendorId);
                setSelectedVendorId(bill.vendorId);
                setSelectedVendorName(vendor?.name || '');
                setSelectedBill(bill);
                setAmount(bill.balanceAmount || 0);
            }
            setShowAddModal(true);
        }
    }, [sourceData, editingId, allBills]);

    const fetchInitialData = async () => {
        try {
            const companyId = GetCompanyId();
            const [vendorRes, billRes, ledgerRes, companyRes] = await Promise.all([
                vendorService.getAllVendors(companyId),
                purchaseBillService.getBills(companyId),
                ledgerService.getAll(companyId),
                companyId ? companyService.getById(companyId) : Promise.resolve(null)
            ]);

            setVendors(vendorRes.data || vendorRes || []);

            if (billRes.success) {
                setAllBills(billRes.data.filter(b => b.balanceAmount > 0));
            }

            if (ledgerRes.data) {
                const allLeds = ledgerRes.data.data || ledgerRes.data || [];
                // Only show Asset accounts for payment credit
                setAccounts(allLeds.filter(l => l.accountgroup?.type === 'ASSETS'));
            }

            if (companyRes?.data) {
                setCompanyDetails(companyRes.data);
                if (!editingId && !sourceData) {
                    setNotes(companyRes.data.notes || '');
                }
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to load data');
        }
    };

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const companyId = GetCompanyId();
            const res = await purchasePaymentService.getPayments(companyId);
            setPayments(res.data || res || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // ── Filtered / derived data ──────────────────────────────────
    const filteredPayments = useMemo(() => {
        return payments.filter(p => {
            const q = searchTerm.toLowerCase();
            const matchSearch = !q ||
                p.paymentNumber?.toLowerCase().includes(q) ||
                p.vendor?.name?.toLowerCase().includes(q) ||
                p.purchasebill?.billNumber?.toLowerCase().includes(q);
            const dateObj = new Date(p.date);
            const matchStart = !startDate || dateObj >= new Date(startDate);
            const matchEnd = !endDate || dateObj <= new Date(endDate);
            return matchSearch && matchStart && matchEnd;
        });
    }, [payments, searchTerm, startDate, endDate]);

    const filteredVendors = useMemo(() =>
        vendors.filter(v =>
            v.name?.toLowerCase().includes(vendorSearch.toLowerCase()) ||
            v.email?.toLowerCase().includes(vendorSearch.toLowerCase()) ||
            v.phone?.toLowerCase().includes(vendorSearch.toLowerCase())
        ),
        [vendors, vendorSearch]);

    // Bills for the selected vendor
    const vendorBills = useMemo(() =>
        allBills.filter(b => b.vendorId === parseInt(selectedVendorId)),
        [allBills, selectedVendorId]);

    // Filtered by search term
    const filteredVendorBills = useMemo(() => {
        if (!billSearch.trim()) return vendorBills;
        const q = billSearch.toLowerCase();
        return vendorBills.filter(b =>
            b.billNumber?.toLowerCase().includes(q)
        );
    }, [vendorBills, billSearch]);

    // Group all ledger accounts by account group
    const groupedAccounts = useMemo(() => {
        return accounts.reduce((acc, ledger) => {
            const group = ledger.accountgroup?.name || 'Other Accounts';
            if (!acc[group]) acc[group] = [];
            acc[group].push(ledger);
            return acc;
        }, {});
    }, [accounts]);

    // ── Handlers ─────────────────────────────────────────────────
    const resetForm = () => {
        setEditingId(null);
        setSelectedVendorId('');
        setSelectedVendorName('');
        setSelectedBill(null);
        setAccountId('');
        setAmount(0);
        setVendorSearch('');
        setBillSearch('');
        setPaymentMeta({ manualNo: '', date: new Date().toISOString().split('T')[0], mode: 'Bank Transfer' });
        setNotes(companyDetails.notes || '');
    };

    const handleAddNew = () => {
        resetForm();
        setShowVendorSelect(true);
        setShowBillSelect(false);
        setShowAddModal(true);
    };

    const handleSelectVendor = (vendor) => {
        setSelectedVendorId(vendor.id);
        setSelectedVendorName(vendor.name);
        setSelectedBill(null);
        setAmount(0);
        setVendorSearch('');
        setBillSearch('');
        setShowVendorSelect(false);
        setShowBillSelect(true);
    };

    const handleSelectBill = (bill) => {
        setSelectedBill(bill);
        setAmount(bill.balanceAmount);
        setNotes(`Payment for Bill #${bill.billNumber}${companyDetails.notes ? '\n\n' + companyDetails.notes : ''}`);
        setShowBillSelect(false);
    };

    const handleEdit = (id) => {
        const p = payments.find(pay => pay.id === id);
        if (p) {
            resetForm();
            setEditingId(id);
            setSelectedVendorId(p.vendorId);
            setSelectedVendorName(p.vendor?.name || '');
            setSelectedBill(p.purchasebill || null);
            setAmount(p.amount);
            setAccountId(p.cashBankAccountId || '');
            setPaymentMeta({
                manualNo: p.paymentNumber,
                date: p.date?.split('T')[0] || new Date().toISOString().split('T')[0],
                mode: p.paymentMode || 'Bank Transfer'
            });
            setNotes(p.notes || '');
            setShowVendorSelect(false);
            setShowBillSelect(false);
            setShowAddModal(true);
        }
    };

    const handleView = async (payment) => {
        try {
            const companyId = GetCompanyId();
            const res = await purchasePaymentService.getPaymentById(payment.id, companyId);
            setViewPayment(res?.data || payment);
            setIsViewMode(true);
        } catch {
            setViewPayment(payment);
            setIsViewMode(true);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDelete = (id) => { setDeleteId(id); setShowDeleteConfirm(true); };

    const confirmDelete = async () => {
        try {
            const companyId = GetCompanyId();
            await purchasePaymentService.deletePayment(deleteId, companyId);
            toast.success('Payment deleted');
            fetchPayments();
        } catch (e) { console.error(e); }
        setShowDeleteConfirm(false);
        setDeleteId(null);
    };

    const handleSave = async () => {
        if (!selectedVendorId) { toast.error('Please select a vendor'); return; }
        if (!amount || amount <= 0) { toast.error('Please enter a valid amount'); return; }

        const companyId = GetCompanyId();
        const payload = {
            paymentNumber: paymentMeta.manualNo || `PAY-${Date.now()}`,
            vendorId: parseInt(selectedVendorId),
            purchaseBillId: selectedBill ? parseInt(selectedBill.id) : null,
            cashBankAccountId: accountId ? parseInt(accountId) : null,
            date: paymentMeta.date,
            amount: parseFloat(amount),
            paymentMode: paymentMeta.mode,
            companyId,
            notes
        };

        try {
            if (editingId) {
                await purchasePaymentService.updatePayment(editingId, payload, companyId);
                toast.success('Payment updated');
            } else {
                await purchasePaymentService.createPayment(payload);
                toast.success('Payment recorded');
            }
            setShowAddModal(false);
            resetForm();
            fetchPayments();
        } catch (error) {
            console.error(error);
            toast.error(error.message || 'Failed to save payment');
        }
    };

    const purchaseProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'purchase-order', label: 'Purchase Order', icon: ShoppingCart, status: 'completed' },
        { id: 'grn', label: 'Goods Receipt', icon: Truck, status: 'completed' },
        { id: 'bill', label: 'Bill', icon: Receipt, status: 'completed' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'active' },
    ];

    const selectedVendorObj = vendors.find(v => v.id === parseInt(selectedVendorId));

    return (
        <div className="PurchasePayment-page">

            {/* ── Page Header ── */}
            <div className="PurchasePayment-header">
                <div>
                    <h1 className="PurchasePayment-title">Purchase Payments</h1>
                    <p className="PurchasePayment-subtitle">Record and track vendor payments</p>
                </div>
                {hasPermission('create purchase payment') && (
                    <button className="PurchasePayment-btn-add" onClick={handleAddNew}>
                        <Plus size={18} /> Record Payment
                    </button>
                )}
            </div>

            {/* ── Process Tracker ── */}
            <div className="PurchasePayment-tracker-card">
                <div className="PurchasePayment-tracker-wrapper">
                    {purchaseProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`tracker-step ${step.status}`}>
                                <div className="PurchasePayment-step-icon">
                                    <step.icon size={20} />
                                    {step.status === 'completed' && <CheckCircle2 className="status-badge" size={14} />}
                                    {step.status === 'active' && <Clock className="status-badge" size={14} />}
                                </div>
                                <span className="PurchasePayment-step-label">{step.label}</span>
                            </div>
                            {index < purchaseProcess.length - 1 && (
                                <div className={`tracker-divider ${purchaseProcess[index + 1].status !== 'pending' ? 'active' : ''}`}>
                                    <ArrowRight size={16} />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            {/* ── Table Card ── */}
            <div className="PurchasePayment-table-card">

                {/* Search + Date Filters */}
                <div className="PurchasePayment-table-controls">
                    <div className="PurchasePayment-search-control">
                        <Search size={18} className="PurchasePayment-search-icon" />
                        <input
                            type="text"
                            placeholder="Search by payment no, vendor, bill…"
                            className="PurchasePayment-search-input"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="PurchasePayment-filter-group">
                        <div className="PurchasePayment-filter-item">
                            <span className="text-sm text-gray-500">From:</span>
                            <input type="date" className="PurchasePayment-filter-date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>
                        <div className="PurchasePayment-filter-item">
                            <span className="text-sm text-gray-500">To:</span>
                            <input type="date" className="PurchasePayment-filter-date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                    </div>
                </div>

                <div className="PurchasePayment-table-container">
                    <table className="PurchasePayment-table">
                        <thead>
                            <tr>
                                <th>PAYMENT ID</th>
                                <th>VENDOR</th>
                                <th>BILL REF</th>
                                <th>DATE</th>
                                <th>MODE</th>
                                <th>AMOUNT</th>
                                <th>STATUS</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="8" className="text-center p-4">Loading...</td></tr>
                            ) : filteredPayments.length === 0 ? (
                                <tr><td colSpan="8" className="text-center p-4">No payments found</td></tr>
                            ) : (
                                filteredPayments.map(p => (
                                    <tr key={p.id}>
                                        <td className="PurchasePayment-id-text">#{p.paymentNumber}</td>
                                        <td className="PurchasePayment-vendor-text">{p.vendor?.name}</td>
                                        <td>{p.purchasebill?.billNumber || '-'}</td>
                                        <td>{new Date(p.date).toLocaleDateString()}</td>
                                        <td><span className="PurchasePayment-mode-badge">{p.paymentMode}</span></td>
                                        <td className="PurchasePayment-amount-text">{formatCurrency(p.amount)}</td>
                                        <td><span className="PurchasePayment-status-pill completed">Completed</span></td>
                                        <td className="text-right">
                                            <div className="PurchasePayment-action-buttons">
                                                <button className="PurchasePayment-btn-icon view" title="View" onClick={() => handleView(p)}><Eye size={16} /></button>
                                                {hasPermission('edit purchase payment') && (
                                                    <button className="PurchasePayment-btn-icon edit" title="Edit" onClick={() => handleEdit(p.id)}><Pencil size={16} /></button>
                                                )}
                                                {hasPermission('delete purchase payment') && (
                                                    <button className="PurchasePayment-btn-icon delete" title="Delete" onClick={() => handleDelete(p.id)}><Trash2 size={16} /></button>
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

            {/* ══════════════════════════════════════
                ADD / EDIT MODAL
            ══════════════════════════════════════ */}
            {showAddModal && (
                <div className="PurchasePayment-modal-overlay">
                    <div className="PurchasePayment-modal-container">

                        {/* Header */}
                        <div className="PurchasePayment-modal-header">
                            <div className="PurchasePayment-modal-title-area">
                                <h2>{editingId ? 'Edit Payment' : 'Record Payment'}</h2>
                                <p>Log payment against a vendor bill</p>
                            </div>
                            <button className="PurchasePayment-close-x" onClick={() => { setShowAddModal(false); resetForm(); }}>
                                <X size={24} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="PurchasePayment-modal-body">

                            {/* ── STEP 1: Vendor Selection ── */}
                            {showVendorSelect && (
                                <div className="PurchasePayment-selection-container">
                                    <div className="PurchasePayment-modal-section-header">
                                        <h3 className="PurchasePayment-text-sm font-bold PurchasePayment-text-gray-700">Select Vendor</h3>
                                        <div className="PurchasePayment-selection-search">
                                            <Search size={14} />
                                            <input
                                                type="text"
                                                placeholder="Search vendor…"
                                                value={vendorSearch}
                                                onChange={e => setVendorSearch(e.target.value)}
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                    <div className="PurchasePayment-customer-grid">
                                        {filteredVendors.map(v => (
                                            <div key={v.id} className="PurchasePayment-selection-card" onClick={() => handleSelectVendor(v)}>
                                                <div className="PurchasePayment-selection-card-icon">
                                                    <User size={20} />
                                                </div>
                                                <div className="PurchasePayment-selection-card-info">
                                                    <div className="PurchasePayment-selection-card-title">{v.name}</div>
                                                    <div className="PurchasePayment-selection-card-subtitle">{v.email || v.phone || 'No contact info'}</div>
                                                </div>
                                            </div>
                                        ))}
                                        {filteredVendors.length === 0 && <div className="PurchasePayment-no-results">No vendors found</div>}
                                    </div>
                                </div>
                            )}

                            {/* ── STEP 2: Bill Selection ── */}
                            {showBillSelect && (
                                <div className="PurchasePayment-selection-container">
                                    <div className="PurchasePayment-modal-section-header">
                                        <h3 className="PurchasePayment-text-sm font-bold PurchasePayment-text-gray-700">
                                            Select Unpaid Bill for <span style={{ color: '#3b82f6' }}>{selectedVendorName}</span>
                                        </h3>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div className="PurchasePayment-selection-search">
                                                <Search size={14} />
                                                <input
                                                    type="text"
                                                    placeholder="Search bill no…"
                                                    value={billSearch}
                                                    onChange={e => setBillSearch(e.target.value)}
                                                    autoFocus
                                                />
                                            </div>
                                            <button className="PurchasePayment-btn-text" onClick={() => { setShowVendorSelect(true); setShowBillSelect(false); setBillSearch(''); }}>Change Vendor</button>
                                        </div>
                                    </div>
                                    <div className="PurchasePayment-invoice-grid">
                                        {filteredVendorBills.map(bill => (
                                            <div key={bill.id} className="PurchasePayment-selection-card PurchasePayment-invoice-card" onClick={() => handleSelectBill(bill)}>
                                                <div className="PurchasePayment-selection-card-info">
                                                    <div className="PurchasePayment-selection-card-title">{bill.billNumber}</div>
                                                    <div className="PurchasePayment-selection-card-subtitle">Date: {new Date(bill.date).toLocaleDateString()}</div>
                                                </div>
                                                <div className="PurchasePayment-selection-card-action text-right">
                                                    <div className="PurchasePayment-amount-label">Due</div>
                                                    <div className="PurchasePayment-amount-value">{formatCurrency(bill.balanceAmount)}</div>
                                                </div>
                                            </div>
                                        ))}
                                        {filteredVendorBills.length === 0 && (
                                            <div className="PurchasePayment-no-results">
                                                {billSearch ? `No bills matching "${billSearch}"` : 'No unpaid bills for this vendor'}
                                            </div>
                                        )}
                                    </div>
                                    <div className="PurchasePayment-selection-footer mt-4">
                                        <button className="PurchasePayment-btn-secondary w-full" onClick={() => setShowBillSelect(false)}>
                                            Continue without linking to a bill
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ── FORM (after vendor/bill chosen or editing) ── */}
                            {!showVendorSelect && !showBillSelect && (
                                <div className="PurchasePayment-form-body">

                                    {/* Company info strip */}
                                    <div className="PurchasePayment-company-info-readonly">
                                        {companyDetails.logo ? (
                                            <img src={companyDetails.logo} alt="Logo" className="PurchasePayment-company-logo-fixed" />
                                        ) : (
                                            <div className="PurchasePayment-logo-placeholder-fixed">ZB</div>
                                        )}
                                        <div className="PurchasePayment-brand-details">
                                            <h4 className="PurchasePayment-company-name">{companyDetails.name}</h4>
                                            <p className="PurchasePayment-company-address">{companyDetails.address}</p>
                                            <div className="PurchasePayment-company-contact">
                                                <span>{companyDetails.email}</span>
                                                {companyDetails.email && companyDetails.phone && <span className="PurchasePayment-contact-separator">•</span>}
                                                <span>{companyDetails.phone}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Linked bill indicator */}
                                    {selectedBill && (
                                        <div className="PurchasePayment-linked-indicator PurchasePayment-mb-6">
                                            <Wallet size={16} /> Paying against Bill <strong>{selectedBill.billNumber}</strong>
                                            {!editingId && (
                                                <button className="PurchasePayment-change-link-btn" onClick={() => { setShowBillSelect(true); }}>Change Bill</button>
                                            )}
                                        </div>
                                    )}

                                    {/* Vendor display */}
                                    {selectedVendorObj && (
                                        <div className="PurchasePayment-vendor-card" style={{ marginBottom: '1.25rem' }}>
                                            <div className="PurchasePayment-avatar">
                                                {selectedVendorObj.profileImage ? (
                                                    <img
                                                        src={selectedVendorObj.profileImage.startsWith('http') ? selectedVendorObj.profileImage : `${BASE_URL}/${selectedVendorObj.profileImage.replace(/\\/g, '/')}`}
                                                        alt="Vendor"
                                                    />
                                                ) : (
                                                    <div className="text-2xl font-bold text-gray-300">
                                                        {selectedVendorObj.name?.charAt(0) || 'V'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="PurchasePayment-vendor-info">
                                                <h3>{selectedVendorObj.name}</h3>
                                                <div className="PurchasePayment-vendor-meta">
                                                    <span>{selectedVendorObj.billingAddress || 'No address'}</span>
                                                    <span>{selectedVendorObj.email} {selectedVendorObj.phone ? '• ' + selectedVendorObj.phone : ''}</span>
                                                    <div className="mt-2" style={{ color: '#1e293b', fontWeight: '700' }}>
                                                        Vendor Balance: {formatCurrency(selectedVendorObj.ledger?.currentBalance || 0)}
                                                    </div>
                                                </div>
                                            </div>
                                            {!editingId && (
                                                <button
                                                    className="PurchasePayment-btn-text"
                                                    style={{ marginLeft: 'auto', alignSelf: 'center' }}
                                                    onClick={() => { setShowVendorSelect(true); }}
                                                >
                                                    Change Vendor
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* ── Form Grid ── */}
                                    <div className="PurchasePayment-form-grid">

                                        <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Vendor Name</label>
                                            <input
                                                type="text"
                                                className="PurchasePayment-input font-medium"
                                                value={selectedVendorName}
                                                disabled
                                            />
                                        </div>

                                        <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Payment Date</label>
                                            <input
                                                type="date"
                                                value={paymentMeta.date}
                                                onChange={e => setPaymentMeta({ ...paymentMeta, date: e.target.value })}
                                                className="PurchasePayment-input font-medium"
                                            />
                                        </div>

                                        {/* <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Payment Mode</label>
                                            <select
                                                className="PurchasePayment-select font-medium"
                                                value={paymentMeta.mode}
                                                onChange={e => setPaymentMeta({ ...paymentMeta, mode: e.target.value })}
                                            >
                                                <option>Bank Transfer</option>
                                                <option>UPI</option>
                                                <option>Online</option>
                                                <option>Cash</option>
                                                <option>Credit Card</option>
                                                <option>Cheque</option>
                                            </select>
                                        </div> */}

                                        {/* Credit To Account — all ledgers grouped */}
                                        <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Credit To Account</label>
                                            <select
                                                className="PurchasePayment-select font-medium"
                                                value={accountId}
                                                onChange={e => setAccountId(e.target.value)}
                                            >
                                                <option value="">Select Account…</option>
                                                {Object.entries(groupedAccounts).sort().map(([groupName, groupLedgers]) => (
                                                    <optgroup key={groupName} label={groupName}>
                                                        {groupLedgers.map(acc => (
                                                            <option key={acc.id} value={acc.id}>
                                                                {acc.name} ({formatCurrency(acc.currentBalance)})
                                                            </option>
                                                        ))}
                                                    </optgroup>
                                                ))}
                                            </select>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                                                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                                    Select the account to credit this payment against.
                                                </div>
                                                {accountId && accounts.find(a => a.id === parseInt(accountId)) && (
                                                    <div style={{ fontSize: '0.75rem', color: '#1e293b', fontWeight: '600' }}>
                                                        Balance: {formatCurrency(accounts.find(a => a.id === parseInt(accountId)).currentBalance)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Reference ID / Check No.</label>
                                            <input
                                                type="text"
                                                value={paymentMeta.manualNo}
                                                placeholder="e.g. TRN-12345678"
                                                onChange={e => setPaymentMeta({ ...paymentMeta, manualNo: e.target.value })}
                                                className="PurchasePayment-input font-medium"
                                            />
                                        </div>

                                        <div className="PurchasePayment-form-group">
                                            <label className="PurchasePayment-label">Amount Paid</label>
                                            <input
                                                type="number"
                                                className="PurchasePayment-input font-bold text-lg"
                                                value={amount}
                                                onChange={e => setAmount(e.target.value)}
                                            />
                                        </div>

                                        <div className="PurchasePayment-form-group full-width">
                                            <label className="PurchasePayment-label">Notes</label>
                                            <textarea
                                                className="PurchasePayment-textarea"
                                                placeholder="Add internal notes or remarks…"
                                                value={notes}
                                                onChange={e => setNotes(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        {!showVendorSelect && !showBillSelect && (
                            <div className="PurchasePayment-modal-footer">
                                <button className="PurchasePayment-btn PurchasePayment-btn-print" onClick={handlePrint}>
                                    <Printer size={18} /> Print Receipt
                                </button>
                                <button className="PurchasePayment-btn PurchasePayment-btn-cancel" onClick={() => { setShowAddModal(false); resetForm(); }}>
                                    Cancel
                                </button>
                                <button className="PurchasePayment-btn PurchasePayment-btn-save" onClick={handleSave}>
                                    {editingId ? 'Update Payment' : 'Save Payment'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════
                VIEW MODE MODAL
            ══════════════════════════════════════ */}
            {isViewMode && viewPayment && (
                <div className="pp-view-modal-overlay">
                    <div className="pp-view-modal-container">

                        {/* Modal Header */}
                        <div className="pp-view-modal-header no-print">
                            <h1 className="pp-view-modal-title">View Payment</h1>
                            <div className="pp-view-modal-actions">
                                <button className="pp-view-btn-print" onClick={handlePrint}>
                                    <Printer size={16} /> Print Receipt
                                </button>
                                <button className="pp-view-close-btn" onClick={() => setIsViewMode(false)}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Modal Scrollable Body */}
                        <div className="pp-view-modal-body">
                            <div className="pp-receipt-view-container" id="payment-print-area">

                                {/* ── Receipt Header: Company + Payment Title ── */}
                                <div className="pp-receipt-header">
                                    <div className="pp-receipt-company-section">
                                        {companyDetails.logo && (
                                            <div className="pp-receipt-logo">
                                                <img src={companyDetails.logo} alt="Company Logo" />
                                            </div>
                                        )}
                                        <div className="pp-receipt-company-details">
                                            <h2 className="pp-receipt-company-name">{companyDetails.name || 'Your Company'}</h2>
                                            {companyDetails.email && <p className="pp-receipt-company-text">{companyDetails.email}</p>}
                                            {companyDetails.phone && <p className="pp-receipt-company-text">{companyDetails.phone}</p>}
                                            {companyDetails.address && <p className="pp-receipt-company-text">{companyDetails.address}</p>}
                                        </div>
                                    </div>
                                    <div className="pp-receipt-meta-section">
                                        <h1 className="pp-receipt-title">RECEIPT</h1>
                                        <div className="pp-receipt-meta-details">
                                            <p>
                                                <span className="pp-receipt-meta-label">Receipt No:</span>
                                                {viewPayment.paymentNumber}
                                            </p>
                                            <p>
                                                <span className="pp-receipt-meta-label">Payment Date:</span>
                                                {new Date(viewPayment.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                                            </p>
                                            {viewPayment.purchasebill?.billNumber && (
                                                <p>
                                                    <span className="pp-receipt-meta-label">Invoice Ref:</span>
                                                    #{viewPayment.purchasebill.billNumber}
                                                </p>
                                            )}
                                        </div>
                                        <div className="pp-receipt-qr-code">
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(viewPayment.paymentNumber || 'Payment')}`}
                                                alt="QR"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="PurchasePayment-divider" style={{ margin: '20px 0', borderTop: '1px solid #e2e8f0' }}></div>

                                {/* ── Vendor + Payment Summary ── */}
                                <div className="pp-receipt-addresses">
                                    <div className="pp-receipt-bill-to">
                                        <h3 className="pp-receipt-section-title">RECEIVED FROM:</h3>
                                        <p className="pp-receipt-vendor-name">{viewPayment.vendor?.name || '—'}</p>
                                        {viewPayment.vendor?.city && <p className="pp-receipt-vendor-address">{viewPayment.vendor.city}</p>}
                                        {[viewPayment.vendor?.city, viewPayment.vendor?.state].filter(Boolean).length > 0 && (
                                            <p className="pp-receipt-vendor-city">
                                                {[viewPayment.vendor?.city, viewPayment.vendor?.state].filter(Boolean).join(' ')}
                                            </p>
                                        )}
                                    </div>
                                    <div className="pp-receipt-ship-to">
                                        <h3 className="pp-receipt-section-title" style={{ textAlign: 'right' }}>PAYMENT SUMMARY:</h3>
                                        <p className="pp-receipt-vendor-address" style={{ textAlign: 'right' }}>
                                            <span style={{ color: '#64748b' }}>Payment Mode:</span> {viewPayment.paymentMode || 'BANK'}
                                        </p>
                                        <p className="pp-receipt-vendor-address" style={{ textAlign: 'right' }}>
                                            <span style={{ color: '#64748b' }}>Ref No:</span> {viewPayment.referenceNo || '1200'}
                                        </p>
                                    </div>
                                </div>

                                {/* ── Satisfaction Banner ── */}
                                <div className="pp-receipt-satisfaction-banner">
                                    <p className="pp-receipt-satisfaction-text">
                                        The sum of {formatCurrency(viewPayment.amount)} was received in full satisfaction of the mentioned account.
                                    </p>
                                    <span className="pp-receipt-satisfaction-amount">{formatCurrency(viewPayment.amount)}</span>
                                </div>

                                {/* ── Applied To Bill Section ── */}
                                <div className="pp-receipt-applied-section">
                                    <h3 className="pp-receipt-section-title">APPLIED TO BILL:</h3>
                                    <table className="pp-receipt-table">
                                        <thead>
                                            <tr>
                                                <th>Bill Number</th>
                                                <th>Bill Date</th>
                                                <th>Bill Amount</th>
                                                <th style={{ textAlign: 'right' }}>Balance After Payment</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td>{viewPayment.purchasebill?.billNumber || '—'}</td>
                                                <td>
                                                    {viewPayment.purchasebill?.date
                                                        ? new Date(viewPayment.purchasebill.date).toLocaleDateString()
                                                        : '—'
                                                    }
                                                </td>
                                                <td>{formatCurrency(viewPayment.amount)}</td>
                                                <td style={{ textAlign: 'right' }}>-{formatCurrency(0)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* ── Footer Section with Remarks and Signature ── */}
                                <div className="pp-receipt-footer-details">
                                    <div className="pp-receipt-remarks-title">Remarks / Notes:</div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <div className="pp-receipt-remarks-content">
                                            This accounting software is designed to assist users in managing financial data such as invoices, expenses, payments, reports, and tax-related records. All information and reports generated by the system depend on the data entered by the user, and users should verify details before final submission. The software may receive updates, improvements, or feature changes to enhance performance, accuracy, and security. Regular data backups are recommended to avoid potential data loss.
                                        </div>
                                        <div className="pp-receipt-signature-section">
                                            <div className="pp-receipt-signature-line"></div>
                                            <div className="pp-receipt-signature-label">AUTHORIZED SIGNATURE</div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Delete Confirmation ── */}
            {showDeleteConfirm && (
                <div className="PurchasePayment-delete-modal-overlay">
                    <div className="PurchasePayment-delete-box">
                        <div className="PurchasePayment-delete-header">
                            <h3 className="PurchasePayment-delete-title"><Trash2 size={20} /> Delete Payment?</h3>
                            <button className="PurchasePayment-delete-close-x" onClick={() => setShowDeleteConfirm(false)}><X size={20} /></button>
                        </div>
                        <div className="PurchasePayment-delete-body">
                            <p>Are you sure you want to delete this payment record? This action cannot be undone and will affect your ledger balances.</p>
                        </div>
                        <div className="PurchasePayment-delete-footer">
                            <button className="PurchasePayment-delete-btn-cancel" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
                            <button className="PurchasePayment-delete-btn-confirm" onClick={confirmDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Payment;
