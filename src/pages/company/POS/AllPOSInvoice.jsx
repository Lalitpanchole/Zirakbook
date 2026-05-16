import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { CompanyContext } from '../../../context/CompanyContext';
import { AuthContext } from '../../../context/AuthContext';
import {
    Search, Trash2, X, FileText, Printer, Eye, ArrowLeft, Calendar, Plus
} from 'lucide-react';
import posService from '../../../services/posService';
import GetCompanyId from '../../../api/GetCompanyId';
import companyService from '../../../api/companyService';
import { toast } from 'react-hot-toast';
import './AllPOSInvoice.css';
import '../Sales/Invoice/Invoice.css'; // Also need this for shared template styles
const AllPOSInvoice = () => {
    const { formatCurrency } = useContext(CompanyContext);
    const { hasPermission } = useContext(AuthContext);
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [viewMode, setViewMode] = useState(false);
    const [companyDetails, setCompanyDetails] = useState({
        name: '', address: '', email: '', phone: '', logo: '',
        template: 'Invoice-newyork', color: '#004aad', showQr: false, notes: ''
    });
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [invoiceToDelete, setInvoiceToDelete] = useState(null);

    useEffect(() => {
        fetchPOSInvoices();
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
                    address: data.address || '',
                    email: data.email || '',
                    phone: data.phone || '',
                    logo: data.logo || null,
                    notes: data.notes || '',
                    showQr: data.showQrCode !== undefined ? data.showQrCode : true,
                    template: data.invoiceTemplate || 'New York',
                    color: data.invoiceColor || '#004aad'
                });
            }
        } catch (error) {
            console.error('Error fetching company details:', error);
        }
    };

    const fetchPOSInvoices = async () => {
        try {
            setLoading(true);
            const companyId = GetCompanyId();
            const response = await posService.getPOSInvoices(companyId);
            if (response.success) {
                setInvoices(Array.isArray(response.data) ? response.data : []);
            }
        } catch (error) {
            console.error('Error fetching POS invoices:', error);
            toast.error('Failed to load invoices');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        setInvoiceToDelete(id);
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        if (!invoiceToDelete) return;
        try {
            const companyId = GetCompanyId();
            const response = await posService.deletePOSInvoice(invoiceToDelete, companyId);
            if (response.success) {
                toast.success('Invoice voided successfully');
                fetchPOSInvoices();
            }
        } catch (error) {
            toast.error(error.message || 'Failed to delete invoice');
        } finally {
            setShowDeleteConfirm(false);
            setInvoiceToDelete(null);
        }
    };

    const handleView = (inv) => {
        setSelectedInvoice({
            ...inv,
            items: inv.posinvoiceitem || []
        });
        setViewMode(true);
    };

    const filteredInvoices = invoices.filter(inv => 
        inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inv.customer?.name || 'Walk-in').toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (viewMode && selectedInvoice) {
        return (
            <div className="posinv-view-root">
                <div className="posinv-top-bar no-print">
                    <button className="posinv-btn-back-square" onClick={() => setViewMode(false)}>
                        <ArrowLeft size={20} />
                    </button>
                    <div className="posinv-header-info">
                        <h1 className="posinv-title-main">POS Invoice Detail</h1>
                        <p className="posinv-subtitle">Manage and print your POS record</p>
                    </div>
                    <div className="posinv-actions-right">
                        <button className="companypos-category-pill companypos-active" onClick={() => window.print()}>
                            <Printer size={18} /> Print Record
                        </button>
                    </div>
                </div>

                <div
                    className={`invoice-preview-container posinv-receipt-card template-${(companyDetails.template || 'Invoice-newyork').toLowerCase().replace(/\s+/g, '')}`}
                    id="invoice-print-area"
                    style={{ 
                        '--header-bg': companyDetails.color || '#004aad'
                    }}
                >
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
                                <div className="invoice-title-large">POS INVOICE</div>
                                <div className="invoice-meta-info">
                                    <div className="invoice-meta-row">
                                        <span className="invoice-label">Number:</span> #{selectedInvoice.invoiceNumber}
                                    </div>
                                    <div className="invoice-meta-row">
                                        <span className="invoice-label">Issue:</span> {new Date(selectedInvoice.date).toLocaleDateString()}
                                    </div>
                                    <div className="invoice-meta-row">
                                        <span className="invoice-label">Due Date:</span> {new Date(selectedInvoice.date).toLocaleDateString()}
                                    </div>
                                </div>
                                {companyDetails.showQr && selectedInvoice?.id && (
                                    <div className="invoice-qr-box">
                                        <img 
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${window.location.origin}/view/pos/${selectedInvoice.id}`)}`} 
                                            alt="QR" 
                                            className="invoice-qr-code" 
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="invoice-addresses">
                        <div className="invoice-bill-to">
                            <div className="invoice-section-header">Bill To:</div>
                            <div className="font-bold">{selectedInvoice.customer?.name || 'Walk-in Customer'}</div>
                            <div className="invoice-company-details">
                                {selectedInvoice.customer?.billingAddress || 'N/A'}<br />
                                {[selectedInvoice.customer?.billingCity, selectedInvoice.customer?.billingState, selectedInvoice.customer?.billingZipCode].filter(Boolean).join(', ')}
                            </div>
                        </div>
                        <div className="invoice-ship-to" style={{ textAlign: 'right' }}>
                            <div className="invoice-section-header">Ship To:</div>
                            <div className="font-bold">{selectedInvoice.customer?.name || 'Walk-in Customer'}</div>
                            <div className="invoice-company-details">
                                {selectedInvoice.customer?.shippingAddress || selectedInvoice.customer?.billingAddress || 'N/A'}<br />
                                {[selectedInvoice.customer?.shippingCity, selectedInvoice.customer?.shippingState, selectedInvoice.customer?.shippingZipCode, selectedInvoice.customer?.shippingCountry].filter(Boolean).join(', ')}
                            </div>
                        </div>
                    </div>

                    <table className="invoice-table-preview">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Warehouse</th>
                                <th style={{ textAlign: 'center' }}>Qty</th>
                                <th>Rate</th>
                                <th>Amount Paid</th>
                                <th>Tax (%)</th>
                                <th style={{ textAlign: 'right' }}>Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedInvoice.items.map((item, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                                    <td style={{ padding: '15px 0' }}>
                                        <div className="font-bold">{item.product?.name || item.description || 'Item'}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b' }}>{item.description}</div>
                                    </td>
                                    <td style={{ padding: '15px 0' }}>{item.warehouse?.name || (item.warehouseId ? `WH #${item.warehouseId}` : 'Warehouse Hub')}</td>
                                    <td style={{ padding: '15px 0', textAlign: 'center' }}>{item.quantity}</td>
                                    <td style={{ padding: '15px 0' }}>{formatCurrency(item.rate)}</td>
                                    <td style={{ padding: '15px 0', color: '#10b981', fontWeight: '700' }}>
                                        {(() => {
                                            const total = selectedInvoice.totalAmount || 1;
                                            const paid = selectedInvoice.paidAmount || 0;
                                            const line = item.amount || 0;
                                            return formatCurrency((line / total) * paid);
                                        })()}
                                    </td>
                                    <td style={{ padding: '15px 0' }}>{item.taxRate}%</td>
                                    <td style={{ padding: '15px 0', textAlign: 'right' }}>{formatCurrency(item.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="invoice-total-section">
                        <div className="invoice-totals">
                            <div className="invoice-total-row">
                                <span>Sub Total</span>
                                <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                            </div>
                            <div className="invoice-total-row">
                                <span>Tax</span>
                                <span>{formatCurrency(selectedInvoice.taxAmount)}</span>
                            </div>
                            <div className="invoice-final-total">
                                <span>Total</span>
                                <span>{formatCurrency(selectedInvoice.totalAmount)}</span>
                            </div>
                            <div className="invoice-total-row" style={{ color: '#10b981', fontWeight: '600' }}>
                                <span>Amount Paid</span>
                                <span>{formatCurrency(selectedInvoice.paidAmount || 0)}</span>
                            </div>
                            <div className="invoice-total-row" style={{ color: '#ef4444', fontWeight: '600' }}>
                                <span>Balance Due</span>
                                <span>{formatCurrency(selectedInvoice.balanceAmount || 0)}</span>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: '2rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                        <h3 className="invoice-section-header">Notes</h3>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
                            {selectedInvoice.notes || companyDetails.notes || 'No extra notes provided.'}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="posinv-page-root">
            <div className="posinv-main-header">
                <div className="posinv-title-group">
                    <button className="posinv-btn-icon-back" onClick={() => navigate('/company/pos')}>
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <h1 className="posinv-page-title">POS Invoices</h1>
                        <p className="posinv-page-desc">Track and manage all point-of-sale transactions</p>
                    </div>
                </div>
                <div className="posinv-header-actions">
                    {hasPermission('create pos') && (
                        <button className="companypos-category-pill companypos-active" onClick={() => navigate('/company/pos')}>
                            <Plus size={18} /> New Sales Transaction
                        </button>
                    )}
                </div>
            </div>

            <div className="posinv-filter-layer">
                <div className="posinv-search-container">
                    <Search className="posinv-search-icon" size={18} />
                    <input
                        type="text"
                        placeholder="Filter by invoice ID or customer name..."
                        className="posinv-search-input"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="posinv-list-card">
                {loading ? (
                    <div className="posinv-loader">
                        <div className="posinv-spinner"></div>
                        <p>Syncing POS Records...</p>
                    </div>
                ) : (
                    <div className="posinv-table-scroll">
                        <table className="posinv-main-table">
                            <thead>
                                <tr>
                                    <th>INVOICE #</th>
                                    <th>CUSTOMER</th>
                                    <th>DATE</th>
                                    <th>TOTAL AMOUNT</th>
                                    <th>PAID</th>
                                    <th>DUE</th>
                                    <th>STATUS</th>
                                    <th className="posinv-text-right">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInvoices.map((inv) => (
                                    <tr key={inv.id} className="posinv-row">
                                        <td className="posinv-cell-bold">{inv.invoiceNumber}</td>
                                        <td className="posinv-cell-customer">{inv.customer?.name || 'Walk-in'}</td>
                                        <td>{new Date(inv.date).toLocaleDateString()}</td>
                                        <td className="posinv-cell-amount">{formatCurrency(inv.totalAmount)}</td>
                                        <td className="posinv-cell-paid">{formatCurrency(inv.paidAmount)}</td>
                                        <td className="posinv-cell-due">{formatCurrency(inv.balanceAmount)}</td>
                                        <td>
                                            <span className={`posinv-badge ${inv.balanceAmount > 0 ? 'posinv-badge-partial' : 'posinv-badge-paid'}`}>
                                                {inv.balanceAmount > 0 ? 'Partial' : 'Cleared'}
                                            </span>
                                        </td>
                                        <td className="posinv-text-right">
                                            <div className="posinv-row-actions">
                                                <button className="posinv-action-btn posinv-view-btn" onClick={() => handleView(inv)} title="View Receipt">
                                                    <Eye size={16} />
                                                </button>
                                                {hasPermission('delete pos') && (
                                                    <button className="posinv-action-btn posinv-void-btn" onClick={() => handleDelete(inv.id)} title="Void Transaction">
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredInvoices.length === 0 && (
                                    <tr>
                                        <td colSpan="8" className="posinv-empty">
                                            <div className="posinv-empty-content">
                                                <FileText size={48} />
                                                <p>No POS transactions found matching your search.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Unique Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="POSINV-unique-delete-overlay">
                    <div className="POSINV-unique-delete-modal">
                        <div className="POSINV-unique-delete-header">
                            <h2 className="POSINV-unique-delete-title">Void Invoice?</h2>
                            <button className="POSINV-unique-delete-close" onClick={() => setShowDeleteConfirm(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="POSINV-unique-delete-body">
                            <p className="POSINV-unique-delete-message">
                                Are you sure you want to void this POS invoice? This action cannot be undone and will permanently void the transaction record.
                            </p>
                        </div>
                        <div className="POSINV-unique-delete-footer">
                            <button className="POSINV-unique-delete-btn POSINV-unique-delete-cancel" onClick={() => setShowDeleteConfirm(false)}>
                                Cancel
                            </button>
                            <button className="POSINV-unique-delete-btn POSINV-unique-delete-confirm" onClick={confirmDelete}>
                                <Trash2 size={18} /> Void Invoice
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AllPOSInvoice;
