import React, { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import salesInvoiceService from '../../../../api/salesInvoiceService';
import posService from '../../../../services/posService';
import { CompanyContext } from '../../../../context/CompanyContext';
import './Invoice.css';
import { Loader2, AlertCircle } from 'lucide-react';

const PublicInvoiceView = ({ type = 'invoice' }) => {
    const { id } = useParams();
    const { formatCurrency } = useContext(CompanyContext);
    const [document, setDocument] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDocument = async () => {
            try {
                setLoading(true);
                let response;
                if (type === 'pos') {
                    response = await posService.getPublicPOSInvoiceById(id);
                } else {
                    response = await salesInvoiceService.getPublicById(id);
                }
                
                if (response.success) {
                    setDocument(response.data);
                } else {
                    setError('Document not found or inaccessible.');
                }
            } catch (err) {
                console.error('Public Preview Error:', err);
                setError('Failed to load document. Please check your connection.');
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchDocument();
    }, [id, type]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6">
                <Loader2 className="animate-spin text-blue-600 mb-4" size={48} />
                <p className="text-slate-600 font-medium">Fetching secure digital document...</p>
            </div>
        );
    }

    if (error || !document) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6">
                <AlertCircle className="text-red-500 mb-4" size={48} />
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Oops!</h2>
                <p className="text-slate-600">{error || 'Unable to load this document.'}</p>
            </div>
        );
    }

    const companyDetails = document.company || {};
    const items = type === 'pos' ? (document.posinvoiceitem || []) : (document.invoiceitem || []);

    return (
        <div className="public-invoice-page bg-slate-100 min-h-screen p-4 md:p-10">
            <div className="max-w-4xl mx-auto">
                <div 
                    className={`invoice-preview-container template-${(companyDetails.invoiceTemplate || 'newyork').toLowerCase().replace(/\s+/g, '')}`}
                    id="invoice-print-content"
                    style={{ '--header-bg': companyDetails.invoiceColor || '#004aad' }}
                >
                    <div className="invoice-header-wrapper">
                        <div className="invoice-preview-header">
                            <div className="invoice-header-left">
                                {companyDetails.logo ? (
                                    <img src={companyDetails.logo} alt="Company Logo" className="invoice-logo-large" />
                                ) : (
                                    <h2 style={{ color: companyDetails.invoiceColor, margin: 0, textTransform: 'uppercase' }}>{companyDetails.name}</h2>
                                )}

                                <div className="invoice-company-details">
                                    <strong>{companyDetails.name}</strong><br />
                                    {companyDetails.email}<br />
                                    {companyDetails.phone}<br />
                                    {companyDetails.address}
                                </div>
                            </div>
                            <div className="invoice-header-right">
                                <div className="invoice-title-large">
                                    {type === 'pos' ? 'POS RECEIPT' : 'TAX INVOICE'}
                                </div>
                                <div className="invoice-meta-info">
                                    <div className="invoice-meta-row">
                                        <span className="invoice-label">Number:</span> #{document.invoiceNumber}
                                    </div>
                                    <div className="invoice-meta-row">
                                        <span className="invoice-label">Issue:</span> {new Date(document.date).toLocaleDateString()}
                                    </div>
                                    {document.dueDate && (
                                        <div className="invoice-meta-row">
                                            <span className="invoice-label">Due Date:</span> {new Date(document.dueDate).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="invoice-addresses">
                        <div className="invoice-bill-to">
                            <div className="invoice-section-header">Bill To:</div>
                            <div className="font-bold">{document.customer?.name || document.billingName || 'Walk-in Customer'}</div>
                            <div className="invoice-company-details">
                                {document.billingAddress || document.customer?.billingAddress || 'N/A'}<br />
                                {[document.billingCity || document.customer?.billingCity, document.billingState || document.customer?.billingState].filter(Boolean).join(', ')}
                            </div>
                        </div>
                        <div className="invoice-ship-to" style={{ textAlign: 'right' }}>
                            <div className="invoice-section-header">Ship To:</div>
                            <div className="font-bold">{document.shippingName || document.customer?.name || 'Walk-in Customer'}</div>
                            <div className="invoice-company-details">
                                {document.shippingAddress || document.customer?.shippingAddress || 'N/A'}<br />
                                {[document.shippingCity || document.customer?.shippingCity, document.shippingState || document.customer?.shippingState].filter(Boolean).join(', ')}
                            </div>
                        </div>
                    </div>

                    <table className="invoice-table-preview">
                        <thead>
                            <tr>
                                <th>Item Description</th>
                                <th style={{ textAlign: 'center' }}>Qty</th>
                                <th>Rate</th>
                                <th>Discount</th>
                                <th>Tax</th>
                                <th style={{ textAlign: 'right' }}>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, idx) => (
                                <tr key={idx}>
                                    <td style={{ padding: '15px 0' }}>
                                        <div className="font-bold">{item.product?.name || item.service?.name || item.description || 'Service/Product'}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b' }}>{item.description}</div>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                    <td>{formatCurrency(item.rate)}</td>
                                    <td>{formatCurrency(item.discount || 0)}</td>
                                    <td>{item.taxRate || 0}%</td>
                                    <td style={{ textAlign: 'right' }}>{formatCurrency(item.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="invoice-total-section">
                        <div className="invoice-totals">
                            <div className="invoice-total-row">
                                <span>Sub Total</span>
                                <span>{formatCurrency(document.subtotal)}</span>
                            </div>
                            <div className="invoice-total-row">
                                <span>Item Discount</span>
                                <span>{formatCurrency(document.discountAmount || 0)}</span>
                            </div>
                            <div className="invoice-total-row">
                                <span>Tax</span>
                                <span>{formatCurrency(document.taxAmount || 0)}</span>
                            </div>
                            
                            {document.overallDiscount > 0 && (
                                <div className="invoice-total-row" style={{ color: '#ef4444' }}>
                                    <span>Overall Discount ({document.overallDiscountType === 'percentage' ? `${document.overallDiscount}%` : 'Flat'})</span>
                                    <span>-{formatCurrency(document.overallDiscountType === 'percentage' ? (document.totalAmount / (1 - document.overallDiscount/100) * (document.overallDiscount/100)) : document.overallDiscount)}</span>
                                </div>
                            )}

                            <div className="invoice-final-total">
                                <span>Grand Total</span>
                                <span>{formatCurrency(document.totalAmount)}</span>
                            </div>
                            
                            <div className="invoice-total-row" style={{ color: '#10b981', fontWeight: '600', marginTop: '5px' }}>
                                <span>Paid Amount</span>
                                <span>{formatCurrency(document.paidAmount || 0)}</span>
                            </div>
                            
                            {document.balanceAmount > 0 && (
                                <div className="invoice-total-row" style={{ color: '#ef4444', fontWeight: '600' }}>
                                    <span>Balance Due</span>
                                    <span>{formatCurrency(document.balanceAmount)}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="invoice-footer-notes">
                        <div className="invoice-section-header">Notes & Terms</div>
                        <p>{document.notes || companyDetails.notes || 'Thank you for choosing us!'}</p>
                        {companyDetails.terms && (
                            <div style={{ marginTop: '10px', fontSize: '11px', color: '#94a3b8' }}>
                                <strong>Terms:</strong> {companyDetails.terms}
                            </div>
                        )}
                    </div>
                    
                    <div className="no-print mt-10 flex justify-center">
                        <button 
                            onClick={() => window.print()}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold shadow-lg hover:bg-blue-700 transition"
                        >
                            Download PDF
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PublicInvoiceView;
