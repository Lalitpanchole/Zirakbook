export const mockAdapter = async (config) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const url = config.url || '';
            const method = config.method ? config.method.toLowerCase() : 'get';
            
            let data = {};

            if (url.includes('/auth/login') || url.includes('/login')) {
                // Determine user based on email from request body
                let userEmail = '';
                try {
                    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
                    userEmail = body?.email?.toLowerCase() || '';
                } catch (e) {
                    userEmail = '';
                }

                if (userEmail === 'superadmin@gmail.com') {
                    data = {
                        token: "superadmin_token_12345",
                        user: { id: 0, name: "Super Admin", role: "SUPERADMIN" },
                        message: "Login successful as Superadmin (Mocked)"
                    };
                } else if (userEmail === 'company@gmail.com') {
                    data = {
                        token: "company_token_67890",
                        user: { id: 1, name: "Company Admin", role: "COMPANY", companyId: 1 },
                        message: "Login successful as Company (Mocked)"
                    };
                } else {
                    data = {
                        token: "dummy_token_12345",
                        user: { id: 2, name: "Dummy User", role: "USER", companyId: 1 },
                        message: "Login successful (Mocked)"
                    };
                }
            } else if (method === 'get') {
                // If the URL ends with a number or UUID, it's likely a single item fetch
                const isSingleItem = url.match(/\/[0-9a-fA-F-]+(\?.*)?$/);
                if (url.includes('/companies')) {
                    data = [
                        { id: 1, name: "Kiaan Solutions", email: "info@kiaan.com", phone: "+91 9876543210", planId: 1, planType: "Yearly", startDate: "2024-01-01", endDate: "2025-01-01", status: "active", logo: "https://api.dicebear.com/7.x/initials/svg?seed=KS" },
                        { id: 2, name: "Zirak IT", email: "contact@zirak.com", phone: "+91 1234567890", planId: 2, planType: "Monthly", startDate: "2024-05-01", endDate: "2024-06-01", status: "active", logo: "https://api.dicebear.com/7.x/initials/svg?seed=ZIT" }
                    ];
                } else if (url.includes('/plans')) {
                    data = [
                        { id: 1, name: "Bronze Plan", storageCapacity: "5GB", billingCycle: "Monthly", price: 50 },
                        { id: 2, name: "Silver Plan", storageCapacity: "20GB", billingCycle: "Yearly", price: 500 },
                        { id: 3, name: "Gold Plan", storageCapacity: "Unlimited", billingCycle: "Yearly", price: 1000 }
                    ];
                } else if (url.includes('/payments')) {
                    data = [
                        { id: 1, transactionId: "TRX88219901", date: "2024-05-10T10:00:00Z", customer: "Kiaan Solutions", paymentMethod: "Credit Card", amount: 500, status: "Success" },
                        { id: 2, transactionId: "TRX88219902", date: "2024-05-12T14:30:00Z", customer: "Zirak IT", paymentMethod: "Bank Transfer", amount: 50, status: "Pending" },
                        { id: 3, transactionId: "TRX88219903", date: "2024-05-14T09:15:00Z", customer: "Global Trade Inc", paymentMethod: "PayPal", amount: 1200, status: "Success" }
                    ];
                } else if (isSingleItem) {
                    data = {
                        id: 1,
                        name: "Kiaan Solutions",
                        email: "info@kiaan.com",
                        phone: "+1 234 567 890",
                        website: "https://kiaan.com",
                        address: "123 Business St",
                        city: "New York",
                        state: "NY",
                        zip: "10001",
                        country: "United States",
                        currency: "USD",
                        inventoryConfig: {
                            reserveOnQuotation: true,
                            reserveOnSO: false,
                            challanAction: 'ISSUE'
                        },
                        status: "Active",
                        createdAt: new Date().toISOString()
                    };
                } else if (url.includes('password-requests')) {
                    data = [
                        { 
                            id: 1, 
                            createdAt: new Date().toISOString(), 
                            status: 'Pending', 
                            user: { name: 'Alice Smith', email: 'alice@example.com', role: 'EMPLOYEE' } 
                        },
                        { 
                            id: 2, 
                            createdAt: new Date().toISOString(), 
                            status: 'Approved', 
                            user: { name: 'Bob Johnson', email: 'bob@example.com', role: 'ADMIN' } 
                        }
                    ];
                } else {
                    // Otherwise, return a list
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Dummy Item 1", title: "Dummy Item 1", price: 100, amount: 100, status: "Active", date: "2024-01-01", createdAt: new Date().toISOString() },
                            { id: 2, name: "Dummy Item 2", title: "Dummy Item 2", price: 200, amount: 200, status: "Active", date: "2024-01-02", createdAt: new Date().toISOString() },
                            { id: 3, name: "Dummy Item 3", title: "Dummy Item 3", price: 300, amount: 300, status: "Active", date: "2024-01-03", createdAt: new Date().toISOString() }
                        ]
                    };
                }
                
                // Some specific endpoints might expect data nested in an object
                if (url.includes('/superadmin/dashboard/stats') && !url.includes('company-stats')) {
                    data = {
                        stats: { totalCompanies: 10, totalRequests: 5, totalRevenue: 50000, todaySignups: 2 },
                        charts: { 
                            growthData: [{name: 'Jan', val: 10}, {name: 'Feb', val: 20}], 
                            revenueData: [{name: 'Jan', val: 1000}, {name: 'Feb', val: 2000}] 
                        }
                    };
                } else if (url.includes('/bank-transfers')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, date: new Date().toISOString(), fromAccount: { id: 1, name: "Main Bank Account" }, toAccount: { id: 2, name: "Petty Cash" }, amount: 1000, reference: "TRF-001", description: "Monthly petty cash replenishment" }
                        ]
                    };
                } else if (url.includes('/expenses')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, voucherNumber: "EXP-001", date: new Date().toISOString(), ledger: { name: "Electricity Expense" }, amount: 500, status: "Paid", description: "Office electricity bill" }
                        ]
                    };
                } else if (url.includes('/income')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, voucherNumber: "INC-001", date: new Date().toISOString(), ledger: { name: "Interest Income" }, amount: 200, status: "Received", description: "Fixed deposit interest" }
                        ]
                    };
                } else if (url.includes('/contra')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, voucherNumber: "CON-001", date: new Date().toISOString(), fromLedger: { name: "Cash" }, toLedger: { name: "Bank" }, amount: 5000, description: "Cash deposit to bank" }
                        ]
                    };
                } else if (url.includes('/chart-of-accounts/types')) {
                    data = {
                        success: true,
                        data: [
                            { groupId: 1, groupName: "ASSETS", accounts: [{ accountTypeId: 1, accountTypeName: "Current Assets" }, { accountTypeId: 2, accountTypeName: "Fixed Assets" }] },
                            { groupId: 2, groupName: "LIABILITIES", accounts: [{ accountTypeId: 3, accountTypeName: "Current Liabilities" }, { accountTypeId: 4, accountTypeName: "Long Term Liabilities" }] },
                            { groupId: 3, groupName: "EQUITY", accounts: [{ accountTypeId: 5, accountTypeName: "Equity Capital" }] },
                            { groupId: 4, groupName: "INCOME", accounts: [{ accountTypeId: 6, accountTypeName: "Operating Income" }] },
                            { groupId: 5, groupName: "EXPENSES", accounts: [{ accountTypeId: 7, accountTypeName: "Operating Expenses" }] }
                        ]
                    };
                } else if (url.includes('/chart-of-accounts')) {
                    data = {
                        success: true,
                        data: [
                            {
                                id: 1, name: "ASSETS", type: "ASSETS", accountsubgroup: [
                                    {
                                        id: 1, name: "Current Assets", ledger: [
                                            { id: 1, name: "Main Bank Account", currentBalance: 50000, isEnabled: true, groupId: 1, subGroupId: 1 },
                                            { id: 2, name: "Petty Cash", currentBalance: 1000, isEnabled: true, groupId: 1, subGroupId: 1 }
                                        ]
                                    },
                                    {
                                        id: 2, name: "Fixed Assets", ledger: [
                                            { id: 3, name: "Office Equipment", currentBalance: 15000, isEnabled: true, groupId: 1, subGroupId: 2 }
                                        ]
                                    }
                                ],
                                ledger: []
                            },
                            {
                                id: 2, name: "LIABILITIES", type: "LIABILITIES", accountsubgroup: [
                                    {
                                        id: 3, name: "Current Liabilities", ledger: [
                                            { id: 4, name: "Accounts Payable", currentBalance: 5000, openingBalance: 0, isEnabled: true, groupId: 2, subGroupId: 3 }
                                        ]
                                    }
                                ],
                                ledger: []
                            },
                            {
                                id: 3, name: "EQUITY", type: "EQUITY", accountsubgroup: [], ledger: [
                                    { id: 5, name: "Owner's Equity", currentBalance: 61000, openingBalance: 0, isEnabled: true, groupId: 3, subGroupId: null }
                                ]
                            },
                            {
                                id: 4, name: "INCOME", type: "INCOME", accountsubgroup: [], ledger: [
                                    { id: 6, name: "Sales Revenue", currentBalance: 10000, openingBalance: 0, isEnabled: true, groupId: 4, subGroupId: null }
                                ]
                            },
                            {
                                id: 5, name: "EXPENSES", type: "EXPENSES", accountsubgroup: [], ledger: [
                                    { id: 7, name: "Rent Expense", currentBalance: 2000, openingBalance: 0, isEnabled: true, groupId: 5, subGroupId: null }
                                ]
                            }
                        ]
                    };
                } else if (url.includes('/chart-of-accounts/ledgers/') && url.includes('/transactions')) {
                    const match = url.match(/\/ledgers\/(\d+)\/transactions/);
                    const ledgerId = match ? parseInt(match[1]) : 0;
                    data = {
                        success: true,
                        data: [
                            { 
                                id: 1001, 
                                date: "2024-06-01", 
                                amount: 12000, 
                                debitLedgerId: ledgerId, 
                                creditLedgerId: 201, 
                                voucherNumber: "JV-001", 
                                voucherType: "JOURNAL",
                                debitLedger: { name: "Current Account" },
                                creditLedger: { name: "HDFC Bank" },
                                debitLedgerName: "Current Account",
                                creditLedgerName: "HDFC Bank"
                            },
                            { 
                                id: 1002, 
                                date: "2024-06-03", 
                                amount: 5000, 
                                debitLedgerId: 501, 
                                creditLedgerId: ledgerId, 
                                voucherNumber: "INV-2024-001", 
                                voucherType: "INVOICE",
                                invoice: { invoiceNumber: "INV-2024-001", customer: { name: "Global Solutions", nameArabic: "الولول للحلول العالمية" } },
                                debitLedgerName: "Sales Revenue",
                                creditLedgerName: "Cash in Hand"
                            },
                            { 
                                id: 1003, 
                                date: "2024-06-05", 
                                amount: 3500, 
                                debitLedgerId: ledgerId, 
                                creditLedgerId: 401, 
                                voucherNumber: "RCPT-001", 
                                voucherType: "RECEIPT",
                                receipt: { receiptNumber: "RCPT-001", customer: { name: "Global Solutions" } },
                                debitLedgerName: "Cash in Hand",
                                creditLedgerName: "Accounts Receivable"
                            },
                            { 
                                id: 1004, 
                                date: "2024-06-08", 
                                amount: 1500, 
                                debitLedgerId: 601, 
                                creditLedgerId: ledgerId, 
                                voucherNumber: "EXP-101", 
                                voucherType: "EXPENSE",
                                debitLedgerName: "Office Rent",
                                creditLedgerName: "Cash in Hand"
                            },
                            { 
                                id: 1005, 
                                date: "2024-06-12", 
                                amount: 8000, 
                                debitLedgerId: ledgerId, 
                                creditLedgerId: 301, 
                                voucherNumber: "BILL-505", 
                                voucherType: "BILL",
                                purchaseBill: { billNumber: "BILL-505", vendor: { name: "Tech Suppliers Ltd", nameArabic: "شركة توريد التكنولوجيا" } },
                                debitLedgerName: "Inventory",
                                creditLedgerName: "Accounts Payable"
                            },
                            { 
                                id: 1006, 
                                date: "2024-06-15", 
                                amount: 2500, 
                                debitLedgerId: ledgerId, 
                                creditLedgerId: 201, 
                                voucherNumber: "JV-002", 
                                voucherType: "JOURNAL",
                                debitLedgerName: "Petty Cash",
                                creditLedgerName: "HDFC Bank"
                            },
                            { 
                                id: 1007, 
                                date: "2024-06-18", 
                                amount: 1200, 
                                debitLedgerId: 701, 
                                creditLedgerId: ledgerId, 
                                voucherNumber: "INV-2024-002", 
                                voucherType: "INVOICE",
                                invoice: { invoiceNumber: "INV-2024-002", customer: { name: "Al-Futtaim Group", nameArabic: "مجموعة الفطيم" } },
                                debitLedgerName: "Sales Revenue",
                                creditLedgerName: "Cash in Hand"
                            },
                            { 
                                id: 1008, 
                                date: "2024-06-20", 
                                amount: 4500, 
                                debitLedgerId: ledgerId, 
                                creditLedgerId: 402, 
                                voucherNumber: "RCPT-002", 
                                voucherType: "RECEIPT",
                                receipt: { receiptNumber: "RCPT-002", customer: { name: "Al-Futtaim Group" } },
                                debitLedgerName: "Cash in Hand",
                                creditLedgerName: "Accounts Receivable"
                            },
                            { 
                                id: 1009, 
                                date: "2024-06-25", 
                                amount: 300, 
                                debitLedgerId: 602, 
                                creditLedgerId: ledgerId, 
                                voucherNumber: "EXP-102", 
                                voucherType: "EXPENSE",
                                debitLedgerName: "Electricity Bill",
                                creditLedgerName: "Cash in Hand"
                            }
                        ]
                    };
                } else if (url.includes('/income')) {
                    const match = url.match(/\/income\/([^\/?]+)/);
                    if (match && !url.includes('companyId')) {
                        const vNum = match[1];
                        data = {
                            success: true,
                            data: {
                                id: 1,
                                voucherNumber: vNum,
                                date: "2024-06-30",
                                manualReceiptNo: "INC-REF-501",
                                receivedIn: { id: 2, name: "HDFC Bank" },
                                receivedInAccountId: 2,
                                totalAmount: 15000,
                                mainNarration: "Interest income and consulting fees.",
                                signature: null,
                                items: [
                                    { accountId: 401, amount: 12000, narration: "Consulting Service Fee" },
                                    { accountId: 402, amount: 3000, narration: "Bank Interest" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, date: "2024-06-30", voucherNumber: "IV-2024-001", manualReceiptNo: "INC-REF-501", receivedIn: { name: "HDFC Bank" }, accounts: "Consulting, Interest", totalAmount: 15000, mainNarration: "Monthly income" },
                                { id: 2, date: "2024-06-29", voucherNumber: "IV-2024-002", manualReceiptNo: "INC-REF-502", receivedIn: { name: "Cash in Hand" }, accounts: "Miscellaneous", totalAmount: 500, mainNarration: "Old scrap sale" }
                            ]
                        };
                    }
                } else if (url.includes('/expenses')) {
                    const match = url.match(/\/expenses\/([^\/?]+)/);
                    if (match && !url.includes('companyId')) {
                        const vNum = match[1];
                        data = {
                            success: true,
                            data: {
                                id: 1,
                                voucherNumber: vNum,
                                date: "2024-06-28",
                                manualReceiptNo: "EXP-REF-101",
                                paidFrom: { id: 1, name: "Cash in Hand" },
                                paidFromAccountId: 1,
                                totalAmount: 4500,
                                mainNarration: "Office utilities and stationery expenses.",
                                signature: null,
                                items: [
                                    { accountId: 501, amount: 3500, narration: "Electricity Bill" },
                                    { accountId: 502, amount: 1000, narration: "Stationery items" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, date: "2024-06-28", voucherNumber: "EV-2024-001", manualReceiptNo: "EXP-REF-101", paidFrom: { name: "Cash in Hand" }, accounts: "Electricity, Stationery", totalAmount: 4500, mainNarration: "Office utilities" },
                                { id: 2, date: "2024-06-27", voucherNumber: "EV-2024-002", manualReceiptNo: "EXP-REF-102", paidFrom: { name: "HDFC Bank" }, accounts: "Travel, Meals", totalAmount: 2200, mainNarration: "Client meeting travel" }
                            ]
                        };
                    }
                } else if (url.includes('/vouchers')) {
                    const match = url.match(/\/vouchers\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                voucherNumber: `V-2024-00${match[1]}`,
                                date: "2024-06-25",
                                voucherType: "JOURNAL",
                                totalAmount: 5000,
                                notes: "Adjustment entry for monthly maintenance.",
                                logo: null,
                                signature: null,
                                voucheritem: [
                                    { id: 901, ledgerId: 101, ledgerName: "Maintenance Expense", debit: 5000, credit: 0, narration: "Being maintenance fee paid" },
                                    { id: 902, ledgerId: 201, ledgerName: "HDFC Bank", debit: 0, credit: 5000, narration: "Paid via bank" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, voucherNumber: "V-2024-001", date: "2024-06-25", totalAmount: 5000, voucherType: "JOURNAL" },
                                { id: 2, voucherNumber: "V-2024-002", date: "2024-06-24", totalAmount: 12000, voucherType: "JOURNAL" }
                            ]
                        };
                    }
                } else if (url.includes('/purchase-bills')) {
                    const match = url.match(/\/purchase-bills\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                billNumber: `BILL-2024-00${match[1]}`,
                                date: "2024-06-18",
                                dueDate: "2024-07-18",
                                vendorId: 1,
                                vendor: { 
                                    name: "Tech Logistics Ltd", 
                                    billingName: "Tech Logistics Ltd (Accounts)",
                                    billingAddress: "789 Industrial Area",
                                    billingCity: "San Jose",
                                    billingState: "CA",
                                    billingZipCode: "95112",
                                    billingCountry: "USA",
                                    phone: "+1 555 010 2233",
                                    email: "procurement@techlogistics.com"
                                },
                                purchaseOrderId: 1,
                                purchaseorder: { id: 1, orderNumber: "PO-2024-001" },
                                totalAmount: 15750,
                                taxAmount: 750,
                                discountAmount: 0,
                                overallDiscount: 5,
                                overallDiscountType: "percentage",
                                notes: "Bill generated against PO-2024-001.",
                                terms: "Net 30",
                                purchasebillitem: [
                                    { id: 801, productId: 1, warehouseId: 1, quantity: 50, rate: 300, taxRate: 5, discount: 0, amount: 15750, description: "Bulk Office Chairs" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, billNumber: "BILL-2024-001", purchaseorder: { orderNumber: "PO-2024-001" }, vendor: { name: "Tech Logistics Ltd" }, date: "2024-06-18", totalAmount: 15750, status: "UNPAID" },
                                { id: 2, billNumber: "BILL-2024-002", purchaseorder: { orderNumber: "PO-2024-005" }, vendor: { name: "Prime Supplies" }, date: "2024-06-15", totalAmount: 8400, status: "PAID" }
                            ]
                        };
                    }
                } else if (url.includes('/purchase-payments')) {
                    const match = url.match(/\/purchase-payments\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                paymentNumber: `PAY-2024-00${match[1]}`,
                                date: "2024-06-20",
                                vendorId: 1,
                                vendor: { 
                                    name: "Tech Logistics Ltd", 
                                    email: "procurement@techlogistics.com", 
                                    phone: "+1 555 010 2233",
                                    billingAddress: "789 Industrial Area, San Jose",
                                    ledger: { currentBalance: 50000 }
                                },
                                purchaseBillId: 1,
                                purchasebill: { id: 1, billNumber: "BILL-2024-101", balanceAmount: 0 },
                                amount: 15750,
                                paymentMode: "Bank Transfer",
                                cashBankAccountId: 1,
                                notes: "Full payment for office chairs receipt."
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, paymentNumber: "PAY-2024-001", vendor: { name: "Tech Logistics Ltd" }, purchasebill: { billNumber: "BILL-2024-101" }, date: "2024-06-20", paymentMode: "Bank Transfer", amount: 15750 },
                                { id: 2, paymentNumber: "PAY-2024-002", vendor: { name: "Prime Supplies" }, purchasebill: { billNumber: "BILL-2024-105" }, date: "2024-06-18", paymentMode: "UPI", amount: 4200 }
                            ]
                        };
                    }
                } else if (url.includes('/purchase-orders')) {
                    const match = url.match(/\/purchase-orders\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                orderNumber: `PO-2024-00${match[1]}`,
                                date: "2024-06-12",
                                expectedDate: "2024-06-25",
                                vendorId: 1,
                                vendor: { name: "Tech Logistics Ltd", address: "789 Industrial Area, San Jose", phone: "+1 555 010 2233", email: "procurement@techlogistics.com" },
                                purchasequotation: { id: 1, quotationNumber: "PQ-2024-001" },
                                totalAmount: 15750,
                                status: "Open",
                                notes: "Expedite shipment if possible.",
                                overallDiscount: 5,
                                overallDiscountType: "percentage",
                                purchaseorderitem: [
                                    { id: 701, productId: 1, warehouseId: 1, quantity: 50, rate: 300, discount: 0, taxRate: 5, amount: 15750, description: "Bulk Office Chairs" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, orderNumber: "PO-2024-001", purchasequotation: { quotationNumber: "PQ-2024-001" }, vendor: { name: "Tech Logistics Ltd" }, date: "2024-06-12", expectedDate: "2024-06-25", totalAmount: 15750, status: "Open" },
                                { id: 2, orderNumber: "PO-2024-002", purchasequotation: { quotationNumber: "PQ-2024-005" }, vendor: { name: "Prime Supplies" }, date: "2024-06-10", expectedDate: "2024-06-20", totalAmount: 8400, status: "Received" }
                            ]
                        };
                    }
                } else if (url.includes('/grns')) {
                    const match = url.match(/\/grns\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                grnNumber: `GRN-2024-00${match[1]}`,
                                date: "2024-06-15",
                                vendorId: 1,
                                vendor: { name: "Tech Logistics Ltd", address: "789 Industrial Area, San Jose", phone: "+1 555 010 2233", email: "procurement@techlogistics.com" },
                                purchaseOrderId: 1,
                                purchaseorder: { id: 1, orderNumber: "PO-2024-001", purchaseorderitem: [{ productId: 1, quantity: 50 }] },
                                status: "Completed",
                                notes: "Vehicle: CA-05-GR-4412\nManual Ref: M-GRN-992\nLogistics: Standard Ground\nRemarks: All items received in good condition.",
                                goodsreceiptnoteitem: [
                                    { id: 601, productId: 1, warehouseId: 1, quantity: 50, description: "Bulk Office Chairs" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, grnNumber: "GRN-2024-001", purchaseorder: { orderNumber: "PO-2024-001" }, vendor: { name: "Tech Logistics Ltd" }, date: "2024-06-15", status: "Completed" },
                                { id: 2, grnNumber: "GRN-2024-002", purchaseorder: { orderNumber: "PO-2024-005" }, vendor: { name: "Prime Supplies" }, date: "2024-06-12", status: "Partial" }
                            ]
                        };
                    }
                } else if (url.includes('/purchase-quotations')) {
                    const match = url.match(/\/purchase-quotations\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                quotationNumber: `PQ-2024-00${match[1]}`,
                                manualReference: `M-PQ-${match[1]}`,
                                date: "2024-06-10",
                                expiryDate: "2024-06-30",
                                vendorId: 1,
                                vendor: { 
                                    name: "Tech Logistics Ltd", 
                                    billingAddress: "789 Industrial Area, San Jose, CA", 
                                    email: "procurement@techlogistics.com", 
                                    phone: "+1 555 010 2233",
                                    bankNameBranch: "Silicon Valley Bank, SJ",
                                    bankAccountNumber: "SVB-9988776655",
                                    bankIFSC: "SVB00123",
                                    accountName: "Tech Logistics Ltd"
                                },
                                totalAmount: 15750,
                                status: "Pending",
                                notes: "Initial price quote for Q3 inventory.",
                                terms: "Payment within 30 days of delivery.",
                                overallDiscount: 5,
                                overallDiscountType: "percentage",
                                purchasequotationitem: [
                                    { id: 501, productId: 1, warehouseId: 1, quantity: 50, rate: 300, discount: 0, taxRate: 5, amount: 15750, description: "Bulk Office Chairs" }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, quotationNumber: "PQ-2024-001", vendor: { name: "Tech Logistics Ltd" }, date: "2024-06-10", expiryDate: "2024-06-30", totalAmount: 15750, status: "Pending" },
                                { id: 2, quotationNumber: "PQ-2024-002", vendor: { name: "Prime Supplies" }, date: "2024-06-08", expiryDate: "2024-06-25", totalAmount: 8400, status: "Accepted" }
                            ]
                        };
                    }
                } else if (url.includes('/sales-returns')) {
                    const match = url.match(/\/sales-returns\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                returnNumber: `RET-2024-00${match[1]}`,
                                autoVoucherNo: `VOU-RET-00${match[1]}`,
                                date: "2024-06-05",
                                customerId: 1,
                                customer: { name: "Global Trade Inc", billingAddress: "123 Business Ave" },
                                invoiceId: 1,
                                invoice: { invoiceNumber: "INV-2024-001" },
                                reason: "Damaged during transit",
                                status: "Processed",
                                totalAmount: 450,
                                salesreturnitem: [
                                    { id: 401, productId: 1, warehouseId: 1, quantity: 1, rate: 450, amount: 450, warehouse: { name: "Main Warehouse" } }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, returnNumber: "RET-2024-001", autoVoucherNo: "VOU-RET-001", customer: { name: "Global Trade Inc" }, invoice: { invoiceNumber: "INV-2024-001" }, date: "2024-06-05", totalAmount: 450, status: "Processed", reason: "Damaged" },
                                { id: 2, returnNumber: "RET-2024-002", autoVoucherNo: "VOU-RET-002", customer: { name: "Alpha Services" }, invoice: { invoiceNumber: "INV-2024-005" }, date: "2024-06-02", totalAmount: 120, status: "Pending", reason: "Wrong Size" }
                            ]
                        };
                    }
                } else if (url.includes('/sales-receipts')) {
                    const match = url.match(/\/sales-receipts\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                receiptNumber: `REC-2024-00${match[1]}`,
                                date: "2024-06-01",
                                customerId: 1,
                                customer: { name: "Global Trade Inc", billingAddress: "123 Business Ave", billingCity: "New York", billingState: "NY", billingZipCode: "10001" },
                                invoiceId: 1,
                                invoice: { id: 1, invoiceNumber: "INV-2024-001", date: "2024-05-30", totalAmount: 2500, balanceAmount: 0 },
                                cashBankAccountId: 1,
                                amount: 2500,
                                paymentMode: "Bank Transfer",
                                referenceNumber: "TXN-99228811",
                                notes: "Full payment received via wire transfer."
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, receiptNumber: "REC-2024-001", customer: { name: "Global Trade Inc" }, invoice: { invoiceNumber: "INV-2024-001" }, date: "2024-06-01", amount: 2500, status: "Completed" },
                                { id: 2, receiptNumber: "REC-2024-002", customer: { name: "Alpha Services" }, invoice: { invoiceNumber: "INV-2024-002" }, date: "2024-05-28", amount: 1200, status: "Completed" }
                            ]
                        };
                    }
                } else if (url.includes('/delivery-challans')) {
                    const match = url.match(/\/delivery-challans\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                challanNumber: `DC-2024-00${match[1]}`,
                                manualReference: `M-DC-${match[1]}`,
                                customerId: 1,
                                customer: { name: "Global Trade Inc", billingAddress: "123 Business Ave", billingCity: "New York", billingState: "NY", billingZipCode: "10001" },
                                shippingAddress: "456 Logistics Way",
                                shippingEmail: "warehouse@globaltrade.com",
                                shippingPhone: "+1 987 654 321",
                                shippingCity: "Brooklyn",
                                shippingState: "NY",
                                shippingZipCode: "11201",
                                date: "2024-05-25",
                                carrier: "FedEx Express",
                                vehicleNo: "NY-04-TR-8821",
                                transportNote: "Fragile items, handle with care.",
                                remarks: "Delivered to gate 4.",
                                status: "Delivered",
                                salesorder: { id: 1, orderNumber: "SO-2024-001" },
                                deliverychallanitem: [
                                    { id: 301, productId: 1, warehouseId: 1, description: "Office Desk", quantity: 2, product: { unit: "pcs" } }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, challanNumber: "DC-2024-001", customer: { name: "Global Trade Inc" }, salesOrder: { orderNumber: "SO-2024-001" }, date: "2024-05-25", status: "Delivered" },
                                { id: 2, challanNumber: "DC-2024-002", customer: { name: "Alpha Services" }, salesOrder: { orderNumber: "SO-2024-002" }, date: "2024-05-22", status: "In Transit" }
                            ]
                        };
                    }
                } else if (url.includes('/sales-orders')) {
                    const match = url.match(/\/sales-orders\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                orderNumber: `SO-2024-00${match[1]}`,
                                manualNo: `M-SO-${match[1]}`,
                                customerId: 1,
                                billingName: "Global Trade Inc",
                                billingAddress: "123 Business Ave",
                                billingCity: "New York",
                                billingState: "NY",
                                billingZipCode: "10001",
                                billingCountry: "USA",
                                shippingName: "Global Trade Warehouse",
                                shippingAddress: "456 Logistics Way",
                                shippingCity: "Brooklyn",
                                shippingState: "NY",
                                shippingZipCode: "11201",
                                shippingCountry: "USA",
                                customer: {
                                    email: "info@globaltrade.com",
                                    phone: "+1 234 567 890",
                                    shippingaddress: [
                                        { name: "Warehouse A", address: "456 Logistics Way", city: "Brooklyn", state: "NY", zipCode: "11201", country: "USA" }
                                    ]
                                },
                                date: "2024-05-20",
                                expectedDate: "2024-05-30",
                                totalAmount: 2500,
                                status: "Confirmed",
                                quotationId: 1,
                                overallDiscount: 5,
                                overallDiscountType: "percentage",
                                notes: "Deliver during business hours.",
                                terms: "Net 30 payment terms.",
                                salesorderitem: [
                                    { id: 201, productId: 1, warehouseId: 1, description: "Office Desk", quantity: 2, rate: 1000, taxRate: 18, discount: 0, amount: 2360 },
                                    { id: 202, serviceId: 1, description: "Installation", quantity: 1, rate: 140, taxRate: 0, discount: 0, amount: 140 }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, orderNumber: "SO-2024-001", customer: { name: "Global Trade Inc" }, date: "2024-05-20", expectedDate: "2024-05-30", totalAmount: 2500, status: "Confirmed" },
                                { id: 2, orderNumber: "SO-2024-002", customer: { name: "Alpha Services" }, date: "2024-05-18", expectedDate: "2024-05-25", totalAmount: 1200, status: "Pending" }
                            ]
                        };
                    }
                } else if (url.includes('/sales-quotations')) {
                    const match = url.match(/\/sales-quotations\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: {
                                id: match[1],
                                quotationNumber: `QUO-2024-00${match[1]}`,
                                customerId: 1,
                                customer: { name: "Global Trade Inc", billingAddress: "123 Business Ave", email: "info@globaltrade.com", phone: "+1 234 567 890" },
                                date: "2024-05-15",
                                expiryDate: "2024-06-15",
                                totalAmount: 2500,
                                status: "Pending",
                                notes: "Looking forward to working together.",
                                terms: "Payment within 15 days.",
                                salesquotationitem: [
                                    { id: 101, productId: 1, warehouseId: 1, description: "Office Desk", quantity: 2, rate: 1000, taxRate: 18, discount: 0, amount: 2360 },
                                    { id: 102, serviceId: 1, description: "Consulting Fee", quantity: 1, rate: 140, taxRate: 0, discount: 0, amount: 140 }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, quotationNumber: "QUO-2024-001", customer: { name: "Global Trade Inc" }, date: "2024-05-15", expiryDate: "2024-06-15", totalAmount: 2500, status: "Pending" },
                                { id: 2, quotationNumber: "QUO-2024-002", customer: { name: "Alpha Services" }, date: "2024-05-10", expiryDate: "2024-06-10", totalAmount: 1200, status: "Sent" }
                            ]
                        };
                    }
                } else if (url.includes('/services')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Consulting Fee", description: "Professional consulting services", uom: { unitName: "Hours" }, price: 150, sku: "SRV-001", taxRate: 18, allowInInvoices: true, remarks: "Standard rate" },
                            { id: 2, name: "Installation Service", description: "On-site equipment installation", uom: { unitName: "Units" }, price: 500, sku: "SRV-002", taxRate: 12, allowInInvoices: true, remarks: "Variable based on complexity" }
                        ]
                    };
                } else if (url.includes('/customers')) {
                    const match = url.match(/\/customers\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: { id: match[1], name: "Global Trade Inc", email: "info@globaltrade.com", phone: "+1 234 567 890", ledger: { currentBalance: 5000 } }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, name: "Global Trade Inc", companyName: "Global Trade Group", email: "info@globaltrade.com", phone: "+1 234 567 890", ledger: { currentBalance: 5000 }, creditPeriod: 30 },
                                { id: 2, name: "Alpha Services", companyName: "Alpha Corp", email: "contact@alphaserv.com", phone: "+1 987 654 321", ledger: { currentBalance: -1200 }, creditPeriod: 15 }
                            ]
                        };
                    }
                } else if (url.includes('/vendors')) {
                    const match = url.match(/\/vendors\/(\d+)/);
                    if (match) {
                        data = {
                            success: true,
                            data: { id: match[1], name: "Prime Supplies", email: "sales@primesupplies.com", phone: "+91 999 888 777", ledger: { currentBalance: -3500 } }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                { id: 1, name: "Prime Supplies", companyName: "Prime Logistics", email: "sales@primesupplies.com", phone: "+91 999 888 777", ledger: { currentBalance: -3500 }, creditPeriod: 45 },
                                { id: 2, name: "Tech Solutions", companyName: "TS Pvt Ltd", email: "support@techsol.com", phone: "+91 111 222 333", ledger: { currentBalance: 800 }, creditPeriod: 30 }
                            ]
                        };
                    }
                } else if (url.includes('/user')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Admin User", email: "admin@example.com", role: "Super Admin", loginEnabled: true, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin" },
                            { id: 2, name: "John Doe", email: "john@example.com", role: "Manager", loginEnabled: true, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=John" },
                            { id: 3, name: "Sarah Smith", email: "sarah@example.com", role: "Accountant", loginEnabled: true, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah" },
                            { id: 4, name: "Mike Ross", email: "mike@example.com", role: "Sales Executive", loginEnabled: false, avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Mike" }
                        ]
                    };
                } else if (url.includes('/role')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Super Admin", permissions: ["manage dashboard", "create user", "edit user", "delete user", "view user", "manage role"] },
                            { id: 2, name: "Manager", permissions: ["view dashboard", "view user", "manage inventory", "view reports"] },
                            { id: 3, name: "Accountant", permissions: ["view dashboard", "manage accounts", "view reports", "manage vat"] },
                            { id: 4, name: "Sales Executive", permissions: ["view dashboard", "create sales invoice", "view products"] }
                        ]
                    };
                } else if (url.includes('/reports/journal')) {
                    data = {
                        success: true,
                        data: [
                            {
                                id: 1,
                                date: new Date().toISOString(),
                                voucherNo: "JV-001",
                                narration: "Depreciation on Office Equipment",
                                ledgers: [
                                    { name: "Depreciation Expense", nature: "Debit", amount: 1500 },
                                    { name: "Accumulated Depreciation", nature: "Credit", amount: 1500 }
                                ]
                            },
                            {
                                id: 2,
                                date: new Date().toISOString(),
                                voucherNo: "JV-002",
                                narration: "Adjustment for Prepaid Rent",
                                ledgers: [
                                    { name: "Rent Expense", nature: "Debit", amount: 2000 },
                                    { name: "Prepaid Rent", nature: "Credit", amount: 2000 }
                                ]
                            }
                        ]
                    };
                } else if (url.includes('/reports/daybook')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, date: new Date().toISOString(), voucherType: "SALES", voucherNo: "SAL-001", ledger: "Walk-in Customer", description: "Product sale", debit: 0, credit: 1500, source: { link: "/company/sales/invoice/1" } },
                            { id: 2, date: new Date().toISOString(), voucherType: "PURCHASE", voucherNo: "PUR-001", ledger: "Tech Suppliers Inc", description: "Office supplies", debit: 1200, credit: 0, source: { link: "/company/purchases/bill/1" } },
                            { id: 3, date: new Date().toISOString(), voucherType: "PAYMENT", voucherNo: "PAY-001", ledger: "Electricity Board", description: "Monthly bill", debit: 500, credit: 0, source: { link: "/company/accounts/payment/1" } },
                            { id: 4, date: new Date().toISOString(), voucherType: "RECEIPT", voucherNo: "REC-001", ledger: "Corporate Client", description: "Advance payment", debit: 0, credit: 5000, source: { link: "/company/accounts/receipt/1" } }
                        ]
                    };
                } else if (url.includes('/ledger')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Cash in Hand" },
                            { id: 2, name: "Bank Account" },
                            { id: 3, name: "Walk-in Customer" },
                            { id: 4, name: "Tech Suppliers Inc" }
                        ]
                    };
                } else if (url.includes('/reports/vat')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, type: "Sales", description: "Product A Sale", date: new Date().toISOString(), taxableAmount: 5000, vatRate: 15, vatAmount: 750 },
                            { id: 2, type: "Purchase", description: "Office Supplies", date: new Date().toISOString(), taxableAmount: 2000, vatRate: 15, vatAmount: 300 },
                            { id: 3, type: "Sales", description: "Service Contract", date: new Date().toISOString(), taxableAmount: 10000, vatRate: 5, vatAmount: 500 }
                        ]
                    };
                } else if (url.includes('/purchase-return')) {
                    if (url.match(/\/purchase-return\/\d+/)) {
                        data = {
                            success: true,
                            data: {
                                id: 1,
                                returnNumber: "PR-123456",
                                manualVoucherNo: "M-PR-01",
                                date: new Date().toISOString(),
                                totalAmount: 1500,
                                vendorId: 1,
                                purchaseBillId: 1,
                                status: "Processed",
                                returnType: "Purchase Return",
                                reason: "Damaged goods",
                                narration: "Returning due to quality issues",
                                vendor: { name: "Tech Suppliers Inc", address: "123 Tech Lane", phone: "555-0101" },
                                purchaseBill: { billNumber: "BILL-001" },
                                items: [
                                    {
                                        id: 1,
                                        productId: 1,
                                        warehouseId: 1,
                                        quantity: 1,
                                        rate: 1000,
                                        amount: 1000,
                                        product: { name: "Laptop Pro 15" },
                                        warehouse: { name: "Main Warehouse" }
                                    },
                                    {
                                        id: 2,
                                        productId: 2,
                                        warehouseId: 1,
                                        quantity: 25,
                                        rate: 20,
                                        amount: 500,
                                        product: { name: "Wireless Mouse" },
                                        warehouse: { name: "Main Warehouse" }
                                    }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                {
                                    id: 1,
                                    returnNumber: "PR-123456",
                                    date: new Date().toISOString(),
                                    totalAmount: 1500,
                                    vendorId: 1,
                                    status: "Processed",
                                    vendor: { name: "Tech Suppliers Inc" },
                                    purchaseBill: { billNumber: "BILL-001" },
                                    items: [ { id: 1 }, { id: 2 } ]
                                }
                            ]
                        };
                    }
                } else if (url.includes('/vendor')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Tech Suppliers Inc", address: "123 Tech Lane", phone: "555-0101" },
                            { id: 2, name: "Office Solutions", address: "456 Office Way", phone: "555-0202" }
                        ]
                    };
                } else if (url.includes('/adjustment')) {
                    if (url.match(/\/adjustment\/\d+/)) {
                        data = {
                            success: true,
                            data: {
                                id: 1,
                                voucherNo: "ADJ-240515-9999",
                                manualVoucherNo: "M-ADJ-01",
                                date: new Date().toISOString(),
                                type: "ADD_STOCK",
                                warehouseId: 1,
                                note: "Initial stock correction",
                                totalValue: 2000,
                                warehouse: { name: "Main Warehouse" },
                                inventoryadjustmentitem: [
                                    {
                                        id: 1,
                                        productId: 1,
                                        warehouseId: 1,
                                        quantity: 2,
                                        rate: 1000,
                                        amount: 2000,
                                        product: { name: "Laptop Pro 15", sku: "LP15-001" },
                                        warehouse: { name: "Main Warehouse" }
                                    }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                {
                                    id: 1,
                                    voucherNo: "ADJ-240515-9999",
                                    manualVoucherNo: "M-ADJ-01",
                                    date: new Date().toISOString(),
                                    type: "ADD_STOCK",
                                    warehouseId: 1,
                                    totalValue: 2000,
                                    warehouse: { name: "Main Warehouse" },
                                    inventoryadjustmentitem: [ { id: 1 } ]
                                }
                            ]
                        };
                    }
                } else if (url.includes('/stock-transfer')) {
                    if (url.match(/\/stock-transfer\/\d+/)) {
                        data = {
                            success: true,
                            data: {
                                id: 1,
                                voucherNo: "VCH-240515-001",
                                manualVoucherNo: "M-101",
                                date: new Date().toISOString(),
                                toWarehouseId: 2,
                                totalAmount: 5000,
                                narration: "Standard stock relocation",
                                warehouse: { name: "Secondary Warehouse" },
                                stocktransferitem: [
                                    {
                                        id: 1,
                                        productId: 1,
                                        fromWarehouseId: 1,
                                        quantity: 5,
                                        rate: 1000,
                                        amount: 5000,
                                        product: { name: "Laptop Pro 15", sku: "LP15-001" },
                                        warehouse: { name: "Main Warehouse" }
                                    }
                                ]
                            }
                        };
                    } else {
                        data = {
                            success: true,
                            data: [
                                {
                                    id: 1,
                                    voucherNo: "VCH-240515-001",
                                    manualVoucherNo: "M-101",
                                    date: new Date().toISOString(),
                                    toWarehouseId: 2,
                                    totalAmount: 5000,
                                    warehouse: { name: "Secondary Warehouse" },
                                    stocktransferitem: [ { id: 1 } ]
                                }
                            ]
                        };
                    }
                } else if (url.includes('/warehouse')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Main Warehouse" },
                            { id: 2, name: "Secondary Warehouse" }
                        ]
                    };
                } else if (url.includes('/category')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Electronics" },
                            { id: 2, name: "Furniture" },
                            { id: 3, name: "Groceries" },
                            { id: 4, name: "Stationery" }
                        ]
                    };
                } else if (url.includes('/product')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Laptop Pro 15", sku: "LP15-001", salePrice: 1200, purchasePrice: 1000, category: { name: "Electronics" }, stock: [ { warehouseId: 1, quantity: 15 } ] },
                            { id: 2, name: "Wireless Mouse", sku: "WM-99", salePrice: 25, purchasePrice: 20, category: { name: "Electronics" }, stock: [ { warehouseId: 1, quantity: 50 } ] },
                            { id: 3, name: "Office Chair", sku: "OC-500", salePrice: 150, purchasePrice: 120, category: { name: "Furniture" }, stock: [ { warehouseId: 1, quantity: 10 } ] },
                            { id: 4, name: "Coffee Beans 1kg", sku: "CB-01", salePrice: 35, purchasePrice: 25, category: { name: "Groceries" }, stock: [ { warehouseId: 1, quantity: 100 } ] },
                            { id: 5, name: "Notebook A5", sku: "NB-A5", salePrice: 5, purchasePrice: 3, category: { name: "Stationery" }, stock: [ { warehouseId: 1, quantity: 200 } ] },
                            { id: 6, name: "Smartphone X", sku: "SPX-128", salePrice: 800, purchasePrice: 700, category: { name: "Electronics" }, stock: [ { warehouseId: 1, quantity: 8 } ] }
                        ]
                    };
                } else if (url.includes('/customer')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "John Doe", email: "john@example.com", phone: "1234567890", ledgerId: 101 },
                            { id: 2, name: "Jane Smith", email: "jane@example.com", phone: "0987654321", ledgerId: 102 }
                        ]
                    };
                } else if (url.includes('/ledgers') || url.includes('/accounts')) {
                    data = {
                        success: true,
                        data: [
                            { id: 10, name: "Main Cash Account", accountgroup: { type: "ASSETS", name: "Cash" } },
                            { id: 11, name: "HDFC Bank Account", accountgroup: { type: "ASSETS", name: "Bank" } },
                            { id: 12, name: "Walk-in Customer Ledger", accountgroup: { type: "ASSETS", name: "Receivables" } }
                        ]
                    };
                } else if (url.includes('/uom')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, unitName: "Kilogram (KG)", category: "Weight", weightPerUnit: "1" },
                            { id: 3, unitName: "Piece", category: "Count", weightPerUnit: "1" }
                        ]
                    };
                } else if (url.includes('/reports/trial-balance')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, name: "Cash on Hand", type: "ASSET", debit: 5000, credit: 0 },
                            { id: 2, name: "Bank Account", type: "ASSET", debit: 20000, credit: 0 }
                        ]
                    };
                } else if (url.includes('/reports/balance-sheet')) {
                    data = {
                        success: true,
                        data: {
                            assets: { current: [ { name: "Cash & Bank", value: 25000 } ], fixed: [], total: 25000 },
                            liabilities: { current: [], longTerm: [], total: 0 },
                            equity: { items: [], total: 25000 },
                            netProfit: 0
                        }
                    };
                } else if (url.includes('/reports/inventory-summary')) {
                    data = {
                        success: true,
                        data: [
                            { id: 1, productName: "Laptop Pro 15", sku: "LP15-001", warehouse: "Main Warehouse", opening: 10, inward: 10, outward: 5, closing: 15, price: 1000, totalValue: 15000, status: "In Stock" },
                            { id: 2, productName: "Wireless Mouse", sku: "WM-99", warehouse: "Main Warehouse", opening: 60, inward: 0, outward: 10, closing: 50, price: 20, totalValue: 1000, status: "In Stock" },
                            { id: 3, productName: "Office Chair", sku: "OC-500", warehouse: "Main Warehouse", opening: 5, inward: 8, outward: 3, closing: 10, price: 120, totalValue: 1200, status: "In Stock" },
                            { id: 4, productName: "Smartphone X", sku: "SPX-128", warehouse: "Secondary Warehouse", opening: 15, inward: 0, outward: 7, closing: 8, price: 700, totalValue: 5600, status: "Low Stock" },
                            { id: 5, productName: "Tablet Air", sku: "TAB-A", warehouse: "Secondary Warehouse", opening: 0, inward: 0, outward: 0, closing: 0, price: 400, totalValue: 0, status: "Out of Stock" }
                        ]
                    };
                } else if (url.includes('/reports/journal')) {
                    data = {
                        success: true,
                        data: [
                            { 
                                id: 1, voucherNo: "JV-001", date: new Date().toISOString(), narration: "Rent Paid",
                                ledgers: [
                                    { name: "Rent Expense", amount: 1000, nature: "Debit" },
                                    { name: "Cash Account", amount: 1000, nature: "Credit" }
                                ]
                            }
                        ]
                    };
                } else if (url.includes('/pos-invoices')) {
                    data = {
                        success: true,
                        data: [
                            {
                                id: 1, invoiceNumber: "POS-240501", date: "2024-05-01T10:00:00Z", totalAmount: 1200, paidAmount: 1200, balanceAmount: 0,
                                customer: { name: "Walk-in Customer", billingAddress: "N/A" },
                                posinvoiceitem: [ { product: { name: "Laptop Pro 15" }, quantity: 1, rate: 1200, amount: 1200, taxRate: 0 } ],
                                subtotal: 1200, taxAmount: 0
                            },
                            {
                                id: 2, invoiceNumber: "POS-240505", date: "2024-05-05T14:20:00Z", totalAmount: 500, paidAmount: 300, balanceAmount: 200,
                                customer: { name: "John Doe", phone: "1234567890" },
                                posinvoiceitem: [ { product: { name: "Office Chair" }, quantity: 2, rate: 250, amount: 500, taxRate: 0 } ],
                                subtotal: 500, taxAmount: 0
                            }
                        ]
                    };
                } else if (url.includes('dashboard') || url.includes('summary') || url.includes('stats')) {
                    data = {
                        success: true,
                        data: {
                            totalRevenue: 50000,
                            totalExpenses: 20000,
                            netProfit: 30000,
                            customerCount: 150,
                            vendorCount: 45,
                            productCount: 120,
                            saleInvoiceCount: 300,
                            purchaseBillCount: 85,
                            recentTransactions: [
                                { description: "Sale to Customer A", date: new Date().toISOString(), type: "INCOME", amount: 1500 },
                                { description: "Purchase from Vendor B", date: new Date().toISOString(), type: "EXPENSE", amount: 500 }
                            ],
                            chartData: [
                                { name: 'Jan', revenue: 4000, expense: 2400 },
                                { name: 'Feb', revenue: 3000, expense: 1398 },
                                { name: 'Mar', revenue: 2000, expense: 9800 },
                                { name: 'Apr', revenue: 2780, expense: 3908 }
                            ],
                            topProducts: [
                                { name: "Product A", salePrice: 100, quantity: 50 },
                                { name: "Product B", salePrice: 200, quantity: 30 }
                            ],
                            lowStockProducts: [
                                { name: "Product C", quantity: 5, minQty: 10 }
                            ],
                            topCustomers: [
                                { name: "Customer X", email: "x@example.com", totalSales: 15000 }
                            ]
                        }
                    };
                }
            } else if (method === 'post' || method === 'put' || method === 'patch') {
                let parsedData = {};
                try {
                    parsedData = config.data && typeof config.data === 'string' ? JSON.parse(config.data) : {};
                } catch (e) {
                    parsedData = { info: "FormData or non-JSON data" };
                }
                data = {
                    success: true,
                    message: "Operation successful (Mocked)",
                    id: 999,
                    data: parsedData
                };
            } else if (method === 'delete') {
                data = {
                    success: true,
                    message: "Deleted successfully (Mocked)"
                };
            }

            resolve({
                data,
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
                request: {}
            });
        }, 500); // 500ms delay to simulate network
    });
};
