import React, { useState, useEffect } from 'react';
import {
    Plus, Search, RotateCcw, Edit, Trash2, ChevronRight, X, Calendar, Save, Trash, Eye, Upload, Printer
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import chartOfAccountsService from '../../../services/chartOfAccountsService';
import GetCompanyId from '../../../api/GetCompanyId';
import { CompanyContext } from '../../../context/CompanyContext';
import { AuthContext } from '../../../context/AuthContext';
import './Expenses.css';

const Expenses = () => {
    const { formatCurrency } = React.useContext(CompanyContext);
    const { hasPermission } = React.useContext(AuthContext);
    const [expenses, setExpenses] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isViewOpen, setIsViewOpen] = useState(false);
    const [selectedExpense, setSelectedExpense] = useState(null);
    const [signature, setSignature] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        manualReceiptNo: '',
        paidFromAccountId: '',
        items: [
            { accountId: '', amount: '', narration: '' }
        ],
        mainNarration: '',
        signature: null
    });

    // Fetch Data
    const fetchData = async () => {
        setLoading(true);
        const companyId = GetCompanyId();

        // Fetch COA for dropdowns (Critical)
        try {
            const coaRes = await chartOfAccountsService.getChartOfAccounts(companyId);
            if (coaRes.success) {
                // Flatten COA
                let flatAccounts = [];
                const traverse = (groups, parentType = null) => {
                    groups.forEach(group => {
                        const currentType = group.type || parentType;
                        if (group.ledger) {
                            group.ledger.forEach(l => flatAccounts.push({ ...l, groupName: group.name, type: currentType }));
                        }
                        if (group.accountsubgroup) {
                            traverse(group.accountsubgroup, currentType);
                        }
                    });
                };
                traverse(coaRes.data);
                setAccounts(flatAccounts);
            }
        } catch (error) {
            console.error('Error fetching COA:', error);
            toast.error('Failed to load accounts');
        }

        // Fetch Expenses
        try {
            const expensesRes = await chartOfAccountsService.getExpenses(companyId);
            if (expensesRes.success) {
                setExpenses(expensesRes.data);
            }
        } catch (error) {
            console.error('Error fetching expenses:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const resetForm = () => {
        setFormData({
            date: new Date().toISOString().split('T')[0],
            manualReceiptNo: '',
            paidFromAccountId: '',
            items: [{ accountId: '', amount: '', narration: '' }],
            mainNarration: '',
            signature: null
        });
        setSignature(null);
    };

    const handleAddItem = () => {
        setFormData(prev => ({
            ...prev,
            items: [...prev.items, { accountId: '', amount: '', narration: '' }]
        }));
    };

    const handleRemoveItem = (index) => {
        if (formData.items.length === 1) return;
        setFormData(prev => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index][field] = value;
        setFormData(prev => ({ ...prev, items: newItems }));
    };

    const calculateTotal = () => {
        return formData.items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    };

    const handleSave = async () => {
        try {
            if (!formData.paidFromAccountId || !formData.date) {
                toast.error("Please fill required fields (Date, Paid From)");
                return;
            }
            if (formData.items.some(item => !item.accountId || !item.amount)) {
                toast.error("Please fill all item rows (Account and Amount)");
                return;
            }

            const companyId = GetCompanyId();
            const payload = {
                ...formData,
                companyId,
                items: formData.items.map(item => ({
                    ...item,
                    amount: parseFloat(item.amount)
                })),
                signature: signature
            };

            if (selectedExpense) {
                await chartOfAccountsService.updateExpense(selectedExpense.voucherNumber, payload, companyId);
                toast.success('Expense updated successfully');
            } else {
                await chartOfAccountsService.createExpense(payload, companyId);
                toast.success('Expense voucher created successfully');
            }

            setIsCreateOpen(false);
            fetchData();
            setSelectedExpense(null); // Reset selection
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to save expense');
        }
    };

    const handleEdit = (row) => {
        setSelectedExpense(row);
        setFormData({
            date: new Date(row.date).toISOString().split('T')[0],
            manualReceiptNo: row.manualReceiptNo || '',
            paidFromAccountId: row.paidFromAccountId,
            items: row.items.map(i => ({
                accountId: i.accountId,
                amount: i.amount,
                narration: i.narration
            })),
            mainNarration: row.mainNarration || '',
            signature: row.signature || null
        });
        setSignature(row.signature || null);
        setIsCreateOpen(true);
    };

    const handleView = (row) => {
        setSelectedExpense(row);
        setIsViewOpen(true);
    };

    const openDelete = (expense) => {
        setSelectedExpense(expense);
        setIsDeleteOpen(true);
    };

    const handleSignatureUpload = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (readerEvent) => {
                    setSignature(readerEvent.target.result);
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    };

    const handlePrint = () => {
        if (!selectedExpense) return;

        const printFrame = document.createElement('iframe');
        printFrame.style.position = 'absolute';
        printFrame.style.top = '-1000px';
        printFrame.style.left = '-1000px';
        document.body.appendChild(printFrame);

        const doc = printFrame.contentWindow.document;
        
        const styles = `
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
                body { font-family: 'Inter', sans-serif; padding: 20px; color: #333; line-height: 1.5; }
                .print-container { max-width: 800px; margin: 0 auto; border: 1px solid #eee; padding: 30px; border-radius: 8px; }
                .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; }
                .logo { max-height: 80px; }
                .voucher-info { text-align: right; }
                .voucher-title { font-size: 24px; font-weight: 700; color: #1e293b; margin-bottom: 5px; }
                .voucher-no { font-family: monospace; font-weight: 700; color: #64748b; }
                .v-date { color: #64748b; font-size: 14px; margin-top: 5px; }
                
                .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; background: #f8fafc; padding: 15px; border-radius: 6px; }
                .detail-group label { display: block; font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 2px; }
                .detail-group p { margin: 0; font-weight: 600; font-size: 14px; }
                
                table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                th { background: #f1f5f9; padding: 12px; text-align: left; font-size: 12px; font-weight: 700; border: 1px solid #e2e8f0; }
                td { padding: 12px; border: 1px solid #e2e8f0; font-size: 13px; }
                .text-right { text-align: right; }
                
                .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; }
                .notes-box { flex: 1; margin-right: 40px; }
                .notes-title { font-size: 12px; font-weight: 700; margin-bottom: 5px; }
                .notes-content { font-size: 13px; color: #64748b; border: 1px solid #f1f5f9; padding: 10px; border-radius: 4px; min-height: 60px; }
                
                .totals { width: 220px; }
                .total-row { display: flex; justify-content: space-between; padding: 5px 0; font-size: 14px; }
                .grand-total { border-top: 2px solid #1e293b; margin-top: 10px; padding-top: 10px; font-weight: 700; font-size: 18px; }
                
                .signature-section { margin-top: 40px; text-align: right; }
                .signature-img { max-height: 60px; margin-bottom: 5px; }
                .sig-label { display: block; font-size: 10px; font-weight: 700; color: #1e293b; border-top: 1px solid #333; width: 180px; margin-left: auto; padding-top: 5px; text-align: center; }
                
                @media print {
                    body { padding: 0; }
                    .print-container { border: none; padding: 0; }
                }
            </style>
        `;

        const content = `
            <div class="print-container">
                <div class="header">
                    ${selectedExpense.logo ? `<img src="${selectedExpense.logo}" class="logo" />` : '<div></div>'}
                    <div class="voucher-info">
                        <div class="voucher-title">EXPENSE VOUCHER</div>
                        <div class="voucher-no">NO: ${selectedExpense.voucherNumber}</div>
                        <div class="v-date">Date: ${new Date(selectedExpense.date).toLocaleDateString()}</div>
                    </div>
                </div>

                <div class="details-grid">
                    <div class="detail-group">
                        <label>PAID FROM</label>
                        <p>${selectedExpense.paidFrom?.name || '-'}</p>
                    </div>
                    <div class="detail-group">
                        <label>MANUAL REF</label>
                        <p>${selectedExpense.manualReceiptNo || '-'}</p>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>ACCOUNT DESCRIPTION</th>
                            <th>NARRATION</th>
                            <th style="width: 150px" class="text-right">AMOUNT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${selectedExpense.items?.map(item => `
                            <tr>
                                <td>${accounts.find(a => a.id === item.accountId)?.name || item.accountId}</td>
                                <td>${item.narration || '-'}</td>
                                <td class="text-right">${formatCurrency(item.amount)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="footer">
                    <div class="notes-box">
                        <div class="notes-title">VOUCHER NARRATION</div>
                        <div class="notes-content">${selectedExpense.mainNarration || "No additional notes provided."}</div>
                    </div>
                    <div class="totals">
                        <div class="total-row grand-total">
                            <span>Grand Total</span>
                            <span>${formatCurrency(selectedExpense.totalAmount || 0)}</span>
                        </div>
                    </div>
                </div>

                <div class="signature-section">
                    ${selectedExpense.signature ? `
                        <img src="${selectedExpense.signature}" class="signature-img" />
                        <span class="sig-label">AUTHORIZED SIGNATURE</span>
                    ` : `
                        <div style="height: 60px"></div>
                        <span class="sig-label">AUTHORIZED SIGNATURE</span>
                    `}
                </div>
            </div>
        `;

        doc.write(`<html><head>${styles}</head><body>${content}</body></html>`);
        doc.close();

        printFrame.contentWindow.focus();
        setTimeout(() => {
            printFrame.contentWindow.print();
            setTimeout(() => {
                document.body.removeChild(printFrame);
            }, 500);
        }, 500);
    };

    const handleDelete = async () => {
        try {
            await chartOfAccountsService.deleteExpense(selectedExpense.voucherNumber);
            toast.success('Expense deleted successfully');
            setIsDeleteOpen(false);
            fetchData();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to delete expense');
        }
    };



    return (
        <div className="Expenses-expenses-page">
            <div className="Expenses-page-header">
                <div>
                    <h1 className="Expenses-page-title">Expense</h1>
                </div>
                {hasPermission('create expenses') && (
                    <button className="Expenses-expenses-btn-success" onClick={() => { resetForm(); setSelectedExpense(null); setIsCreateOpen(true); }}>
                        <Plus size={18} /> Create Voucher
                    </button>
                )}
            </div>

            <div className="Expenses-table-card">
                <div className="Expenses-table-controls">
                    <div className="entries-control">
                        <select defaultValue="10">
                            <option value="10">10</option>
                            <option value="25">25</option>
                            <option value="50">50</option>
                        </select>
                        <span>entries per page</span>
                    </div>
                    <div className="search-control">
                        <Search size={18} className="search-icon" />
                        <input type="text" placeholder="Search..." />
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="Expenses-data-table">
                        <thead>
                            <tr>
                                <th>DATE</th>
                                <th>AUTO RECEIPT NO</th>
                                <th>MANUAL RECEIPT NO</th>
                                <th>PAID FROM</th>
                                <th>ACCOUNTS</th>
                                <th>TOTAL AMOUNT</th>
                                <th>NARRATION</th>
                                <th className="text-right">ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="8" className="text-center p-4">Loading...</td></tr>
                            ) : expenses.length > 0 ? (
                                expenses.map((row) => (
                                    <tr key={row.id}>
                                        <td>{new Date(row.date).toLocaleDateString()}</td>
                                        <td>{row.voucherNumber}</td>
                                        <td>{row.manualReceiptNo || '-'}</td>
                                        <td>{row.paidFrom?.name || '-'}</td>
                                        <td>{row.accounts}</td>
                                        <td>{formatCurrency(row.totalAmount)}</td>
                                        <td>{row.mainNarration || '-'}</td>
                                        <td className="text-left">
                                            <div className="Expenses-action-buttons1">
                                                <button className="Expenses-expenses-btn-icon view" onClick={() => handleView(row)} title="View">
                                                    <Eye size={16} />
                                                </button>
                                                {hasPermission('edit expenses') && (
                                                    <button className="Expenses-expenses-btn-icon Expenses-edit" onClick={() => handleEdit(row)} title="Edit">
                                                        <Edit size={16} />
                                                    </button>
                                                )}
                                                {hasPermission('delete expenses') && (
                                                    <button className="Expenses-expenses-btn-icon Expenses-delete" onClick={() => openDelete(row)} title="Delete">
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="8" className="text-center p-4">No data available</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Modal */}
            {isViewOpen && selectedExpense && (
                <div className="Expenses-modal-overlay">
                    <div className="Expenses-modal-content Expenses-large-modal">
                        <div className="Expenses-modal-header">
                            <h2>View Voucher Details</h2>
                            <button className="Expenses-close-btn" onClick={() => setIsViewOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Expenses-modal-body">
                            <div className="Expenses-form-row">
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Voucher No</label>
                                    <input type="text" value={selectedExpense.voucherNumber} disabled className="bg-gray-100" />
                                </div>
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Date</label>
                                    <input type="text" value={new Date(selectedExpense.date).toLocaleDateString()} disabled className="bg-gray-100" />
                                </div>
                            </div>
                            <div className="Expenses-form-row">
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Manual Ref</label>
                                    <input type="text" value={selectedExpense.manualReceiptNo || '-'} disabled className="bg-gray-100" />
                                </div>
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Paid From</label>
                                    <input type="text" value={selectedExpense.paidFrom?.name || '-'} disabled className="bg-gray-100" />
                                </div>
                            </div>

                            <div className="Expenses-items-table-wrapper mt-4">
                                <table className="Expenses-items-table view-table">
                                    <thead>
                                        <tr>
                                            <th>Account</th>
                                            <th>Narration</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedExpense.items.map((item, index) => (
                                            <tr key={index}>
                                                <td>{accounts.find(a => a.id === item.accountId)?.name || item.accountId}</td>
                                                <td>{item.narration || '-'}</td>
                                                <td>{formatCurrency(item.amount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td colSpan="2" className="text-right font-bold">Total:</td>
                                            <td className="text-right font-bold">{formatCurrency(selectedExpense.totalAmount)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div className="Expenses-form-group mt-4">
                                <label>Main Narration</label>
                                <textarea rows="2" value={selectedExpense.mainNarration || '-'} disabled className="bg-gray-100"></textarea>
                            </div>

                            {selectedExpense.signature && (
                                <div className="Expenses-signature-view mt-4 text-right">
                                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Authorized Signature</label>
                                    <img src={selectedExpense.signature} alt="Signature" style={{ maxHeight: '80px', marginLeft: 'auto' }} />
                                </div>
                            )}
                        </div>
                        <div className="Expenses-modal-footer">
                            <button className="Expenses-btn-cancel" onClick={() => setIsViewOpen(false)}>Close</button>
                            <button className="Expenses-expenses-btn-success" style={{ backgroundColor: '#f59e0b', color: 'white' }} onClick={handlePrint}>
                                <Printer size={16} /> Print
                            </button>
                            {hasPermission('edit expenses') && (
                                <button className="Expenses-btn-save" onClick={() => { setIsViewOpen(false); handleEdit(selectedExpense); }}>Edit</button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {isCreateOpen && (
                <div className="Expenses-modal-overlay">
                    <div className="Expenses-modal-content Expenses-large-modal">
                        <div className="Expenses-modal-header">
                            <h2>{selectedExpense ? 'Edit Voucher' : 'Create Voucher'}</h2>
                            <button className="Expenses-close-btn" onClick={() => setIsCreateOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Expenses-modal-body">
                            <div className="Expenses-form-row">
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Auto Receipt No</label>
                                    <input type="text" value={selectedExpense ? selectedExpense.voucherNumber : "AUTO-GENERATED"} disabled className="bg-gray-100" />
                                </div>
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Manual Receipt No</label>
                                    <input
                                        type="text"
                                        placeholder="Enter manual number"
                                        value={formData.manualReceiptNo}
                                        onChange={(e) => setFormData({ ...formData, manualReceiptNo: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="Expenses-form-row">
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Voucher Date<span className="Expenses-required">*</span></label>
                                    <input
                                        type="date"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    />
                                </div>
                                <div className="Expenses-form-group Expenses-half">
                                    <label>Paid From<span className="Expenses-required">*</span></label>
                                    <select
                                        value={formData.paidFromAccountId}
                                        onChange={(e) => setFormData({ ...formData, paidFromAccountId: e.target.value })}
                                    >
                                        <option value="">Select Account</option>
                                        {accounts.filter(a => a.type === 'ASSETS' && !['Sundry Debtors', 'Accounts Receivable', 'Account Receivable'].includes(a.groupName) && !['Accounts Receivable', 'Account Receivable'].includes(a.name)).map(acc => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Items Table */}
                            <div className="Expenses-items-table-wrapper">
                                <table className="Expenses-items-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '40%' }}>ACCOUNT</th>
                                            <th style={{ width: '20%' }}>AMOUNT</th>
                                            <th style={{ width: '30%' }}>NARRATION</th>
                                            <th style={{ width: '10%' }}>ACTION</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {formData.items.map((item, index) => (
                                            <tr key={index}>
                                                <td>
                                                    <select
                                                        value={item.accountId}
                                                        onChange={(e) => handleItemChange(index, 'accountId', e.target.value)}
                                                    >
                                                        <option value="">Search account...</option>
                                                        {accounts.filter(a => ['EXPENSES', 'LIABILITIES', 'EQUITY'].includes(a.type) || ['Sundry Debtors', 'Accounts Receivable', 'Account Receivable'].includes(a.groupName) || ['Accounts Receivable', 'Account Receivable'].includes(a.name)).map(acc => (
                                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        value={item.amount}
                                                        onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                                                        placeholder="0.00"
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="text"
                                                        value={item.narration}
                                                        onChange={(e) => handleItemChange(index, 'narration', e.target.value)}
                                                        placeholder="Narration for this item"
                                                    />
                                                </td>
                                                <td className="text-center">
                                                    <button className="Expenses-expenses-btn-icon-red" onClick={() => handleRemoveItem(index)}>
                                                        <Trash size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td className="text-right font-bold">Total:</td>
                                            <td className="font-bold pl-2">{formatCurrency(calculateTotal())}</td>
                                            <td></td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                </table>
                                <button className="Expenses-btn-add-row" onClick={handleAddItem}>
                                    + Add Row
                                </button>
                            </div>

                            <div className="Expenses-form-group mt-4">
                                <label>Voucher Narration</label>
                                <textarea
                                    rows="3"
                                    placeholder="Enter narration for this voucher..."
                                    value={formData.mainNarration}
                                    onChange={(e) => setFormData({ ...formData, mainNarration: e.target.value })}
                                ></textarea>
                            </div>

                            <div className="Expenses-signature-section mt-4">
                                <label className="Expenses-form-label font-bold block mb-2">Authorized Signature</label>
                                <div className="Expenses-signature-upload-box p-4 border-2 border-dashed border-gray-200 rounded-lg text-center">
                                    {signature ? (
                                        <div className="relative inline-block">
                                            <button 
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600"
                                                onClick={() => setSignature(null)}
                                            >
                                                <X size={12} />
                                            </button>
                                            <img src={signature} alt="Signature Preview" style={{ maxHeight: '100px' }} className="mx-auto" />
                                        </div>
                                    ) : (
                                        <button 
                                            className="Expenses-expenses-btn-success mx-auto" 
                                            style={{ backgroundColor: '#8ce043' }}
                                            onClick={handleSignatureUpload}
                                        >
                                            <Upload size={16} /> Upload Signature
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="Expenses-modal-footer">
                            <button className="Expenses-btn-cancel" onClick={() => setIsCreateOpen(false)}>Cancel</button>
                            <button className="Expenses-btn-save" onClick={handleSave}>{selectedExpense ? 'Update' : 'Save'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Modal */}
            {isDeleteOpen && (
                <div className="Expenses-modal-overlay">
                    <div className="Expenses-modal-content Expenses-small-modal">
                        <div className="Expenses-modal-header">
                            <h2>Delete Expense</h2>
                            <button className="Expenses-close-btn" onClick={() => setIsDeleteOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Expenses-modal-body">
                            <p>Are you sure you want to delete voucher <b>{selectedExpense?.voucherNumber}</b>?</p>
                        </div>
                        <div className="Expenses-modal-footer">
                            <button className="Expenses-btn-cancel" onClick={() => setIsDeleteOpen(false)}>Cancel</button>
                            <button className="Expenses-btn-delete-confirm" onClick={handleDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Expenses;
