import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Search, Plus, Eye, Pencil, Trash2, X, ChevronDown,
    FileText, ShoppingCart, Truck, Receipt, CreditCard,
    CheckCircle2, Clock, ArrowRight, Download, Send, Printer,
    Wallet
} from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '../../../../context/AuthContext';
import './Payment.css';
import salesReceiptService from '../../../../api/salesReceiptService';
import salesInvoiceService from '../../../../api/salesInvoiceService';
import customerService from '../../../../api/customerService';
import ledgerService from '../../../../api/ledgerService';
import companyService from '../../../../api/companyService';
import GetCompanyId from '../../../../api/GetCompanyId';
import { CompanyContext } from '../../../../context/CompanyContext';

const Payment = () => {
    // --- State Management ---
    const { formatCurrency } = useContext(CompanyContext);
    const { hasPermission } = useContext(AuthContext);
    const [receipts, setReceipts] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [allLedgers, setAllLedgers] = useState([]); // Store all fetched ledgers
    const [ledgers, setLedgers] = useState([]); // Filtered ledgers for dropdown
    const [loading, setLoading] = useState(true);

    // List Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [showAddModal, setShowAddModal] = useState(false);
    const [showInvoiceSelect, setShowInvoiceSelect] = useState(false);
    const [showCustomerSelect, setShowCustomerSelect] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [customerSearch, setCustomerSearch] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState(null);

    // Edit & Delete State
    const [isEditMode, setIsEditMode] = useState(false);
    const [isViewMode, setIsViewMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [currentPayment, setCurrentPayment] = useState(null);

    // Form State
    const [customerId, setCustomerId] = useState('');
    const [customerLedgerId, setCustomerLedgerId] = useState(null);
    const [customerName, setCustomerName] = useState('');
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
    const [paymentMode, setPaymentMode] = useState('BANK');
    const [amountReceived, setAmountReceived] = useState(0);
    const [reference, setReference] = useState('');
    const [bankLedgerId, setBankLedgerId] = useState('');
    const [notes, setNotes] = useState('');

    const location = useLocation();
    const navigate = useNavigate();

    // Initial Fetch
    useEffect(() => {
        fetchData();
        fetchDropdowns();
        fetchCompanyDetails();
    }, []);



    const [companyDetails, setCompanyDetails] = useState({
        name: 'Zirak Books', address: '', email: '', phone: '', logo: null, notes: '', showQr: true
    });

    const fetchCompanyDetails = async () => {
        try {
            const companyId = GetCompanyId();
            if (companyId) {
                const res = await companyService.getById(companyId);
                const data = res.data;
                setCompanyDetails({
                    name: data.name || 'Zirak Books',
                    address: data.address || '',
                    email: data.email || '',
                    phone: data.phone || '',
                    logo: data.logo || null,
                    notes: data.notes || '',
                    showQr: data.showQrCode !== undefined ? data.showQrCode : true
                });
            }
        } catch (error) {
            console.error('Error fetching company details:', error);
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const companyId = GetCompanyId();
            const response = await salesReceiptService.getAll(companyId);
            if (response.data.success) {
                setReceipts(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching receipts:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDropdowns = async () => {
        try {
            const companyId = GetCompanyId();
            const [invRes, ledgerRes, custRes] = await Promise.all([
                salesInvoiceService.getAll(companyId),
                ledgerService.getAll(companyId),
                customerService.getAll(companyId)
            ]);
            if (invRes.data.success) {
                setInvoices(invRes.data.data.filter(inv => inv.balanceAmount > 0));
            }
            if (ledgerRes.data.success) {
                setAllLedgers(ledgerRes.data.data);
                setLedgers(ledgerRes.data.data); // Default show all
            }
            if (custRes.data.success) {
                setCustomers(custRes.data.data);
            }
        } catch (error) {
            console.error('Error fetching dropdowns:', error);
        }
    };

    React.useEffect(() => {
        if (allLedgers.length > 0) {
            // Only show Asset accounts for payment deposit
            const assetLedgers = allLedgers.filter(l => l.accountgroup?.type === 'ASSETS');
            setLedgers(assetLedgers);

            // Auto-select if only one option is available
            if (assetLedgers.length === 1) {
                setBankLedgerId(assetLedgers[0].id);
            }
        }
    }, [allLedgers]);

    const filteredReceipts = receipts.filter(rec => {
        const matchesSearch = !searchTerm ||
            rec.receiptNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            rec.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            rec.invoice?.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase());

        const dateObj = new Date(rec.date);
        const matchesStart = !startDate || dateObj >= new Date(startDate);
        const matchesEnd = !endDate || dateObj <= new Date(endDate);

        return matchesSearch && matchesStart && matchesEnd;
    });

    const filteredCustomers = customers.filter(c =>
        c.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.email?.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.phone?.toLowerCase().includes(customerSearch.toLowerCase())
    );

    const groupedLedgers = React.useMemo(() => {
        return ledgers.reduce((acc, ledger) => {
            const groupName = ledger.accountgroup?.name || 'Other Accounts';
            if (!acc[groupName]) acc[groupName] = [];
            acc[groupName].push(ledger);
            return acc;
        }, {});
    }, [ledgers]);

    const salesProcess = [
        { id: 'quotation', label: 'Quotation', icon: FileText, status: 'completed' },
        { id: 'sales-order', label: 'Sales Order', icon: ShoppingCart, status: 'completed' },
        { id: 'delivery', label: 'Delivery', icon: Truck, status: 'completed' },
        { id: 'invoice', label: 'Invoice', icon: Receipt, status: 'completed' },
        { id: 'payment', label: 'Payment', icon: CreditCard, status: 'active' },
    ];

    const handleSelectCustomer = (cust) => {
        setCustomerId(cust.id);
        setCustomerName(cust.name);
        setCustomerLedgerId(cust.ledgerId);
        setShowCustomerSelect(false);
        setShowInvoiceSelect(true);
    };

    const handleSelectInvoice = (inv) => {
        setSelectedInvoice(inv);
        setCustomerId(inv.customerId);
        setCustomerLedgerId(inv.customer?.ledgerId);
        setCustomerName(inv.customer?.name || '');
        setAmountReceived(inv.balanceAmount);
        setShowInvoiceSelect(false);
    };

    const resetForm = () => {
        setIsEditMode(false);
        setIsViewMode(false);
        setEditId(null);
        setCurrentPayment(null);
        setSelectedInvoice(null);
        setCustomerId('');
        setCustomerLedgerId(null);
        setCustomerName('');
        setAmountReceived(0);
        setPaymentDate(new Date().toISOString().split('T')[0]);
        setPaymentMode('BANK');
        setReference('');
        setBankLedgerId('');
        setNotes(companyDetails.notes || '');
        setShowInvoiceSelect(false);
        setShowCustomerSelect(false);
        setCustomerSearch('');
    };

    const handleSave = async () => {
        try {
            const companyId = GetCompanyId();
            const data = {
                receiptNumber: editId ? undefined : `REC-${Date.now()}`,
                date: paymentDate,
                customerId: parseInt(customerId),
                invoiceId: selectedInvoice ? parseInt(selectedInvoice.id) : null,
                cashBankAccountId: parseInt(bankLedgerId),
                amount: parseFloat(amountReceived),
                paymentMode: paymentMode,
                referenceNumber: reference,
                notes: notes,
                companyId: parseInt(companyId)
            };

            let response;
            if (isEditMode && editId) {
                response = await salesReceiptService.update(editId, data, companyId);
            } else {
                response = await salesReceiptService.create(data);
            }

            if (response.data.success) {
                fetchData();
                setShowAddModal(false);
                resetForm();
            }
        } catch (error) {
            console.error('Error saving receipt:', error);
        }
    };

    const handleOpenModal = () => {
        resetForm();
        setIsViewMode(false);
        setShowCustomerSelect(true); // Start with customer selection
        setShowAddModal(true);
    };

    const handleEdit = async (paymentId) => {
        await populatePayment(paymentId, false);
    };

    const handleView = async (paymentId) => {
        await populatePayment(paymentId, true);
    };

    // Handle Deep Link from Navigation State
    useEffect(() => {
        if (location.state && location.state.targetReceiptId) {
            handleView(location.state.targetReceiptId);
            // Clear location state after handling to prevent re-opening on re-renders
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, fetchData, navigate]);

    const populatePayment = async (paymentId, viewOnly) => {
        try {
            const companyId = GetCompanyId();
            const response = await salesReceiptService.getById(paymentId, companyId);
            if (response.data.success) {
                const rec = response.data.data;
                resetForm();
                setCurrentPayment(rec);
                setIsEditMode(!viewOnly);
                setIsViewMode(viewOnly);
                setEditId(paymentId);

                // Fetch invoice with items if invoice exists
                let invoiceWithItems = rec.invoice;
                if (rec.invoice?.id) {
                    try {
                        const invoiceResponse = await salesInvoiceService.getById(rec.invoice.id, companyId);
                        if (invoiceResponse.data.success) {
                            invoiceWithItems = invoiceResponse.data.data;
                        }
                    } catch (err) {
                        console.error('Error fetching invoice details:', err);
                    }
                }

                setSelectedInvoice(invoiceWithItems);
                setCustomerId(rec.customerId);
                setCustomerLedgerId(rec.customer?.ledgerId);
                setCustomerName(rec.customer?.name || '');
                setAmountReceived(rec.amount);
                setPaymentDate(rec.date.split('T')[0]);
                setPaymentMode(rec.paymentMode || 'Bank');
                setReference(rec.referenceNumber || '');
                setBankLedgerId(rec.cashBankAccountId || ''); // Ensure backend returns this or we need to check receipt schema
                setNotes(rec.notes || '');
                setShowInvoiceSelect(false);
                setShowAddModal(true);
            }
        } catch (error) {
            console.error('Error fetching payment details:', error);
        }
    };

    const handleDeleteClick = (id) => {
        setDeleteId(id);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        try {
            const companyId = GetCompanyId();
            await salesReceiptService.delete(deleteId, companyId);
            fetchData();
            setShowDeleteModal(false);
            setDeleteId(null);
        } catch (error) {
            console.error('Error deleting receipt:', error);
        }
    };

    const handlePrint = () => {
        // Add print class to body to trigger print styles
        document.body.classList.add('printing');

        // Trigger print dialog
        window.print();

        // Remove print class after printing
        setTimeout(() => {
            document.body.classList.remove('printing');
        }, 1000);
    };

    return (
        <div className="SalesPayment-payment-page">
            <div className="SalesPayment-page-header">
                <div className="SalesPayment-header-left">
                    <h1 className="SalesPayment-page-title">Received Payments</h1>
                    <p className="SalesPayment-page-subtitle">Record and track customer payments</p>
                </div>
                <div className="SalesPayment-header-actions">
                    {hasPermission('create sales payment') && (
                        <button className="SalesPayment-btn-add" onClick={handleOpenModal}>
                            <Plus size={18} className="mr-2" /> Record Payment
                        </button>
                    )}
                </div>
            </div>

            {/* Sales Process Tracker */}
            <div className="SalesPayment-process-tracker-card">
                <div className="SalesPayment-tracker-wrapper">
                    {salesProcess.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`SalesPayment-tracker-step ${step.status}`}>
                                <div className="SalesPayment-step-icon-wrapper">
                                    <step.icon size={20} />
                                    {step.status === 'completed' && <CheckCircle2 className="SalesPayment-status-badge" size={14} />}
                                    {step.status === 'active' && <Clock className="SalesPayment-status-badge" size={14} />}
                                </div>
                                <span className="SalesPayment-step-label">{step.label}</span>
                            </div>
                            {index < salesProcess.length - 1 && (
                                <div className={`SalesPayment-tracker-divider ${salesProcess[index + 1].status !== 'pending' ? 'SalesPayment-active' : ''}`}>
                                    <ArrowRight size={16} />
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div className="SalesPayment-table-card mt-6">
                <div className="SalesPayment-table-controls">
                    <div className="SalesPayment-search-control">
                        <Search size={18} className="SalesPayment-search-icon" />
                        <input
                            type="text"
                            placeholder="Search payments..."
                            className="SalesPayment-search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="SalesPayment-filter-group">
                        <div className="SalesPayment-filter-item">
                            <span className="text-sm text-gray-500">From:</span>
                            <input
                                type="date"
                                className="SalesPayment-filter-date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="SalesPayment-filter-item">
                            <span className="text-sm text-gray-500">To:</span>
                            <input
                                type="date"
                                className="SalesPayment-filter-date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="SalesPayment-table-container">
                    <table className="SalesPayment-payment-table">
                        <thead>
                            <tr>
                                <th>PAYMENT ID</th>
                                <th>INVOICE</th>
                                <th>CUSTOMER</th>
                                <th>DATE</th>
                                {/* <th>MODE</th> */}
                                <th>AMOUNT</th>
                                <th>STATUS</th>
                                <th className="text-right">ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredReceipts.map(rec => (
                                <tr key={rec.id}>
                                    <td className="font-bold text-blue-600">{rec.receiptNumber}</td>
                                    <td><span className="SalesPayment-source-link">{rec.invoice?.invoiceNumber || 'No Link'}</span></td>
                                    <td>{rec.customer?.name}</td>
                                    <td>{new Date(rec.date).toLocaleDateString()}</td>
                                    {/* <td>{rec.paymentMode}</td> */}
                                    <td className="font-bold SalesPayment-text-green-600">{formatCurrency(rec.amount)}</td>
                                    <td><span className="SalesPayment-payment-status-badge SalesPayment-paid">Completed</span></td>
                                    <td className="text-right">
                                        <div className="SalesPayment-payment-action-buttons">
                                            <button className="SalesPayment-payment-action-btn SalesPayment-view" onClick={() => handleView(rec.id)} title="View"><Eye size={16} /></button>
                                            {hasPermission('edit sales payment') && (
                                                <button className="SalesPayment-payment-action-btn SalesPayment-edit" onClick={() => handleEdit(rec.id)} title="Edit"><Pencil size={16} /></button>
                                            )}
                                            {hasPermission('delete sales payment') && (
                                                <button className="SalesPayment-payment-action-btn SalesPayment-delete" onClick={() => handleDeleteClick(rec.id)} title="Delete"><Trash2 size={16} /></button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Record Payment Modal */}
            {showAddModal && (
                <div className={`SalesPayment-modal-overlay ${isViewMode ? 'SalesPayment-view-mode-overlay' : ''}`}>
                    <div className={`SalesPayment-modal-content SalesPayment-payment-modal ${isViewMode ? 'SalesPayment-view-mode-modal' : ''}`}>
                        {!isViewMode && (
                            <div className="SalesPayment-modal-header">
                                <div>
                                    <h2 className="SalesPayment-modal-title">{isEditMode ? 'Edit Payment' : 'Record Payment'}</h2>
                                    <p className="SalesPayment-modal-subtitle">{isEditMode ? 'Update payment details' : 'Log payment against an invoice'}</p>
                                </div>
                                <button className="SalesPayment-close-btn" onClick={() => setShowAddModal(false)}>
                                    <X size={20} />
                                </button>
                            </div>
                        )}

                        {isViewMode && (
                            <div className="SalesPayment-view-mode-header SalesPayment-no-print">
                                <div>
                                    <h2 className="SalesPayment-modal-title">View Payment</h2>
                                    <p className="SalesPayment-modal-subtitle">Payment receipt and invoice details</p>
                                </div>
                                <div className="SalesPayment-view-mode-actions">
                                    <button className="SalesPayment-btn-secondary" onClick={handlePrint}>
                                        <Printer size={16} /> Print Receipt
                                    </button>
                                    <button className="SalesPayment-close-btn" onClick={() => setShowAddModal(false)}>
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className={`SalesPayment-modal-body ${isViewMode ? 'SalesPayment-view-mode-body' : ''}`}>
                            {isViewMode ? (
                                // --- VIEW MODE: INVOICE TEMPLATE ---
                                <div className="SalesPayment-invoice-view-template" id="invoice-print-content">
                                    {/* Header */}
                                    <div className="SalesPayment-invoice-header-section">
                                        <div className="SalesPayment-invoice-company-info">
                                            {companyDetails.logo ? (
                                                <img src={companyDetails.logo} alt="Company Logo" className="SalesPayment-invoice-logo" />
                                            ) : (
                                                <div className="SalesPayment-invoice-logo-placeholder">ZB</div>
                                            )}
                                            <h2 className="SalesPayment-invoice-company-name">{companyDetails.name}</h2>
                                            <div className="SalesPayment-invoice-company-details">
                                                <p>{companyDetails.email}</p>
                                                <p>{companyDetails.phone}</p>
                                                <p>{companyDetails.address}</p>
                                            </div>
                                        </div>
                                        <div className="SalesPayment-invoice-meta-section">
                                            <h1 className="SalesPayment-invoice-title">RECEIPT</h1>
                                            <div className="SalesPayment-invoice-meta-details">
                                                <p><span className="SalesPayment-invoice-meta-label">Receipt No:</span> {currentPayment?.receiptNumber || 'N/A'}</p>
                                                <p><span className="SalesPayment-invoice-meta-label">Payment Date:</span> {currentPayment?.date ? new Date(currentPayment.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A'}</p>
                                                {currentPayment?.invoice?.invoiceNumber && (
                                                    <p><span className="SalesPayment-invoice-meta-label">Invoice Ref:</span> #{currentPayment.invoice.invoiceNumber}</p>
                                                )}
                                            </div>
                                            {companyDetails.showQr && (
                                                <div className="SalesPayment-invoice-qr-code">
                                                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${currentPayment?.receiptNumber || 'Receipt'}`} alt="QR Code" />
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Address Section */}
                                    <div className="SalesPayment-invoice-addresses-section">
                                        <div className="SalesPayment-invoice-bill-to-section">
                                            <h3 className="SalesPayment-invoice-section-title">Received From:</h3>
                                            <p className="SalesPayment-invoice-customer-name">{currentPayment?.customer?.name || customerName || 'Valued Customer'}</p>
                                            <p className="SalesPayment-invoice-customer-address">{currentPayment?.customer?.billingAddress || 'N/A'}</p>
                                            <p className="SalesPayment-invoice-customer-city">
                                                {currentPayment?.customer?.billingCity} {currentPayment?.customer?.billingState}
                                            </p>
                                        </div>
                                        <div className="SalesPayment-invoice-ship-to-section text-right">
                                            <h3 className="SalesPayment-invoice-section-title">Payment Summary:</h3>
                                            <p className="SalesPayment-invoice-meta-details"><span className="SalesPayment-invoice-meta-label">Payment Mode:</span> {currentPayment?.paymentMode || 'N/A'}</p>
                                            {currentPayment?.referenceNumber && (
                                                <p className="SalesPayment-invoice-meta-details"><span className="SalesPayment-invoice-meta-label">Ref No:</span> {currentPayment.referenceNumber}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Amount Box */}
                                    <div className="SalesPayment-receipt-amount-box">
                                        <div className="SalesPayment-receipt-amount-text">
                                            The sum of {formatCurrency(currentPayment?.amount || 0)} was received in full satisfaction of the mentioned account.
                                        </div>
                                        <div className="SalesPayment-receipt-amount-value">
                                            {formatCurrency(currentPayment?.amount || 0)}
                                        </div>
                                    </div>

                                    {/* Linked Invoices (if any) */}
                                    {currentPayment?.invoice && (
                                        <div className="SalesPayment-invoice-items-section">
                                            <h3 className="SalesPayment-invoice-section-title">Applied To Invoice:</h3>
                                            <table className="SalesPayment-invoice-items-table">
                                                <thead>
                                                    <tr>
                                                        <th>Invoice Number</th>
                                                        <th>Invoice Date</th>
                                                        <th className="text-right">Invoice Amount</th>
                                                        <th className="text-right">Balance After Payment</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr>
                                                        <td>{currentPayment.invoice.invoiceNumber}</td>
                                                        <td>{new Date(currentPayment.invoice.date).toLocaleDateString()}</td>
                                                        <td className="text-right">{formatCurrency(currentPayment.invoice.totalAmount)}</td>
                                                        <td className="text-right font-bold text-red-500">{formatCurrency(currentPayment.invoice.balanceAmount)}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}

                                    {/* Footer Info */}
                                    <div className="SalesPayment-invoice-payment-info-section">
                                        <div className="SalesPayment-invoice-payment-details">
                                            <div className="SalesPayment-payment-detail-row">
                                                <span className="SalesPayment-payment-detail-label">Remarks / Notes:</span>
                                                <span className="SalesPayment-payment-detail-value">{currentPayment?.notes || 'No additional notes.'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Signature Section */}
                                    <div className="SalesPayment-receipt-signature-section">
                                        <div className="SalesPayment-receipt-signature-box">
                                            <div className="SalesPayment-receipt-signature-line"></div>
                                            <div className="SalesPayment-receipt-signature-label">Authorized Signature</div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                // --- EDIT / CREATE MODE ---
                                <>
                                    {/* Customer Selection Step */}
                                    {showCustomerSelect && (
                                        <div className="SalesPayment-selection-container">
                                            <div className="SalesPayment-modal-section-header">
                                                <h3 className="SalesPayment-text-sm font-bold SalesPayment-text-gray-700">Select Customer</h3>
                                                <div className="SalesPayment-selection-search">
                                                    <Search size={14} />
                                                    <input
                                                        type="text"
                                                        placeholder="Search customer..."
                                                        value={customerSearch}
                                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                            <div className="SalesPayment-customer-grid">
                                                {filteredCustomers.map(cust => (
                                                    <div key={cust.id} className="SalesPayment-selection-card" onClick={() => handleSelectCustomer(cust)}>
                                                        <div className="SalesPayment-selection-card-icon">
                                                            <Eye size={20} />
                                                        </div>
                                                        <div className="SalesPayment-selection-card-info">
                                                            <div className="SalesPayment-selection-card-title">{cust.name}</div>
                                                            <div className="SalesPayment-selection-card-subtitle">{cust.email || cust.phone || 'No contact info'}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {filteredCustomers.length === 0 && <div className="SalesPayment-no-results">No customers found</div>}
                                            </div>
                                        </div>
                                    )}

                                    {/* Invoice Selection Step */}
                                    {showInvoiceSelect && (
                                        <div className="SalesPayment-selection-container">
                                            <div className="SalesPayment-modal-section-header">
                                                <h3 className="SalesPayment-text-sm font-bold SalesPayment-text-gray-700">
                                                    Select Unpaid Invoice for {customerName}
                                                </h3>
                                                <button className="SalesPayment-btn-text" onClick={() => setShowCustomerSelect(true)}>Change Customer</button>
                                            </div>
                                            <div className="SalesPayment-invoice-grid">
                                                {invoices.filter(inv => inv.customerId === customerId).map(inv => (
                                                    <div key={inv.id} className="SalesPayment-selection-card SalesPayment-invoice-card" onClick={() => handleSelectInvoice(inv)}>
                                                        <div className="SalesPayment-selection-card-info">
                                                            <div className="SalesPayment-selection-card-title">{inv.invoiceNumber}</div>
                                                            <div className="SalesPayment-selection-card-subtitle">Date: {new Date(inv.date).toLocaleDateString()}</div>
                                                        </div>
                                                        <div className="SalesPayment-selection-card-action text-right">
                                                            <div className="SalesPayment-amount-label">Due</div>
                                                            <div className="SalesPayment-amount-value">{formatCurrency(inv.balanceAmount)}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {invoices.filter(inv => inv.customerId === customerId).length === 0 && (
                                                    <div className="SalesPayment-no-results">No unpaid invoices for this customer</div>
                                                )}
                                            </div>
                                            <div className="SalesPayment-selection-footer mt-4">
                                                <button className="SalesPayment-btn-secondary w-full" onClick={() => setShowInvoiceSelect(false)}>
                                                    Continue without linking to invoice
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="SalesPayment-form-container">
                                        {/* Company Info - Read Only (Dynamic) */}
                                        <div className="SalesPayment-company-info-readonly">
                                            {companyDetails.logo ? (
                                                <img src={companyDetails.logo} alt="Logo" className="SalesPayment-company-logo-fixed" />
                                            ) : (
                                                <div className="SalesPayment-logo-placeholder-fixed">ZB</div>
                                            )}
                                            <div className="SalesPayment-brand-details">
                                                <h4 className="SalesPayment-company-name">{companyDetails.name}</h4>
                                                <p className="SalesPayment-company-address">{companyDetails.address}</p>
                                                <div className="SalesPayment-company-contact">
                                                    <span>{companyDetails.email}</span>
                                                    <span className="SalesPayment-contact-separator">•</span>
                                                    <span>{companyDetails.phone}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {selectedInvoice && (
                                            <div className="SalesPayment-linked-indicator SalesPayment-mb-6">
                                                <Wallet size={16} /> Receiving Payment for <strong>{selectedInvoice.invoiceNumber}</strong>
                                                {!isViewMode && <button className="SalesPayment-change-link-btn" onClick={() => setShowInvoiceSelect(true)}>Change Invoice</button>}
                                            </div>
                                        )}

                                        <div className="SalesPayment-form-grid-2">
                                            <div className="SalesPayment-form-group">
                                                <label className="SalesPayment-form-label">Customer Name</label>
                                                <input
                                                    type="text"
                                                    className="SalesPayment-form-input SalesPayment-bg-gray-50"
                                                    value={customerName}
                                                    disabled
                                                />
                                            </div>

                                            <div className="SalesPayment-form-group">
                                                <label className="SalesPayment-form-label">Payment Date</label>
                                                <input
                                                    type="date"
                                                    className="SalesPayment-form-input"
                                                    disabled={isViewMode}
                                                    value={paymentDate}
                                                    onChange={(e) => setPaymentDate(e.target.value)}
                                                />
                                            </div>

                                            {/* <div className="SalesPayment-form-group">
                                                <label className="SalesPayment-form-label">Payment Mode</label>
                                                <select
                                                    className="SalesPayment-form-input"
                                                    disabled={isViewMode}
                                                    value={paymentMode}
                                                    onChange={(e) => setPaymentMode(e.target.value)}
                                                >
                                                    <option value="CASH">Cash</option>
                                                    <option value="UPI">UPI</option>
                                                    <option value="CARD">Card</option>
                                                    <option value="CHEQUE">Cheque</option>
                                                    <option value="BANK">Bank Transfer</option>
                                                </select>
                                            </div> */}

                                            <div className="SalesPayment-form-group">
                                                <label className="SalesPayment-form-label">Deposit To / Credit To (Account)</label>
                                                <select
                                                    className="SalesPayment-form-input"
                                                    disabled={isViewMode}
                                                    value={bankLedgerId}
                                                    onChange={(e) => setBankLedgerId(e.target.value)}
                                                >
                                                    <option value="">Select Account...</option>
                                                    {Object.entries(groupedLedgers).sort().map(([groupName, groupLedgers]) => (
                                                        <optgroup key={groupName} label={groupName}>
                                                            {groupLedgers.map(l => (
                                                                <option key={l.id} value={l.id}>
                                                                    {l.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    ))}
                                                </select>
                                                <div className="SalesPayment-text-xs SalesPayment-text-slate-500 mt-1">Select the account where the payment will be credited.</div>
                                            </div>

                                            <div className="SalesPayment-form-group">
                                                <label className="SalesPayment-form-label">Reference ID / Check No.</label>
                                                <input
                                                    type="text"
                                                    className="SalesPayment-form-input"
                                                    disabled={isViewMode}
                                                    placeholder="e.g. TRN-12345678"
                                                    value={reference}
                                                    onChange={(e) => setReference(e.target.value)}
                                                />
                                            </div>

                                            <div className="amount -section SalesPayment-form-group SalesPayment-bg-green-50 SalesPayment-rounded-lg SalesPayment-border SalesPayment-border-green-100">
                                                <div className="SalesPayment-form-group SalesPayment-mb-0">
                                                    <label className="SalesPayment-form-label SalesPayment-text-green-800 font-bold">Amount Received</label>
                                                    <div className="SalesPayment-input-with-symbol SalesPayment-text-lg">
                                                        <input
                                                            type="number"
                                                            className="SalesPayment-form-input SalesPayment-text-2xl font-bold SalesPayment-text-green-700 SalesPayment-h-12"
                                                            disabled={isViewMode}
                                                            value={amountReceived}
                                                            onChange={(e) => setAmountReceived(e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="SalesPayment-form-group">
                                            <label className="SalesPayment-form-label">Notes</label>
                                            <textarea className="SalesPayment-form-textarea SalesPayment-h-20"
                                                disabled={isViewMode}
                                                placeholder="Internal notes..." value={notes} onChange={(e) => setNotes(e.target.value)}></textarea>
                                        </div>

                                    </div>
                                </>
                            )}
                        </div>

                        {!isViewMode && (
                            <div className="SalesPayment-modal-footer">
                                <div className="SalesPayment-footer-left">
                                    <button className="SalesPayment-btn-secondary">
                                        <Printer size={16} /> Print Receipt
                                    </button>
                                </div>
                                <div className="SalesPayment-footer-right">
                                    <button className="SalesPayment-btn-cancel mr-2" onClick={() => setShowInvoiceSelect(true)}>Back</button>
                                    <button className="SalesPayment-btn-cancel" onClick={() => setShowAddModal(false)}>Cancel</button>
                                    <button className="SalesPayment-btn-submit" style={{ backgroundColor: '#8ce043' }} disabled={!customerId || !bankLedgerId || amountReceived <= 0} onClick={handleSave}>
                                        {isEditMode ? 'Update Payment' : 'Save Payment'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="SalesPayment-modal-overlay">
                    <div className="SalesPayment-delete-modal-content">
                        <div className="SalesPayment-delete-modal-header">
                            <h2 className="SalesPayment-text-lg font-bold SalesPayment-text-red-600">Delete Payment?</h2>
                            <button className="SalesPayment-close-btn-simple" onClick={() => setShowDeleteModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="SalesPayment-delete-modal-body">
                            <p className="SalesPayment-text-gray-600">
                                Are you sure you want to delete this Payment Record? This will revert the Invoice balance.
                            </p>
                        </div>
                        <div className="SalesPayment-delete-modal-footer">
                            <button className="SalesPayment-btn-plain" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                            <button className="SalesPayment-btn-delete-confirm" onClick={confirmDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Payment;
