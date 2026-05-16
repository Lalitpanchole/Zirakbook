import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Download,
    Eye, X, MapPin, Package, AlertCircle
} from 'lucide-react';
import './InventorySummary.css';
import axiosInstance from '../../../../api/axiosInstance';
import GetCompanyId from '../../../../api/GetCompanyId';
import { CompanyContext } from '../../../../context/CompanyContext';
import { useContext } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const InventorySummary = () => {
    const { formatCurrency, fetchCompanySettings } = useContext(CompanyContext);
    const [searchTerm, setSearchTerm] = useState('');
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [inventoryData, setInventoryData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showExportOptions, setShowExportOptions] = useState(false);
    const [sortBy, setSortBy] = useState('productName'); // productName, closing
    const [sortOrder, setSortOrder] = useState('asc'); // asc, desc
    const [showFinishedOnly, setShowFinishedOnly] = useState(false); // Finished stock = Out of Stock

    useEffect(() => {
        fetchCompanySettings();
    }, []);

    useEffect(() => {
        fetchInventorySummary();
    }, [startDate, endDate]);

    const fetchInventorySummary = async () => {
        setLoading(true);
        try {
            const companyId = GetCompanyId();
            if (companyId) {
                const response = await axiosInstance.get(`/reports/inventory-summary`, {
                    params: { companyId, startDate, endDate }
                });
                if (response.data.success) {
                    setInventoryData(response.data.data);
                }
            }
        } catch (error) {
            console.error("Error fetching inventory summary:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleView = (item) => {
        setSelectedItem(item);
        setShowViewModal(true);
    };

    const exportToExcel = () => {
        const worksheetData = inventoryData.map(row => ({
            'Product': row.productName,
            'SKU': row.sku,
            'Warehouse': row.warehouse,
            'Opening': row.opening,
            'Inward': row.inward,
            'Outward': row.outward,
            'Closing': row.closing,
            'Price': row.price,
            'Total Value': row.totalValue,
            'Status': row.status
        }));

        const ws = XLSX.utils.json_to_sheet(worksheetData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Inventory Summary");
        XLSX.writeFile(wb, `Inventory_Summary_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const exportToPDF = async () => {
        const doc = new jsPDF('l', 'mm', 'a4');

        // --- Register Arabic Font (Amiri TTF) from CDN ---
        let arabicFontLoaded = false;
        try {
            const fontUrl = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/amiri/Amiri-Regular.ttf';
            const fontResponse = await fetch(fontUrl);
            if (fontResponse.ok) {
                const fontBuffer = await fontResponse.arrayBuffer();
                const uint8Array = new Uint8Array(fontBuffer);
                let binary = '';
                const chunkSize = 8192;
                for (let i = 0; i < uint8Array.length; i += chunkSize) {
                    binary += String.fromCharCode(...uint8Array.subarray(i, i + chunkSize));
                }
                const base64Font = btoa(binary);
                doc.addFileToVFS('Amiri-Regular.ttf', base64Font);
                doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
                arabicFontLoaded = true;
            }
        } catch (e) {
            console.warn('Could not load Amiri Arabic font, PDF will render without Arabic:', e);
        }

        // Helper: check if text has Arabic characters
        const hasArabic = (text) => {
            if (!text) return false;
            return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
        };

        // Helper: build cell with Arabic font if needed
        const makeCell = (text) => {
            if (!arabicFontLoaded || !hasArabic(text)) return text || '-';
            return { content: text, styles: { font: 'Amiri', fontSize: 7 } };
        };

        doc.setFontSize(18);
        doc.text('Inventory Summary Report', 14, 15);
        doc.setFontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);
        if (startDate || endDate) {
            doc.text(`Period: ${startDate || 'Start'} to ${endDate || 'End'}`, 14, 28);
        }

        const tableColumn = ["Product", "SKU", "Warehouse", "Opening", "Inward", "Outward", "Closing", "Price", "Value", "Status"];
        const tableRows = inventoryData.map(row => {
            const productText = row.productNameArabic
                ? `${row.productName}\n${row.productNameArabic}`
                : row.productName;

            const warehouseText = row.warehouseArabic
                ? `${row.warehouse}\n${row.warehouseArabic}`
                : row.warehouse;

            return [
                makeCell(productText),
                row.sku,
                makeCell(warehouseText),
                row.opening,
                row.inward,
                row.outward,
                row.closing,
                formatCurrency(row.price),
                formatCurrency(row.totalValue),
                row.status
            ];
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 35,
            theme: 'grid',
            styles: { fontSize: 7 },
            headStyles: { fillColor: [44, 62, 80] },
            didParseCell: (data) => {
                if (!arabicFontLoaded && data.cell.styles.font === 'Amiri') {
                    data.cell.styles.font = 'helvetica';
                }
            }
        });

        doc.save(`Inventory_Summary_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const getStatusClass = (status) => {
        switch (status) {
            case 'In Stock': return 'status-success';
            case 'Low Stock': return 'status-warning';
            case 'Out of Stock': return 'status-danger';
            default: return 'status-neutral';
        }
    };

    const filteredData = inventoryData
        .filter(item => {
            const matchesSearch = (item.productName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.sku || '').toLowerCase().includes(searchTerm.toLowerCase());
            const matchesFinished = showFinishedOnly ? (item.closing || 0) <= 0 : true;
            return matchesSearch && matchesFinished;
        })
        .sort((a, b) => {
            let valA = a[sortBy];
            let valB = b[sortBy];

            if (typeof valA === 'string') {
                valA = valA.toLowerCase();
                valB = valB.toLowerCase();
            }

            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

    return (
        <div className="inventory-summary-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Inventory Summary</h1>
                    <p className="page-subtitle">Track stock movements and current status</p>
                </div>
                <div className="header-actions">
                    <div className="report-filters-group">
                        <div className="filter-item">
                            <label>From:</label>
                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div className="filter-item">
                            <label>To:</label>
                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                        {(startDate || endDate) && (
                            <button className="btn-clear-filters" onClick={() => { setStartDate(''); setEndDate(''); }}>Clear</button>
                        )}
                    </div>
                    <div className="export-dropdown-wrapper">
                        <button className="btn-export" onClick={() => setShowExportOptions(!showExportOptions)}>
                            <Download size={16} /> Export
                        </button>
                        {showExportOptions && (
                            <div className="export-menu">
                                <button onClick={() => { exportToExcel(); setShowExportOptions(false); }}>Excel File (.xlsx)</button>
                                <button onClick={() => { exportToPDF(); setShowExportOptions(false); }}>PDF Document (.pdf)</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="report-table-card">
                {/* Controls */}
                <div className="table-controls">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by Product or SKU..."
                            className="search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="report-secondary-filters">
                        <div className="filter-group">
                            <label><Filter size={14} /> Sort By:</label>
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                                <option value="productName">Product Name</option>
                                <option value="closing">Quantity (Closing)</option>
                            </select>
                            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                                <option value="asc">Ascending</option>
                                <option value="desc">Descending</option>
                            </select>
                        </div>
                        <div className="filter-group checkbox-filter">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={showFinishedOnly}
                                    onChange={(e) => setShowFinishedOnly(e.target.checked)}
                                />
                                <span>Finished Stock Only (Zero Qty)</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="table-container">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">Loading inventory data...</div>
                    ) : filteredData.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No inventory records found.</div>
                    ) : (
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Product</th>
                                    <th>SKU</th>
                                    <th>Warehouse</th>
                                    <th className="text-center">Opening</th>
                                    <th className="text-center">Inward</th>
                                    <th className="text-center">Outward</th>
                                    <th className="text-center">Closing</th>
                                    <th className="text-right">Price</th>
                                    <th className="text-right">Total Value</th>
                                    <th>Status</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredData.map((row, index) => (
                                    <tr key={index}>
                                        <td>{index + 1}</td>
                                        <td className="font-medium">{row.productName}</td>
                                        <td className="font-mono text-sm">{row.sku}</td>
                                        <td>{row.warehouse}</td>
                                        <td className="text-center text-gray-500">{row.opening}</td>
                                        <td className="text-center text-green-600">+{row.inward}</td>
                                        <td className="text-center text-red-500">-{row.outward}</td>
                                        <td className="text-center font-bold">{row.closing}</td>
                                        <td className="text-right">{formatCurrency(row.price)}</td>
                                        <td className="text-right font-bold">{formatCurrency(row.totalValue)}</td>
                                        <td>
                                            <span className={`status-pill ${getStatusClass(row.status)}`}>
                                                {row.status}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            <button
                                                className="btn-icon-view"
                                                title="View Details"
                                                onClick={() => handleView(row)}
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* View Modal */}
            {showViewModal && selectedItem && (
                <div className="inventory-view-modal-overlay" onClick={() => setShowViewModal(false)}>
                    <div className="inventory-view-modal-container" onClick={(e) => e.stopPropagation()}>
                        <div className="inventory-view-modal-header">
                            <div className="inventory-view-modal-title">
                                <Package size={20} />
                                <h2>Inventory Details</h2>
                            </div>
                            <button className="inventory-view-modal-close-icon" onClick={() => setShowViewModal(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="inventory-view-modal-body">
                            <div className="inventory-view-modal-hero">
                                <div className="inventory-view-modal-hero-left">
                                    <div className="inventory-view-modal-icon-box">
                                        <Package size={28} />
                                    </div>
                                    <div className="inventory-view-modal-hero-text">
                                        <h3>{selectedItem.productName}</h3>
                                        <span className="inventory-view-modal-sku">{selectedItem.sku}</span>
                                    </div>
                                </div>
                                <div className="inventory-view-modal-status">
                                    <span className={`inventory-view-modal-pill ${getStatusClass(selectedItem.status)}`}>
                                        {selectedItem.status}
                                    </span>
                                </div>
                            </div>

                            <div className="inventory-view-modal-info-grid">
                                <div className="inventory-view-modal-info-card">
                                    <label>Warehouse</label>
                                    <div className="inventory-view-modal-val">
                                        <MapPin size={14} /> {selectedItem.warehouse}
                                    </div>
                                </div>
                                <div className="inventory-view-modal-info-card">
                                    <label>Unit Price</label>
                                    <div className="inventory-view-modal-val">
                                        {formatCurrency(selectedItem.price)}
                                    </div>
                                </div>
                                <div className="inventory-view-modal-info-card">
                                    <label>Total Value</label>
                                    <div className="inventory-view-modal-val inventory-view-modal-highlight">
                                        {formatCurrency(selectedItem.totalValue)}
                                    </div>
                                </div>
                            </div>

                            <div className="inventory-view-modal-movement-box">
                                <h4 className="inventory-view-modal-section-title">Stock Movement Analysis</h4>
                                <div className="inventory-view-modal-stats-row">
                                    <div className="inventory-view-modal-stat-item">
                                        <span className="inventory-view-modal-stat-label">Opening</span>
                                        <span className="inventory-view-modal-stat-val">{selectedItem.opening}</span>
                                    </div>
                                    <div className="inventory-view-modal-stat-item inventory-view-modal-inward">
                                        <span className="inventory-view-modal-stat-label">Inward</span>
                                        <span className="inventory-view-modal-stat-val">+{selectedItem.inward}</span>
                                    </div>
                                    <div className="inventory-view-modal-stat-item inventory-view-modal-outward">
                                        <span className="inventory-view-modal-stat-label">Outward</span>
                                        <span className="inventory-view-modal-stat-val">-{selectedItem.outward}</span>
                                    </div>
                                    <div className="inventory-view-modal-stat-item inventory-view-modal-closing">
                                        <span className="inventory-view-modal-stat-label">Closing</span>
                                        <span className="inventory-view-modal-stat-val">{selectedItem.closing}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InventorySummary;
