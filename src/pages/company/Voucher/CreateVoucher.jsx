import React, { useState, useEffect } from 'react';
import { Search, Plus, Pencil, Trash2, X, Eye, Receipt, Upload, Trash, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import voucherService from '../../../services/voucherService';
import chartOfAccountsService from '../../../services/chartOfAccountsService';
import vendorService from '../../../services/vendorService';
import customerService from '../../../services/customerService';
import productService from '../../../services/productService';
import inventoryService from '../../../services/inventoryService';
import GetCompanyId from '../../../api/GetCompanyId';
import { CompanyContext } from '../../../context/CompanyContext';
import { AuthContext } from '../../../context/AuthContext';
import './CreateVoucher.css';
import './PrintVoucher.css';

const CreateVoucher = () => {
    const { formatCurrency } = React.useContext(CompanyContext);
    const { hasPermission } = React.useContext(AuthContext);
    const [entriesPerPage, setEntriesPerPage] = useState(10);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedVoucher, setSelectedVoucher] = useState(null);
    const [vouchers, setVouchers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Dropdown Data State
    const [accountList, setAccountList] = useState([]);
    const [vendorList, setVendorList] = useState([]);
    const [customerList, setCustomerList] = useState([]);
    const [productList, setProductList] = useState([]);
    const [warehouseList, setWarehouseList] = useState([]);

    // Form State
    const [formData, setFormData] = useState({
        voucherNumber: `V-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`,
        voucherType: 'JOURNAL',
        date: new Date().toISOString().split('T')[0],
        companyName: '',
        paidFromAccount: '',
        paidToParty: '',
        notes: ''
    });

    const [items, setItems] = useState([{ id: Date.now(), name: '', rate: 0, qty: 1, amount: 0 }]);
    const [logo, setLogo] = useState(null);
    const [signature, setSignature] = useState(null);

    // Fetch vouchers on component mount
    useEffect(() => {
        fetchVouchers();
        fetchDropdownData();
    }, []);

    const fetchDropdownData = async () => {
        try {
            const companyId = GetCompanyId();
            const [
                ledgersResponse,
                vendorsResponse,
                customersResponse,
                productsResponse,
                warehousesResponse
            ] = await Promise.allSettled([
                chartOfAccountsService.getAllLedgers(companyId),
                vendorService.getAllVendors(companyId),
                customerService.getAllCustomers(companyId),
                productService.getProducts(companyId),
                inventoryService.getWarehouses(companyId)
            ]);

            const getArray = (res) => {
                if (!res) return [];
                if (Array.isArray(res)) return res;
                if (res.data && Array.isArray(res.data)) return res.data;
                return [];
            };

            if (ledgersResponse.status === 'fulfilled') setAccountList(getArray(ledgersResponse.value));
            if (vendorsResponse.status === 'fulfilled') setVendorList(getArray(vendorsResponse.value));
            if (customersResponse.status === 'fulfilled') setCustomerList(getArray(customersResponse.value));
            if (productsResponse.status === 'fulfilled') setProductList(getArray(productsResponse.value));
            if (warehousesResponse.status === 'fulfilled') setWarehouseList(getArray(warehousesResponse.value));

        } catch (error) {
            console.error('Error fetching dropdown data:', error);
            toast.error('Failed to load some dropdown data');
        }
    };

    const fetchVouchers = async () => {
        setIsLoading(true);
        try {
            const companyId = GetCompanyId();
            const response = await voucherService.getVouchers(companyId);
            if (response.success) {
                setVouchers(response.data);
            }
        } catch (error) {
            console.error('Error fetching vouchers:', error);
            toast.error('Failed to fetch vouchers');
        } finally {
            setIsLoading(false);
        }
    };

    const handlePrint = () => {
        if (!selectedVoucher) return;

        const printFrame = document.createElement('iframe');
        printFrame.style.position = 'absolute';
        printFrame.style.top = '-1000px';
        printFrame.style.left = '-1000px';
        document.body.appendChild(printFrame);

        const doc = printFrame.contentWindow.document;

        // Define the styles within the iframe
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
                
                .details-grid { display: grid; grid-template-columns: 1fr; gap: 20px; margin-bottom: 30px; background: #f8fafc; padding: 15px; border-radius: 6px; }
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
                    ${selectedVoucher.logo ? `<img src="${selectedVoucher.logo}" class="logo" />` : '<div></div>'}
                    <div class="voucher-info">
                        <div class="voucher-title">${selectedVoucher.voucherType} VOUCHER</div>
                        <div class="voucher-no">NO: ${selectedVoucher.voucherNumber}</div>
                        <div class="v-date">Date: ${selectedVoucher.date ? new Date(selectedVoucher.date).toLocaleDateString() : ''}</div>
                    </div>
                </div>

                <div class="details-grid">
                    <div class="detail-group">
                        <label>VOUCHER TYPE</label>
                        <p>${selectedVoucher.voucherType}</p>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>ACCOUNT / DESCRIPTION</th>
                            <th style="width: 120px" class="text-right">DEBIT</th>
                            <th style="width: 120px" class="text-right">CREDIT</th>
                            <th>NARRATION</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${selectedVoucher.voucheritem?.map(item => `
                            <tr>
                                <td>${item.ledgerName || item.ledger?.name || item.productName || '-'}</td>
                                <td class="text-right">${item.debit ? formatCurrency(item.debit) : '-'}</td>
                                <td class="text-right">${item.credit ? formatCurrency(item.credit) : '-'}</td>
                                <td>${item.narration || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="footer">
                    <div class="notes-box">
                        <div class="notes-title">NOTES</div>
                        <div class="notes-content">${selectedVoucher.notes || "No additional notes provided."}</div>
                    </div>
                    <div class="totals">
                        <div class="total-row grand-total">
                            <span>Total Amount</span>
                            <span>${formatCurrency(selectedVoucher.totalAmount || 0)}</span>
                        </div>
                    </div>
                </div>

                <div class="signature-section">
                    ${selectedVoucher.signature ? `
                        <img src="${selectedVoucher.signature}" class="signature-img" />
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

    const handleSubmit = async () => {
        try {
            if (formData.voucherType === 'JOURNAL') {
                // Journal Validation
                if (Math.abs(journalTotals.dr - journalTotals.cr) > 0.01) {
                    toast.error('Total Debit must equal Total Credit');
                    return;
                }
                if (journalRows.some(r => !r.accountId || !r.type)) {
                    toast.error('All rows must have an Account and Type');
                    return;
                }

                // Payload for Journal
                const voucherData = {
                    ...formData,
                    isJournal: true,
                    journalRows: journalRows.map(r => ({
                        type: r.type,
                        accountId: parseInt(r.accountId),
                        debit: parseFloat(r.debit) || 0,
                        credit: parseFloat(r.credit) || 0,
                        narration: r.narration
                    })),
                    companyId: GetCompanyId(),
                    totalAmount: journalTotals.dr,
                    items: [],
                    logo,
                    signature
                };

                if (selectedVoucher && showEditModal) {
                    const response = await voucherService.updateVoucher(selectedVoucher.id, voucherData);
                    if (response.success) {
                        toast.success('Journal Voucher updated successfully');
                        fetchVouchers();
                        handleCloseModal();
                    }
                } else {
                    const response = await voucherService.createVoucher(voucherData);
                    if (response.success) {
                        toast.success('Journal Voucher created successfully');
                        fetchVouchers();
                        handleCloseModal();
                    }
                }
                return;
            }

            // Calculate total
            const totalAmount = items.reduce((sum, item) => sum + (item.amount || 0), 0);

            const voucherData = {
                ...formData,
                items: items.map(item => ({
                    productName: item.name,
                    quantity: item.qty,
                    rate: item.rate,
                    amount: item.amount
                })),
                totalAmount,
                companyId: GetCompanyId(),
                logo,
                signature
            };

            if (selectedVoucher && showEditModal) {
                // Update existing voucher
                const response = await voucherService.updateVoucher(selectedVoucher.id, voucherData);
                if (response.success) {
                    toast.success('Voucher updated successfully');
                    fetchVouchers();
                    handleCloseModal();
                }
            } else {
                // Create new voucher
                const response = await voucherService.createVoucher(voucherData);
                if (response.success) {
                    toast.success('Voucher created successfully');
                    fetchVouchers();
                    handleCloseModal();
                }
            }
        } catch (error) {
            console.error('Error saving voucher:', error);
            toast.error(error.response?.data?.message || 'Failed to save voucher');
        }
    };

    const handleDeleteConfirm = async () => {
        try {
            const response = await voucherService.deleteVoucher(selectedVoucher.id);
            if (response.success) {
                toast.success('Voucher deleted successfully');
                fetchVouchers();
                setShowDeleteModal(false);
                setSelectedVoucher(null);
            }
        } catch (error) {
            console.error('Error deleting voucher:', error);
            toast.error('Failed to delete voucher');
        }
    };

    const handleCloseModal = () => {
        setShowAddModal(false);
        setShowEditModal(false);
        setSelectedVoucher(null);
        setFormData({
            voucherNumber: `V-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`,
            voucherType: 'JOURNAL',
            date: new Date().toISOString().split('T')[0],
            companyName: '',
            paidFromAccount: '',
            paidToParty: '',
            notes: ''
        });
        setItems([{ id: Date.now(), name: '', rate: 0, qty: 1, amount: 0 }]);
        setLogo(null);
        setSignature(null);
    };

    const handleAddItem = () => {
        setItems([...items, { id: Date.now(), name: '', rate: 0, qty: 1, amount: 0 }]);
    };

    const handleRemoveItem = (id) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== id));
        }
    };

    const handleLogoUpload = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (readerEvent) => {
                    setLogo(readerEvent.target.result);
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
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

    const handleView = async (v) => {
        try {
            const response = await voucherService.getVoucher(v.id);
            if (response.success) {
                setSelectedVoucher(response.data);
                setShowViewModal(true);
            }
        } catch (error) {
            console.error('Error fetching voucher for view:', error);
            toast.error('Failed to load voucher details');
        }
    };

    const handleEdit = async (v) => {
        try {
            // Fetch detailed record from server
            const response = await voucherService.getVoucher(v.id);
            if (!response.success) return;
            const det = response.data;
            setSelectedVoucher(det);

            setFormData({
                voucherNumber: det.voucherNumber,
                voucherType: det.voucherType,
                date: new Date(det.date).toISOString().split('T')[0],
                companyName: det.companyName || '',
                paidFromAccount: det.paidFromAccount || '',
                paidFromLedgerId: det.paidFromLedgerId || '',
                paidToParty: det.paidToParty || det.vendor?.name || det.customer?.name || '',
                paidToLedgerId: det.paidToLedgerId || '',
                vendorId: det.vendorId || null,
                customerId: det.customerId || null,
                notes: det.notes || ''
            });

            setItems(det.voucheritem?.map(item => ({
                id: item.id,
                productId: item.productId,
                name: item.productName || item.product?.name,
                rate: item.rate,
                qty: item.quantity,
                amount: item.amount
            })) || [{ id: Date.now(), name: '', rate: 0, qty: 1, amount: 0 }]);

            // If it's a journal, fill journalRows
            if (det.voucherType === 'JOURNAL' && det.voucheritem?.length > 0) {
                setJournalRows(det.voucheritem.map(item => ({
                    id: item.id,
                    type: (item.debit > 0) ? 'Dr' : 'Cr',
                    accountId: item.ledgerId || '',
                    debit: item.debit || '',
                    credit: item.credit || '',
                    narration: item.narration || ''
                })));
            } else {
                setJournalRows([
                    { id: '1', type: 'Dr', accountId: '', debit: '', credit: '', narration: '' },
                    { id: '2', type: 'Cr', accountId: '', debit: '', credit: '', narration: '' }
                ]);
            }
            setLogo(det.logo);
            setSignature(det.signature);
            setShowEditModal(true);
        } catch (err) {
            console.error('Edit error:', err);
            toast.error('Failed to load edit details');
        }
    };

    const [journalRows, setJournalRows] = useState([
        { id: '1', type: 'Dr', accountId: '', debit: '', credit: '', narration: '' },
        { id: '2', type: 'Cr', accountId: '', debit: '', credit: '', narration: '' }
    ]);

    const handleJournalRowChange = (id, field, value) => {
        setJournalRows(prev => prev.map(row => {
            if (row.id === id) {
                const newRow = { ...row, [field]: value };
                if (field === 'type') {
                    newRow.debit = '';
                    newRow.credit = '';
                }
                return newRow;
            }
            return row;
        }));
    };

    const addJournalRow = () => {
        setJournalRows([...journalRows, { id: Date.now().toString(), type: 'Dr', accountId: '', debit: '', credit: '', narration: '' }]);
    };

    const removeJournalRow = (id) => {
        if (journalRows.length > 2) {
            setJournalRows(journalRows.filter(r => r.id !== id));
        } else {
            toast.error("Journal must have at least 2 rows");
        }
    };

    const journalTotals = React.useMemo(() => {
        return journalRows.reduce((acc, row) => ({
            dr: acc.dr + (parseFloat(row.debit) || 0),
            cr: acc.cr + (parseFloat(row.credit) || 0)
        }), { dr: 0, cr: 0 });
    }, [journalRows]);

    const handleDelete = (v) => {
        setSelectedVoucher(v);
        setShowDeleteModal(true);
    };

    // Filtered lists for Dropdowns
    const cashBankLedgers = accountList.filter(acc => {
        const sub = acc.accountsubgroup?.name?.toLowerCase() || '';
        return sub.includes('cash') || sub.includes('bank');
    });

    const payableLedgers = accountList.filter(acc => {
        const sub = acc.accountsubgroup?.name?.toLowerCase() || '';
        return sub.includes('payable');
    });

    const availableProducts = formData.warehouseId
        ? productList.filter(p => p.stock?.some(s => s.warehouseId === parseInt(formData.warehouseId)))
        : productList;

    return (
        <div className="Voucher-voucher-page">
            <div className="Voucher-page-header">
                <h1 className="Voucher-page-title">Journal Vouchers</h1>
                {hasPermission('create journal voucher') && (
                    <button className="Voucher-btn-add" style={{ backgroundColor: '#8ce043' }} onClick={() => setShowAddModal(true)}>
                        <Plus size={18} />
                        Create Journal Voucher
                    </button>
                )}
            </div>

            <div className="Voucher-voucher-card">
                <div className="Voucher-controls-row">
                    <div className="Voucher-entries-control">
                        <select
                            value={entriesPerPage}
                            onChange={(e) => setEntriesPerPage(Number(e.target.value))}
                            className="Voucher-entries-select"
                        >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                        </select>
                        <span className="Voucher-entries-text">entries per page</span>
                    </div>
                    <div className="Voucher-search-control">
                        <Search size={18} className="Voucher-search-icon" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="Voucher-search-input"
                        />
                    </div>
                </div>

                <div className="Voucher-table-container">
                    <table className="Voucher-voucher-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>DATE</th>
                                <th>VOUCHER NO</th>
                                <th>AMOUNT</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan="7" className="Voucher-text-center py-4">Loading vouchers...</td>
                                </tr>
                            ) : vouchers.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="Voucher-text-center py-4">No vouchers found</td>
                                </tr>
                            ) : vouchers.map((v, index) => (
                                <tr key={v.id}>
                                    <td>{index + 1}</td>
                                    <td>{new Date(v.date).toLocaleDateString()}</td>
                                    <td className="Voucher-voucher-no-text">{v.voucherNumber}</td>
                                    <td className="font-semibold Voucher-text-green-600">{formatCurrency(v.totalAmount || 0)}</td>
                                    <td>
                                        <div className="Voucher-voucher-action-buttons">
                                            <button className="Voucher-action-btn Voucher-btn-view" data-tooltip="View" onClick={() => handleView(v)}>
                                                <Eye size={18} />
                                            </button>
                                            {hasPermission('edit journal voucher') && (
                                                <button className="Voucher-action-btn Voucher-btn-edit" data-tooltip="Edit" onClick={() => handleEdit(v)}>
                                                    <Pencil size={18} />
                                                </button>
                                            )}
                                            {hasPermission('delete journal voucher') && (
                                                <button className="Voucher-action-btn Voucher-btn-delete" data-tooltip="Delete" onClick={() => handleDelete(v)}>
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="Voucher-pagination-row">
                    <p className="Voucher-pagination-info">Showing 1 to {vouchers.length} of {vouchers.length} entries</p>
                    <div className="Voucher-pagination-controls">
                        <button className="Voucher-pagination-btn disabled">Previous</button>
                        <button className="Voucher-pagination-btn active">1</button>
                        <button className="Voucher-pagination-btn disabled">Next</button>
                    </div>
                </div>
            </div>

            {/* Create/Edit Voucher Modal */}
            {(showAddModal || showEditModal) && (
                <div className="Voucher-modal-overlay">
                    <div className="Voucher-modal-content Voucher-voucher-modal">
                        <div className="Voucher-modal-header">
                            <h2 className="Voucher-modal-title">{showEditModal ? 'Edit Journal Voucher' : 'Create Journal Voucher'}</h2>
                            <button className="Voucher-close-btn" onClick={handleCloseModal}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Voucher-modal-body">
                            <div className="journal-mode-content">
                                <div className="Voucher-form-grid Voucher-mb-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                                    <div className="Voucher-form-group">
                                        <label className="Voucher-form-label">Voucher No</label>
                                        <input className="Voucher-form-input" value={formData.voucherNumber} onChange={(e) => setFormData({ ...formData, voucherNumber: e.target.value })} />
                                    </div>
                                    <div className="Voucher-form-group">
                                        <label className="Voucher-form-label">Date <span className="Voucher-text-red">*</span></label>
                                        <input type="date" className="Voucher-form-input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                                    </div>
                                    <div className="Voucher-form-group">
                                        <label className="Voucher-form-label">Ref No</label>
                                        <input className="Voucher-form-input" value={formData.manualReceiptNo} onChange={(e) => setFormData({ ...formData, manualReceiptNo: e.target.value })} placeholder="Optional" />
                                    </div>
                                </div>

                                <div className="Voucher-table-container Voucher-thin-border Voucher-mb-4">
                                    <table className="Voucher-voucher-items-table">
                                        <thead>
                                            <tr>
                                                <th style={{ width: '80px' }}>TYPE</th>
                                                <th>ACCOUNT</th>
                                                <th style={{ width: '150px' }}>DEBIT</th>
                                                <th style={{ width: '150px' }}>CREDIT</th>
                                                <th>NARRATION</th>
                                                <th style={{ width: '50px' }}></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {journalRows.map((row) => (
                                                <tr key={row.id}>
                                                    <td>
                                                        <select className="Voucher-form-input" value={row.type} onChange={(e) => handleJournalRowChange(row.id, 'type', e.target.value)}>
                                                            <option value="Dr">Dr</option>
                                                            <option value="Cr">Cr</option>
                                                        </select>
                                                    </td>
                                                    <td>
                                                        <select className="Voucher-form-input" value={row.accountId} onChange={(e) => handleJournalRowChange(row.id, 'accountId', e.target.value)}>
                                                            <option value="">Select Account</option>
                                                            {accountList.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                                                        </select>
                                                    </td>
                                                    <td>
                                                        <input className="Voucher-form-input Voucher-text-right" disabled={row.type === 'Cr'} value={row.debit} onChange={(e) => handleJournalRowChange(row.id, 'debit', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input className="Voucher-form-input Voucher-text-right" disabled={row.type === 'Dr'} value={row.credit} onChange={(e) => handleJournalRowChange(row.id, 'credit', e.target.value)} />
                                                    </td>
                                                    <td>
                                                        <input className="Voucher-form-input" value={row.narration} onChange={(e) => handleJournalRowChange(row.id, 'narration', e.target.value)} />
                                                    </td>
                                                    <td className="Voucher-text-center">
                                                        <button onClick={() => removeJournalRow(row.id)} className="Voucher-action-btn Voucher-btn-delete"><Trash2 size={16} /></button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <div className="Voucher-p-3 Voucher-bg-gray-50 Voucher-flex Voucher-justify-between Voucher-items-center Voucher-border-t">
                                        <button onClick={addJournalRow} className="Voucher-flex Voucher-items-center Voucher-text-blue-600"><Plus size={16} className="Voucher-mr-1" /> Add Line</button>
                                        <div className="Voucher-flex Voucher-gap-6 Voucher-font-bold Voucher-text-sm">
                                            <span>Total Dr: {formatCurrency(journalTotals.dr)}</span>
                                            <span>Total Cr: {formatCurrency(journalTotals.cr)}</span>
                                            <span className={Math.abs(journalTotals.dr - journalTotals.cr) < 0.01 ? 'text-green-600' : 'text-red-600'}>
                                                DIFF: {formatCurrency(Math.abs(journalTotals.dr - journalTotals.cr))}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="Voucher-form-group">
                                    <label className="Voucher-form-label">Master Narration</label>
                                    <textarea className="Voucher-form-input Voucher-h-20" value={formData.notes || ''} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Enter journal description..." />
                                </div>
                            </div>
                            <div className="Voucher-signature-section">
                                <span className="Voucher-signature-label">Signature</span>
                                <div className="Voucher-signature-upload-wrapper">
                                    {signature && (
                                        <div className="Voucher-signature-preview mb-3">
                                            <button className="Voucher-remove-sig" onClick={() => setSignature(null)}><X size={12} /></button>
                                            <img src={signature} alt="Signature" style={{ maxHeight: '80px', borderBottom: '1px solid #eee' }} />
                                        </div>
                                    )}
                                    <button className="Voucher-btn-upload-signature" onClick={handleSignatureUpload} style={{ backgroundColor: '#8ce043' }}>
                                        <Upload size={16} /> Upload Signature
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="Voucher-modal-footer">
                            <button className="Voucher-btn-cancel" onClick={handleCloseModal}>Cancel</button>
                            <button className="Voucher-btn-submit" onClick={handleSubmit}>
                                {showEditModal ? 'Update Voucher' : 'Save Voucher'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Voucher Modal */}
            {showViewModal && (
                <div className="Voucher-modal-overlay">
                    <div className="Voucher-modal-content Voucher-voucher-modal">
                        <div className="Voucher-modal-header">
                            <div className="Voucher-flex Voucher-items-center Voucher-gap-4">
                                <h2 className="Voucher-modal-title">View Voucher</h2>
                                <button className="Voucher-action-btn Voucher-btn-view no-print" onClick={handlePrint} title="Print Voucher">
                                    <Printer size={18} />
                                </button>
                            </div>
                            <button className="Voucher-close-btn no-print" onClick={() => setShowViewModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Voucher-modal-body print-section">
                            <div className="Voucher-view-header-grid">
                                <div className="Voucher-view-group">
                                    <label>VOUCHER TYPE</label>
                                    <span className={`type-badge ${(selectedVoucher?.voucherType || '').toLowerCase()}`}>
                                        {selectedVoucher?.voucherType}
                                    </span>
                                </div>
                                <div className="Voucher-view-group">
                                    <label>VOUCHER NO</label>
                                    <p className="Voucher-voucher-no-text">{selectedVoucher?.voucherNumber}</p>
                                </div>
                                <div className="Voucher-view-group">
                                    <label>DATE</label>
                                    <p>{selectedVoucher?.date ? new Date(selectedVoucher.date).toLocaleDateString() : ''}</p>
                                </div>
                            </div>

                            {/* <div className="view-party-info mt-4">
                                <div className="Voucher-view-group">
                                    <label>CUSTOMER/VENDOR</label>
                                    <p className="Voucher-font-bold text-lg">{selectedVoucher?.paidToParty}</p>
                                </div>
                            </div> */}

                            <div className="Voucher-product-details-header mt-5">
                                <h3 className="Voucher-product-details-title">Product Details</h3>
                            </div>

                            <table className="Voucher-voucher-items-table Voucher-view-mode">
                                <thead>
                                    <tr>
                                        <th>ACCOUNT</th>
                                        <th style={{ width: '120px' }}>DEBIT</th>
                                        <th style={{ width: '120px' }}>CREDIT</th>
                                        <th>NARRATION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedVoucher?.voucheritem?.map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.ledgerName || item.ledger?.name || item.productName || '-'}</td>
                                            <td className="Voucher-text-right">{item.debit ? formatCurrency(item.debit) : '-'}</td>
                                            <td className="Voucher-text-right">{item.credit ? formatCurrency(item.credit) : '-'}</td>
                                            <td>{item.narration || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="Voucher-voucher-footer-grid mt-4">
                                <div className="notes-section">
                                    <label className="Voucher-form-label">Notes</label>
                                    <p className="text-gray-600 Voucher-bg-gray-50 Voucher-p-3 rounded-lg min-h-[80px]">
                                        {selectedVoucher?.notes || "No additional notes provided."}
                                    </p>
                                </div>
                                <div className="Voucher-totals-section">
                                    <div className="Voucher-total-row Voucher-grand-total">
                                        <span>Total</span>
                                        <span>{formatCurrency(selectedVoucher?.totalAmount || 0)}</span>
                                    </div>
                                    {selectedVoucher?.signature && (
                                        <div className="view-signature mt-4">
                                            <label className="Voucher-signature-label text-xs">AUTHORIZED SIGNATURE</label>
                                            <img src={selectedVoucher.signature} alt="Signature" style={{ maxHeight: '60px', marginTop: '5px' }} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="Voucher-modal-footer no-print">
                            <button className="Voucher-btn-cancel" onClick={() => setShowViewModal(false)}>Close</button>
                            <button className="Voucher-btn-print" onClick={handlePrint}>
                                <Printer size={16} className="mr-2" /> Print
                            </button>
                            <button className="Voucher-btn-submit" style={{ backgroundColor: '#4dd0e1' }} onClick={() => { setShowViewModal(false); setShowEditModal(true); }}>Edit Voucher</button>
                        </div>
                    </div>
                </div>
            )}
            {showDeleteModal && (
                <div className="Voucher-modal-overlay">
                    <div className="Voucher-modal-content" style={{ maxWidth: '400px' }}>
                        <div className="Voucher-modal-header">
                            <h2 className="Voucher-modal-title">Delete Voucher</h2>
                            <button className="Voucher-close-btn" onClick={() => setShowDeleteModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="Voucher-modal-body">
                            <p>Are you sure you want to delete voucher <strong>{selectedVoucher?.voucherNo}</strong>?</p>
                        </div>
                        <div className="Voucher-modal-footer">
                            <button className="Voucher-btn-cancel" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                            <button className="Voucher-btn-submit" style={{ backgroundColor: '#ef4444' }} onClick={handleDeleteConfirm}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreateVoucher;
