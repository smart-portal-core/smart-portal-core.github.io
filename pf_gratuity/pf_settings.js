/**
 * ====================================================================
 * PF & Gratuity Hub - Rules & Settings Module
 * File: pf_gratuity/pf_settings.js
 * Namespace: PFSettings
 * Description: Manages configurable mathematical rules (interest rate %,
 *              tax rate %, fiscal policies) and persistent storage.
 * ====================================================================
 */

(function (window) {
    'use strict';

    const STORAGE_KEY = 'mc_pf_gratuity_settings_v1';

    // Default institutional configuration parameters
    const DEFAULT_SETTINGS = {
        interestRate: 4.0,           // 4% Annual Interest Rate
        taxRate: 10.0,              // 10% Source Tax on Accrued Interest
        employerContributionRatio: 100.0, // 100% Employer Matching
        fiscalYearStartMonth: 7,     // 7 = July (Standard BD Fiscal Year July-June)
        gratuityRatePerYear: 1.0,    // 1 Month basic per completed year
        minServiceYearsGratuity: 5,  // Minimum 5 years for gratuity entitlement
        roundToWholeNumbers: true,   // Rounding configuration
        currencySymbol: '৳'
    };

    const PFSettings = {
        /**
         * Retrieve current active settings from storage or defaults
         * @returns {Object} Settings object
         */
        getSettings: function () {
            try {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    const parsed = JSON.parse(stored);
                    return Object.assign({}, DEFAULT_SETTINGS, parsed);
                }
            } catch (err) {
                console.warn('[PFSettings] Failed to read from localStorage, using defaults.', err);
            }
            return Object.assign({}, DEFAULT_SETTINGS);
        },

        /**
         * Save updated settings to persistent storage
         * @param {Object} newSettings 
         * @returns {boolean} Success status
         */
        saveSettings: function (newSettings) {
            try {
                const current = this.getSettings();
                const merged = Object.assign({}, current, newSettings);

                // Validation
                merged.interestRate = Math.max(0, parseFloat(merged.interestRate) || 0);
                merged.taxRate = Math.max(0, Math.min(100, parseFloat(merged.taxRate) || 0));
                merged.employerContributionRatio = Math.max(0, parseFloat(merged.employerContributionRatio) || 0);
                merged.fiscalYearStartMonth = parseInt(merged.fiscalYearStartMonth, 10) || 7;
                merged.minServiceYearsGratuity = parseInt(merged.minServiceYearsGratuity, 10) || 5;

                localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

                if (typeof window.showToast === 'function') {
                    window.showToast('PF & Gratuity settings saved successfully!', 'success');
                }
                return true;
            } catch (err) {
                console.error('[PFSettings] Error saving settings:', err);
                if (typeof window.showToast === 'function') {
                    window.showToast('Error saving settings: ' + err.message, 'error');
                }
                return false;
            }
        },

        /**
         * Reset settings back to factory defaults
         */
        resetToDefaults: function () {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
                if (typeof window.showToast === 'function') {
                    window.showToast('Settings reset to institutional defaults.', 'info');
                }
                return Object.assign({}, DEFAULT_SETTINGS);
            } catch (err) {
                console.error('[PFSettings] Reset failed:', err);
                return DEFAULT_SETTINGS;
            }
        },

        /**
         * Render the Settings view UI
         * @param {HTMLElement|string} targetContainer 
         */
        renderSettingsView: function (targetContainer) {
            const container = typeof targetContainer === 'string'
                ? document.getElementById(targetContainer)
                : targetContainer;

            if (!container) {
                console.error('[PFSettings] Target container not found for settings view.');
                return;
            }

            const config = this.getSettings();

            container.innerHTML = `
                <div class="pf-view-wrapper" style="animation: fadeIn 0.3s ease-in-out;">
                    <!-- Header Card -->
                    <div class="erp-form-card" style="max-width: 1000px; margin-bottom: 25px;">
                        <div class="erp-form-header" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 15px; margin-bottom: 20px;">
                            <div>
                                <h3 style="font-size: 1.25rem; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 10px;">
                                    <i class="fa-solid fa-sliders" style="color: #4f46e5;"></i>
                                    PF & Gratuity Configuration & Policies
                                </h3>
                                <p style="font-size: 0.85rem; color: #64748b; margin-top: 4px;">
                                    Configure core calculation factors: interest rates, tax deduction parameters, and fiscal rules.
                                </p>
                            </div>
                            <span style="background: #eef2ff; color: #4f46e5; padding: 6px 14px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
                                <i class="fa-solid fa-shield-halved"></i> Institutional Policy Active
                            </span>
                        </div>

                        <!-- Settings Form -->
                        <form id="pfSettingsForm" onsubmit="event.preventDefault(); PFSettings.handleFormSubmit(this);">
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
                                
                                <!-- Interest Rate -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-percent" style="color: #22c55e;"></i> Annual Interest Rate (%)
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Applied on (Amount × Using Months) monthly product sum.
                                    </p>
                                    <div style="position: relative;">
                                        <input type="number" step="0.01" min="0" max="100" name="interestRate" 
                                               value="${config.interestRate}" required
                                               style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 1rem; color: #1e293b;" />
                                        <span style="position: absolute; right: 12px; top: 10px; color: #94a3b8; font-weight: 700;">%</span>
                                    </div>
                                </div>

                                <!-- Tax Rate -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-receipt" style="color: #ef4444;"></i> Source Tax on Interest (%)
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Statutory income tax deducted from gross accrued interest.
                                    </p>
                                    <div style="position: relative;">
                                        <input type="number" step="0.01" min="0" max="100" name="taxRate" 
                                               value="${config.taxRate}" required
                                               style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 1rem; color: #1e293b;" />
                                        <span style="position: absolute; right: 12px; top: 10px; color: #94a3b8; font-weight: 700;">%</span>
                                    </div>
                                </div>

                                <!-- Matching Contribution -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-handshake" style="color: #3b82f6;"></i> Employer Matching Share (%)
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Employer contribution proportion relative to employee deduction.
                                    </p>
                                    <div style="position: relative;">
                                        <input type="number" step="1" min="0" max="200" name="employerContributionRatio" 
                                               value="${config.employerContributionRatio}" required
                                               style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 1rem; color: #1e293b;" />
                                        <span style="position: absolute; right: 12px; top: 10px; color: #94a3b8; font-weight: 700;">%</span>
                                    </div>
                                </div>

                                <!-- Fiscal Start Month -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-calendar-days" style="color: #f59e0b;"></i> Fiscal Year Cycle Start
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Standard financial cycle for monthly multiplier degradation.
                                    </p>
                                    <select name="fiscalYearStartMonth" style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 0.95rem; color: #1e293b; background: #fff;">
                                        <option value="7" ${config.fiscalYearStartMonth === 7 ? 'selected' : ''}>July (July – June BD Standard)</option>
                                        <option value="1" ${config.fiscalYearStartMonth === 1 ? 'selected' : ''}>January (January – December Calendar Year)</option>
                                    </select>
                                </div>

                                <!-- Gratuity Minimum Service -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-award" style="color: #8b5cf6;"></i> Gratuity Eligibility (Years)
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Continuous active service threshold required for gratuity payout.
                                    </p>
                                    <input type="number" min="1" max="20" name="minServiceYearsGratuity" 
                                           value="${config.minServiceYearsGratuity}" required
                                           style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 1rem; color: #1e293b;" />
                                </div>

                                <!-- Currency Symbol -->
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px;">
                                    <label style="display: block; font-size: 0.85rem; font-weight: 700; color: #334155; margin-bottom: 6px;">
                                        <i class="fa-solid fa-coins" style="color: #06b6d4;"></i> Currency Symbol
                                    </label>
                                    <p style="font-size: 0.75rem; color: #64748b; margin-bottom: 10px;">
                                        Display symbol used in ledger reports & print sheets.
                                    </p>
                                    <input type="text" name="currencySymbol" 
                                           value="${config.currencySymbol}" required
                                           style="width: 100%; padding: 10px 14px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 1rem; color: #1e293b;" />
                                </div>
                            </div>

                            <!-- Action Buttons -->
                            <div style="margin-top: 25px; display: flex; gap: 12px; justify-content: flex-end; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                                <button type="button" onclick="PFSettings.handleResetClick();" 
                                        style="background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer;">
                                    <i class="fa-solid fa-rotate-left"></i> Reset Defaults
                                </button>
                                <button type="submit" 
                                        style="background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%); color: #ffffff; border: none; padding: 10px 24px; border-radius: 10px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);">
                                    <i class="fa-solid fa-floppy-disk"></i> Save Configuration
                                </button>
                            </div>
                        </form>
                    </div>

                    <!-- Formula Explanation Card -->
                    <div class="erp-form-card" style="max-width: 1000px; background: #fafafa;">
                        <h4 style="font-size: 1rem; font-weight: 700; color: #1e293b; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-circle-info" style="color: #3b82f6;"></i>
                            Mathematical Logic Overview
                        </h4>
                        <div style="font-size: 0.85rem; color: #475569; line-height: 1.6;">
                            <ul style="padding-left: 20px; display: flex; flex-direction: column; gap: 6px;">
                                <li><strong>Monthly Product:</strong> <code>Product = Monthly Contribution × Using Months</code></li>
                                <li><strong>Gross Interest:</strong> <code>Interest = (Total Product × Interest Rate %) / (12 × 100)</code></li>
                                <li><strong>Tax Deduction:</strong> <code>Tax = Gross Interest × (Tax Rate % / 100)</code></li>
                                <li><strong>Net Interest:</strong> <code>Net Interest = Gross Interest - Tax Deduction</code></li>
                                <li><strong>Net Due:</strong> <code>Total Contribution (Employee + Employer) + Net Interest + Gratuity</code></li>
                            </ul>
                        </div>
                    </div>
                </div>
            `;
        },

        handleFormSubmit: function (form) {
            const formData = new FormData(form);
            const data = {
                interestRate: parseFloat(formData.get('interestRate')),
                taxRate: parseFloat(formData.get('taxRate')),
                employerContributionRatio: parseFloat(formData.get('employerContributionRatio')),
                fiscalYearStartMonth: parseInt(formData.get('fiscalYearStartMonth'), 10),
                minServiceYearsGratuity: parseInt(formData.get('minServiceYearsGratuity'), 10),
                currencySymbol: formData.get('currencySymbol') || '৳'
            };
            this.saveSettings(data);
        },

        handleResetClick: function () {
            if (confirm('Are you sure you want to restore default PF & Gratuity settings?')) {
                this.resetToDefaults();
                this.renderSettingsView(document.getElementById('pf-gratuity-content'));
            }
        }
    };

    window.PFSettings = PFSettings;
})(window);
