/**
 * ====================================================================
 * PF & Gratuity Hub - Calculation Engine Module
 * File: pf_gratuity/pf_calculation_engine.js
 * Namespace: PFCalculationEngine (also aliased as PFCalcEngine)
 * Description: Implements accurate institutional math for Cantonment
 *              Public School & College Lalmonirhat (CPSCL):
 *              - Historical Gratuity Statement Degradation & EQB math
 *              - Using Months degradation: ((cutoffY - curY)*12) + (cutoffM - curM) + 1
 *              - One Month EQB = Sum(Amount × Using Month)
 *              - One Year EQB = Math.round(One Month EQB / 12)
 *              - Accrued Interest (Default 4%)
 *              - Source Tax Deduction (Default 10%)
 *              - Interest After Tax = Interest - Tax
 *              - Net Due = Sum Amount + Interest After Tax
 * ====================================================================
 */

(function (window) {
    'use strict';

    const MONTH_NAMES = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const MONTH_SHORT = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const PFCalculationEngine = {
        /**
         * Format numeric value to Bangladeshi Taka format (e.g. "৳ 49,765" or "৳ 1,596,594")
         * @param {number|string} amount 
         * @param {boolean} includeSymbol (default: true)
         * @returns {string} Formatted string
         */
        formatBDT: function (amount, includeSymbol = true) {
            const num = parseFloat(amount);
            if (isNaN(num)) return includeSymbol ? '৳ 0' : '0';
            const formatted = Math.round(num).toLocaleString('en-IN');
            return includeSymbol ? `৳ ${formatted}` : formatted;
        },

        /**
         * Format number with optional decimal places (default integer rounded)
         * @param {number|string} amount 
         * @param {number} decimals 
         * @returns {string}
         */
        formatNumber: function (amount, decimals = 0) {
            const num = parseFloat(amount);
            if (isNaN(num)) return '0';
            if (decimals > 0) {
                return num.toLocaleString('en-IN', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals
                });
            }
            return Math.round(num).toLocaleString('en-IN');
        },

        /**
         * Calculate CPSCL Official Gratuity Statement for an Employee up to Cutoff Month.
         * 
         * Mathematical logic of Cantonment Public School & College Lalmonirhat:
         * 1. employee.gratuity_ledger: { "YYYY-MM": amount }
         * 2. Filter months <= cutoffYearMonth where amount > 0
         * 3. Sort months in ascending chronological order
         * 4. For each month entry i:
         *      usingMonth = ((cutoffYear - curYear) * 12) + (cutoffMonth - curMonth) + 1
         *      total = amount * usingMonth
         *      display month: e.g. "January/17"
         * 5. Summary calculations:
         *      sumAmount = Total of raw monthly amounts (e.g., 49,765)
         *      oneMonthEQB = Sum of all total values (e.g., 1,596,594)
         *      oneYearEQB = Math.round(oneMonthEQB / 12) (e.g., 133,050)
         *      interestRate = config?.interestRate || 4 (%)
         *      taxRate = config?.taxRate || 10 (%)
         *      interestAmt = Math.round(oneYearEQB * (interestRate / 100)) (e.g., 5,322)
         *      taxDeduction = Math.round(interestAmt * (taxRate / 100))
         *      interestAfterTax = interestAmt - taxDeduction (e.g., 4,790)
         *      netDue = sumAmount + interestAfterTax (e.g., 54,555)
         * 
         * @param {Object} employee - Employee record containing empId, name, designation, gratuity_ledger
         * @param {string} [cutoffYearMonth] - "YYYY-MM" (e.g., "2023-06")
         * @param {Object} [config] - Optional overrides for interestRate, taxRate
         * @returns {Object} Structured statement calculation object
         */
        calculateGratuityStatement: function (employee, cutoffYearMonth, config = {}) {
            if (!employee) {
                throw new Error('Employee object is required for gratuity calculation.');
            }

            const ledger = employee.gratuity_ledger || {};
            const availableKeys = Object.keys(ledger).filter(k => /^\d{4}-\d{2}$/.test(k));

            // Determine effective cutoff month
            let effectiveCutoff = cutoffYearMonth;
            if (!effectiveCutoff || !/^\d{4}-\d{2}$/.test(effectiveCutoff)) {
                if (availableKeys.length > 0) {
                    availableKeys.sort();
                    effectiveCutoff = availableKeys[availableKeys.length - 1];
                } else {
                    const now = new Date();
                    effectiveCutoff = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                }
            }

            const [cutoffYearStr, cutoffMonthStr] = effectiveCutoff.split('-');
            const cutoffYear = parseInt(cutoffYearStr, 10);
            const cutoffMonth = parseInt(cutoffMonthStr, 10);

            // Filter and sort applicable months
            const filteredKeys = availableKeys
                .filter(k => k <= effectiveCutoff && (parseFloat(ledger[k]) || 0) > 0)
                .sort(); // Lexicographical sort on YYYY-MM is chronological

            let sumAmount = 0;
            let oneMonthEQB = 0;

            const rows = filteredKeys.map((monthKey, idx) => {
                const [curYearStr, curMonthStr] = monthKey.split('-');
                const curYear = parseInt(curYearStr, 10);
                const curMonth = parseInt(curMonthStr, 10);

                // Official formula: ((cutoffYear - curYear) * 12) + (cutoffMonth - curMonth) + 1
                const usingMonth = ((cutoffYear - curYear) * 12) + (cutoffMonth - curMonth) + 1;
                const rawAmount = parseFloat(ledger[monthKey]) || 0;
                const amount = Math.round(rawAmount * 100) / 100;
                const total = Math.round(amount * usingMonth);

                sumAmount += amount;
                oneMonthEQB += total;

                const monthName = MONTH_NAMES[curMonth - 1] || `M${curMonth}`;
                const monthShortName = MONTH_SHORT[curMonth - 1] || `M${curMonth}`;
                const yearShort = String(curYear).slice(-2);

                return {
                    sn: idx + 1,
                    monthKey: monthKey,
                    month: `${monthName}/${yearShort}`,        // e.g. "January/17"
                    monthShort: `${monthShortName}-${yearShort}`, // e.g. "Jan-17"
                    monthName: monthName,
                    year: curYear,
                    amount: amount,
                    usingMonth: usingMonth,
                    total: total,
                    rmks: ''
                };
            });

            // Read settings from PFSettings if available
            const settings = (typeof window !== 'undefined' && window.PFSettings && typeof window.PFSettings.getSettings === 'function')
                ? window.PFSettings.getSettings()
                : {};

            const interestRate = (config.interestRate !== undefined && config.interestRate !== null)
                ? parseFloat(config.interestRate)
                : (settings.interestRate !== undefined ? parseFloat(settings.interestRate) : 4.0);

            const taxRate = (config.taxRate !== undefined && config.taxRate !== null)
                ? parseFloat(config.taxRate)
                : (settings.taxRate !== undefined ? parseFloat(settings.taxRate) : 10.0);

            // Institutional summary math
            const oneYearEQB = Math.round(oneMonthEQB / 12);
            const interestAmt = Math.round(oneYearEQB * (interestRate / 100));
            const taxDeduction = Math.round(interestAmt * (taxRate / 100));
            const interestAfterTax = interestAmt - taxDeduction;
            const netDue = Math.round((sumAmount + interestAfterTax) * 100) / 100;

            const cutoffMonthName = MONTH_NAMES[cutoffMonth - 1] || `M${cutoffMonth}`;
            const cutoffYearShort = String(cutoffYear).slice(-2);

            return {
                employee: {
                    empId: employee.empId || employee.id || '',
                    name: employee.name || '',
                    designation: employee.designation || ''
                },
                cutoffYearMonth: effectiveCutoff,
                cutoffFormatted: `${cutoffMonthName}/${cutoffYearShort}`,
                cutoffDateText: `${cutoffMonthName} ${cutoffYear}`,
                periodStart: rows.length > 0 ? rows[0].month : 'N/A',
                periodEnd: rows.length > 0 ? rows[rows.length - 1].month : 'N/A',
                periodRange: rows.length > 0
                    ? `${rows[0].month} to ${rows[rows.length - 1].month} (${rows.length} months)`
                    : 'No active months',
                totalMonthsCount: rows.length,
                rows: rows,
                summary: {
                    sumAmount: Math.round(sumAmount * 100) / 100,
                    oneMonthEQB: oneMonthEQB,
                    oneYearEQB: oneYearEQB,
                    interestRate: interestRate,
                    taxRate: taxRate,
                    interestAmt: interestAmt,
                    taxDeduction: taxDeduction,
                    interestAfterTax: interestAfterTax,
                    netDue: netDue
                }
            };
        },

        /**
         * Calculate "Using Months" multiplier for a given month within a 12-month fiscal year.
         * Default startMonth: 7 (July)
         */
        calculateUsingMonths: function (month, startMonth = 7) {
            let mIndex = 1;
            if (typeof month === 'string') {
                const clean = month.trim().toLowerCase();
                const found = MONTH_NAMES.findIndex(m => m.toLowerCase().startsWith(clean.slice(0, 3)));
                mIndex = found >= 0 ? found + 1 : 1;
            } else {
                mIndex = parseInt(month, 10) || 1;
            }

            const offset = (mIndex - startMonth + 12) % 12;
            return 12 - offset;
        },

        calculateMonthlyProduct: function (amount, usingMonths) {
            const numAmount = parseFloat(amount) || 0;
            const numMonths = parseInt(usingMonths, 10) || 0;
            return numAmount * numMonths;
        },

        calculateGrossInterest: function (totalProduct, interestRate = 4.0) {
            const product = parseFloat(totalProduct) || 0;
            const rate = parseFloat(interestRate) || 0;
            if (product <= 0 || rate <= 0) return 0;
            return (product * rate) / (12 * 100);
        },

        calculateTaxDeduction: function (grossInterest, taxRate = 10.0) {
            const interest = parseFloat(grossInterest) || 0;
            const rate = parseFloat(taxRate) || 0;
            if (interest <= 0 || rate <= 0) return 0;
            return interest * (rate / 100);
        },

        calculateNetInterest: function (grossInterest, taxDeduction) {
            const gross = parseFloat(grossInterest) || 0;
            const tax = parseFloat(taxDeduction) || 0;
            return Math.max(0, gross - tax);
        },

        calculateGratuity: function (lastBasic, serviceYears, rateMultiplier = 1.0, minYearsRequired = 5) {
            const basic = parseFloat(lastBasic) || 0;
            const years = parseFloat(serviceYears) || 0;
            if (years < minYearsRequired || basic <= 0) return 0;
            return basic * years * rateMultiplier;
        },

        calculateNetDue: function (params = {}) {
            const employeeContribution = parseFloat(params.employeeContribution) || 0;
            const employerContribution = parseFloat(params.employerContribution) || 0;
            const netInterest = parseFloat(params.netInterest) || 0;
            const gratuity = parseFloat(params.gratuity) || 0;
            return employeeContribution + employerContribution + netInterest + gratuity;
        },

        /**
         * Enrich batch records (for generic PF upload path)
         */
        calculateBatch: function (records = [], refDate = null) {
            const settings = (typeof window !== 'undefined' && window.PFSettings && typeof window.PFSettings.getSettings === 'function')
                ? window.PFSettings.getSettings()
                : {};
            const intRate = settings.interestRate || 4.0;
            const taxRate = settings.taxRate || 10.0;

            const baseDate = refDate ? new Date(refDate) : new Date();

            return records.map(r => {
                const monthlyAmt = parseFloat(r.monthlyAmount) || 0;
                let joinM = 1;
                if (r.joinDate) {
                    const jd = new Date(r.joinDate);
                    if (!isNaN(jd.getTime())) joinM = jd.getMonth() + 1;
                }
                const usingMonths = r.usingMonths !== undefined ? parseInt(r.usingMonths, 10) : this.calculateUsingMonths(joinM);
                const grossAmt = r.grossAmount !== undefined ? parseFloat(r.grossAmount) : (monthlyAmt * usingMonths);
                const grossInt = this.calculateGrossInterest(grossAmt, intRate);
                const tax = this.calculateTaxDeduction(grossInt, taxRate);
                const netInt = this.calculateNetInterest(grossInt, tax);
                const netDue = grossAmt + netInt;

                return Object.assign({}, r, {
                    monthlyAmount: monthlyAmt,
                    usingMonths: usingMonths,
                    grossAmount: grossAmt,
                    interestRate: intRate,
                    taxRate: taxRate,
                    grossInterest: Math.round(grossInt * 100) / 100,
                    taxDeducted: Math.round(tax * 100) / 100,
                    netInterest: Math.round(netInt * 100) / 100,
                    netDue: Math.round(netDue * 100) / 100,
                });
            });
        },

        /**
         * Aggregate totals across multiple records
         */
        aggregateTotals: function (records = []) {
            let grossAmount = 0;
            let grossInterest = 0;
            let taxDeducted = 0;
            let netInterest = 0;
            let netDue = 0;

            records.forEach(r => {
                grossAmount += parseFloat(r.grossAmount) || 0;
                grossInterest += parseFloat(r.grossInterest) || 0;
                taxDeducted += parseFloat(r.taxDeducted) || 0;
                netInterest += parseFloat(r.netInterest) || 0;
                netDue += parseFloat(r.netDue) || 0;
            });

            return {
                grossAmount: Math.round(grossAmount * 100) / 100,
                grossInterest: Math.round(grossInterest * 100) / 100,
                taxDeducted: Math.round(taxDeducted * 100) / 100,
                netInterest: Math.round(netInterest * 100) / 100,
                netDue: Math.round(netDue * 100) / 100
            };
        },

        processEmployeeYearlyLedger: function (monthlyRows, options = {}) {
            const settings = (typeof window !== 'undefined' && window.PFSettings && typeof window.PFSettings.getSettings === 'function')
                ? window.PFSettings.getSettings()
                : {};
            const interestRate = options.interestRate !== undefined ? options.interestRate : (settings.interestRate || 4.0);
            const taxRate = options.taxRate !== undefined ? options.taxRate : (settings.taxRate || 10.0);
            const fiscalStartMonth = options.fiscalYearStartMonth || (settings.fiscalYearStartMonth || 7);
            const matchRatio = options.employerContributionRatio !== undefined ? options.employerContributionRatio : (settings.employerContributionRatio || 100);

            let totalEmployeeShare = 0;
            let totalEmployerShare = 0;
            let totalPrincipal = 0;
            let totalProduct = 0;

            const processedRows = (monthlyRows || []).map((row, idx) => {
                const month = row.month || (idx + 1);
                const basic = parseFloat(row.basicSalary) || 0;
                const empShare = parseFloat(row.employeeShare !== undefined ? row.employeeShare : row.amount) || 0;
                const orgShare = parseFloat(row.employerShare !== undefined ? row.employerShare : (empShare * (matchRatio / 100))) || 0;
                const totalMonthContribution = empShare + orgShare;

                const usingMonths = this.calculateUsingMonths(month, fiscalStartMonth);
                const product = this.calculateMonthlyProduct(totalMonthContribution, usingMonths);

                totalEmployeeShare += empShare;
                totalEmployerShare += orgShare;
                totalPrincipal += totalMonthContribution;
                totalProduct += product;

                return {
                    sl: idx + 1,
                    month: row.monthName || (typeof month === 'string' ? month : MONTH_NAMES[month - 1] || `Month ${month}`),
                    monthIndex: month,
                    basicSalary: basic,
                    employeeShare: empShare,
                    employerShare: orgShare,
                    totalMonthlyContribution: totalMonthContribution,
                    usingMonths: usingMonths,
                    product: product,
                    status: row.status || 'Verified'
                };
            });

            const grossInterest = this.calculateGrossInterest(totalProduct, interestRate);
            const taxDeduction = this.calculateTaxDeduction(grossInterest, taxRate);
            const netInterest = this.calculateNetInterest(grossInterest, taxDeduction);

            const gratuity = options.serviceYears 
                ? this.calculateGratuity(options.lastBasicSalary || 0, options.serviceYears, settings.gratuityRatePerYear, settings.minServiceYearsGratuity)
                : (parseFloat(options.gratuityAmount) || 0);

            const netDue = this.calculateNetDue({
                employeeContribution: totalEmployeeShare,
                employerContribution: totalEmployerShare,
                netInterest: netInterest,
                gratuity: gratuity
            });

            return {
                rows: processedRows,
                summary: {
                    totalEmployeeShare: Math.round(totalEmployeeShare * 100) / 100,
                    totalEmployerShare: Math.round(totalEmployerShare * 100) / 100,
                    totalPrincipal: Math.round(totalPrincipal * 100) / 100,
                    totalProduct: Math.round(totalProduct * 100) / 100,
                    interestRate: interestRate,
                    grossInterest: Math.round(grossInterest * 100) / 100,
                    taxRate: taxRate,
                    taxDeduction: Math.round(taxDeduction * 100) / 100,
                    netInterest: Math.round(netInterest * 100) / 100,
                    gratuity: Math.round(gratuity * 100) / 100,
                    netDue: Math.round(netDue * 100) / 100
                }
            };
        }
    };

    // Cleanly export to window namespaces
    window.PFCalculationEngine = PFCalculationEngine;
    window.PFCalcEngine = PFCalculationEngine; // Backwards compatible alias
})(typeof window !== 'undefined' ? window : this);
