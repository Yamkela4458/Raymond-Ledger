  (function () {
      'use strict';

      // Format integer cents into South African Rand string (e.g. R 12 500.00)
      function formatZAR(cents) {
        const isNegative = cents < 0;
        const absVal = Math.abs(Math.round(cents)) / 100;
        const formatted = new Intl.NumberFormat('en-ZA', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(absVal);
        return (isNegative ? '- R ' : 'R ') + formatted;
      }

      // Convert decimal Rand input safely into integer cents
      function toCents(value) {
        const num = parseFloat(value);
        if (isNaN(num) || !isFinite(num)) return 0;
        return Math.round(num * 100);
      }

      // Format YYYY-MM-DD date cleanly
      function getTodayISO(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return d.toISOString().split('T')[0];
      }

      // Application State
      let lineItems = [];
      let logoDataUrl = '';

      const sampleData = {
        senderName: 'Raymond Digital Studio (Pty) Ltd',
        senderReg: '2024/184920/07',
        senderVat: '4120294812',
        vatRegistered: true,
        senderEmail: 'billing@karoodigital.co.za',
        senderPhone: '+27 11 463 8210',
        senderAddress: '42 Jan Smuts Avenue, Rosebank, Johannesburg, 2196',
        clientName: 'Table Bay Logistics Group',
        clientVat: '4890123456',
        clientEmail: 'accounts@tablebaylogistics.co.za',
        clientPo: 'PO-2026-884',
        clientAddress: '18 Bree Street, Cape Town City Centre, 8001',
        invoiceNumber: 'INV-2026-001',
        paymentTerms: '14',
        issueDate: getTodayISO(0),
        dueDate: getTodayISO(14),
        depositPaid: 5000,
        invoiceNotes: 'Thank you for your business. Please use the invoice number as your EFT payment reference.',
        bankName: 'First National Bank (FNB)',
        branchCode: '250655',
        accountHolder: 'Raymond Digital Studio (Pty) Ltd',
        accountNumber: '62849103742',
        accountType: 'Business Current / Cheque',
        eftReference: 'INV-2026-001',
        items: [
          { description: 'UX Architecture & Figma Interactive Prototype', qty: 1, rate: 8500, discount: 0 },
          { description: 'Responsive Front-End Web Development (HTML/CSS/JS)', qty: 24, rate: 650, discount: 5 },
          { description: 'Technical SEO, Performance Audit & Deployment', qty: 1, rate: 3200, discount: 0 }
        ]
      };

      // DOM Element References
      const navButtons = document.querySelectorAll('.nav-btn');
      const viewSections = document.querySelectorAll('.view-section');
      const mobilePaneSwitch = document.getElementById('mobilePaneSwitch');
      const builderGrid = document.getElementById('builderGrid');
      const lineItemsBody = document.getElementById('lineItemsBody');
      const prevItemsBody = document.getElementById('prevItemsBody');
      const statusToast = document.getElementById('statusToast');

      function showToast(message) {
        statusToast.textContent = message;
        statusToast.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => {
          statusToast.classList.remove('show');
        }, 2600);
      }

      // Navigation View Switching
      function switchView(targetId) {
        navButtons.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.target === targetId);
        });
        viewSections.forEach(sec => {
          sec.classList.toggle('active', sec.id === 'view-' + targetId);
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      navButtons.forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.target));
      });

      document.querySelector('.brand-block').addEventListener('click', (e) => {
        e.preventDefault();
        switchView('builder');
      });

      // Mobile Pane Toggle (Editor vs Preview)
      mobilePaneSwitch.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          mobilePaneSwitch.querySelectorAll('button').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          builderGrid.setAttribute('data-mobile-pane', btn.dataset.pane);
        });
      });

      // Populate Form from Data Object
      function applyFormData(data) {
        document.getElementById('senderName').value = data.senderName || '';
        document.getElementById('senderReg').value = data.senderReg || '';
        document.getElementById('senderVat').value = data.senderVat || '';
        document.getElementById('vatRegisteredToggle').checked = Boolean(data.vatRegistered);
        document.getElementById('senderEmail').value = data.senderEmail || '';
        document.getElementById('senderPhone').value = data.senderPhone || '';
        document.getElementById('senderAddress').value = data.senderAddress || '';

        document.getElementById('clientName').value = data.clientName || '';
        document.getElementById('clientVat').value = data.clientVat || '';
        document.getElementById('clientEmail').value = data.clientEmail || '';
        document.getElementById('clientPo').value = data.clientPo || '';
        document.getElementById('clientAddress').value = data.clientAddress || '';

        document.getElementById('invoiceNumber').value = data.invoiceNumber || '';
        document.getElementById('paymentTerms').value = data.paymentTerms || '14';
        document.getElementById('issueDate').value = data.issueDate || getTodayISO(0);
        document.getElementById('dueDate').value = data.dueDate || getTodayISO(14);

        document.getElementById('depositPaid').value = data.depositPaid || 0;
        document.getElementById('invoiceNotes').value = data.invoiceNotes || '';

        document.getElementById('bankName').value = data.bankName || 'First National Bank (FNB)';
        document.getElementById('branchCode').value = data.branchCode || '250655';
        document.getElementById('accountHolder').value = data.accountHolder || '';
        document.getElementById('accountNumber').value = data.accountNumber || '';
        document.getElementById('accountType').value = data.accountType || 'Business Current / Cheque';
        document.getElementById('eftReference').value = data.eftReference || '';

        lineItems = (data.items || []).map(item => ({ ...item }));
        renderEditorItems();
        syncInvoicePreview();
      }

      // Render Editable Line Item Rows
      function renderEditorItems() {
        lineItemsBody.innerHTML = '';

        lineItems.forEach((item, index) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>
              <input type="text" data-index="${index}" data-field="description" value="${escapeHtml(item.description)}" placeholder="Service description">
            </td>
            <td>
              <input type="number" data-index="${index}" data-field="qty" value="${item.qty}" min="0" step="0.5">
            </td>
            <td>
              <input type="number" data-index="${index}" data-field="rate" value="${item.rate}" min="0" step="0.01">
            </td>
            <td>
              <input type="number" data-index="${index}" data-field="discount" value="${item.discount}" min="0" max="100" step="0.5">
            </td>
            <td style="text-align: right;">
              <button type="button" class="btn btn-danger-text" data-remove="${index}" title="Remove Item">Remove</button>
            </td>
          `;
          lineItemsBody.appendChild(tr);
        });
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      // Handle Line Item Edits
      lineItemsBody.addEventListener('input', (e) => {
        const target = e.target;
        const idx = parseInt(target.dataset.index, 10);
        const field = target.dataset.field;
        if (isNaN(idx) || !field) return;

        if (field === 'description') {
          lineItems[idx].description = target.value;
        } else {
          const parsed = parseFloat(target.value);
          lineItems[idx][field] = isNaN(parsed) ? 0 : Math.max(0, parsed);
        }
        syncInvoicePreview();
      });

      lineItemsBody.addEventListener('click', (e) => {
        const removeBtn = e.target.closest('[data-remove]');
        if (!removeBtn) return;
        const idx = parseInt(removeBtn.dataset.remove, 10);
        if (lineItems.length <= 1) {
          showToast('At least one line item is required.');
          return;
        }
        lineItems.splice(idx, 1);
        renderEditorItems();
        syncInvoicePreview();
      });

      document.getElementById('addItemBtn').addEventListener('click', () => {
        lineItems.push({ description: 'Additional Development / Consultation', qty: 1, rate: 950, discount: 0 });
        renderEditorItems();
        syncInvoicePreview();
      });

      // Automatic Due Date Calculation from Issue Date & Terms
      function updateDueDateFromTerms() {
        const issueVal = document.getElementById('issueDate').value;
        const days = parseInt(document.getElementById('paymentTerms').value, 10);
        if (!issueVal || isNaN(days)) return;

        const baseDate = new Date(issueVal + 'T00:00:00');
        baseDate.setDate(baseDate.getDate() + days);
        document.getElementById('dueDate').value = baseDate.toISOString().split('T')[0];
      }

      document.getElementById('paymentTerms').addEventListener('change', () => {
        updateDueDateFromTerms();
        syncInvoicePreview();
      });

      document.getElementById('issueDate').addEventListener('change', () => {
        updateDueDateFromTerms();
        syncInvoicePreview();
      });

      // Bank Universal Branch Code Auto-Fill
      document.getElementById('bankName').addEventListener('change', (e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        const code = selectedOption.dataset.code;
        if (code) {
          document.getElementById('branchCode').value = code;
        }
        syncInvoicePreview();
      });

      // Keep EFT Reference synced if user edits Invoice Number
      document.getElementById('invoiceNumber').addEventListener('input', (e) => {
        document.getElementById('eftReference').value = e.target.value;
        syncInvoicePreview();
      });

      // Logo Upload & Removal
      const logoInput = document.getElementById('logoInput');
      const logoThumbBox = document.getElementById('logoThumbBox');
      const prevLogo = document.getElementById('prevLogo');

      logoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          showToast('Please select an image smaller than 2MB.');
          logoInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = function (evt) {
          logoDataUrl = evt.target.result;
          logoThumbBox.innerHTML = `<img src="${logoDataUrl}" alt="Logo preview">`;
          prevLogo.src = logoDataUrl;
          prevLogo.style.display = 'block';
          showToast('Logo uploaded to invoice header.');
        };
        reader.readAsDataURL(file);
      });

      document.getElementById('removeLogoBtn').addEventListener('click', () => {
        logoDataUrl = '';
        logoInput.value = '';
        logoThumbBox.textContent = 'No Logo';
        prevLogo.removeAttribute('src');
        prevLogo.style.display = 'none';
        showToast('Logo removed.');
      });

      // Core Financial Calculation & DOM Sync
      function syncInvoicePreview() {
        const isVatVendor = document.getElementById('vatRegisteredToggle').checked;
        const senderVatGroup = document.getElementById('senderVatGroup');
        senderVatGroup.style.display = isVatVendor ? 'flex' : 'none';

        // Document Header & Supplier Info
        const senderName = document.getElementById('senderName').value.trim() || 'Your Business Name';
        const senderReg = document.getElementById('senderReg').value.trim();
        const senderVat = document.getElementById('senderVat').value.trim();
        const senderAddress = document.getElementById('senderAddress').value.trim();
        const senderEmail = document.getElementById('senderEmail').value.trim();
        const senderPhone = document.getElementById('senderPhone').value.trim();

        document.getElementById('prevDocType').innerHTML = isVatVendor
          ? 'TAX <span>INVOICE</span>'
          : 'PROFORMA / <span>INVOICE</span>';

        document.getElementById('prevSenderName').textContent = senderName;
        document.getElementById('prevSenderReg').textContent = senderReg ? 'Reg: ' + senderReg : '';
        document.getElementById('prevSenderReg').style.display = senderReg ? 'block' : 'none';

        document.getElementById('prevSenderVat').textContent = (isVatVendor && senderVat) ? 'VAT No: ' + senderVat : '';
        document.getElementById('prevSenderVat').style.display = (isVatVendor && senderVat) ? 'block' : 'none';

        document.getElementById('prevSenderAddress').textContent = senderAddress;
        const contactParts = [senderEmail, senderPhone].filter(Boolean);
        document.getElementById('prevSenderContact').textContent = contactParts.join(' | ');
        document.getElementById('prevFooterReg').textContent = senderReg ? 'Reg: ' + senderReg : senderName;

        // Metadata
        const invNum = document.getElementById('invoiceNumber').value.trim() || 'INV-2026-001';
        const issueDate = document.getElementById('issueDate').value;
        const dueDate = document.getElementById('dueDate').value;
        const poRef = document.getElementById('clientPo').value.trim();
        const termsSelect = document.getElementById('paymentTerms');
        const termsLabel = termsSelect.options[termsSelect.selectedIndex].text;

        document.getElementById('prevInvNum').textContent = invNum;
        document.getElementById('prevIssueDate').textContent = issueDate;
        document.getElementById('prevDueDate').textContent = dueDate;
        document.getElementById('prevPo').textContent = poRef;
        document.getElementById('prevPoRow').style.display = poRef ? 'table-row' : 'none';
        document.getElementById('prevTermsText').textContent = 'Terms: ' + termsLabel;
        document.getElementById('prevTaxStatusText').textContent = isVatVendor
          ? 'Tax Treatment: Standard 15% SA VAT'
          : 'Tax Treatment: Non-VAT Registered Supplier (0%)';

        // Client Details
        const clientName = document.getElementById('clientName').value.trim() || 'Client Name';
        const clientVat = document.getElementById('clientVat').value.trim();
        const clientAddress = document.getElementById('clientAddress').value.trim();
        const clientEmail = document.getElementById('clientEmail').value.trim();

        document.getElementById('prevClientName').textContent = clientName;
        document.getElementById('prevClientVat').textContent = clientVat ? 'Client VAT: ' + clientVat : '';
        document.getElementById('prevClientVat').style.display = clientVat ? 'block' : 'none';
        document.getElementById('prevClientAddress').textContent = clientAddress;
        document.getElementById('prevClientEmail').textContent = clientEmail;

        // Integer-Cent Calculations for Line Items
        let grossSubtotalCents = 0;
        let totalDiscountCents = 0;
        prevItemsBody.innerHTML = '';

        lineItems.forEach(item => {
          const qty = Math.max(0, Number(item.qty) || 0);
          const rateCents = toCents(item.rate);
          const discPct = Math.min(100, Math.max(0, Number(item.discount) || 0));

          const rawLineCents = Math.round(qty * rateCents);
          const lineDiscountCents = Math.round(rawLineCents * (discPct / 100));
          const netLineCents = rawLineCents - lineDiscountCents;

          grossSubtotalCents += rawLineCents;
          totalDiscountCents += lineDiscountCents;

          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${escapeHtml(item.description || 'Service Item')}</td>
            <td class="num">${qty}</td>
            <td class="num">${formatZAR(rateCents)}</td>
            <td class="num">${discPct > 0 ? discPct + '%' : '-'}</td>
            <td class="num"><strong>${formatZAR(netLineCents)}</strong></td>
          `;
          prevItemsBody.appendChild(tr);
        });

        const taxableCents = grossSubtotalCents - totalDiscountCents;
        const vatCents = isVatVendor ? Math.round(taxableCents * 0.15) : 0;
        const totalInvoiceCents = taxableCents + vatCents;
        const depositCents = Math.max(0, toCents(document.getElementById('depositPaid').value));
        const balanceDueCents = totalInvoiceCents - depositCents;

        // Update Totals Display
        document.getElementById('prevSubtotal').textContent = formatZAR(grossSubtotalCents);

        const discountRow = document.getElementById('prevDiscountRow');
        discountRow.style.display = totalDiscountCents > 0 ? 'table-row' : 'none';
        document.getElementById('prevDiscount').textContent = '- ' + formatZAR(totalDiscountCents);

        document.getElementById('prevTaxable').textContent = formatZAR(taxableCents);

        const vatRow = document.getElementById('prevVatRow');
        vatRow.style.display = isVatVendor ? 'table-row' : 'none';
        document.getElementById('prevVatAmount').textContent = formatZAR(vatCents);

        document.getElementById('prevTotal').textContent = formatZAR(totalInvoiceCents);

        const depositRow = document.getElementById('prevDepositRow');
        depositRow.style.display = depositCents > 0 ? 'table-row' : 'none';
        document.getElementById('prevDeposit').textContent = '- ' + formatZAR(depositCents);

        document.getElementById('prevBalance').textContent = formatZAR(balanceDueCents);

        // Banking Details
        document.getElementById('prevBankName').textContent = document.getElementById('bankName').value;
        document.getElementById('prevAccHolder').textContent = document.getElementById('accountHolder').value.trim() || senderName;
        document.getElementById('prevAccNum').textContent = document.getElementById('accountNumber').value.trim() || '-';
        document.getElementById('prevBranchCode').textContent = document.getElementById('branchCode').value.trim() || '-';
        document.getElementById('prevAccType').textContent = document.getElementById('accountType').value;
        document.getElementById('prevEftRef').textContent = document.getElementById('eftReference').value.trim() || invNum;

        // Notes
        const notesVal = document.getElementById('invoiceNotes').value.trim();
        document.getElementById('prevNotes').textContent = notesVal || 'Thank you for your business.';
      }

      // Bind live input listeners to all static form controls
      document.querySelectorAll('#view-builder input, #view-builder select').forEach(el => {
        if (el.id === 'logoInput' || el.closest('#lineItemsBody')) return;
        el.addEventListener('input', syncInvoicePreview);
        el.addEventListener('change', syncInvoicePreview);
      });

      // Sample Data & Clear Form Buttons
      document.getElementById('loadSampleBtn').addEventListener('click', () => {
        applyFormData(sampleData);
        showToast('Sample South African freelance invoice loaded.');
      });

      document.getElementById('clearFormBtn').addEventListener('click', () => {
        applyFormData({
          senderName: '',
          senderReg: '',
          senderVat: '',
          vatRegistered: true,
          senderEmail: '',
          senderPhone: '',
          senderAddress: '',
          clientName: '',
          clientVat: '',
          clientEmail: '',
          clientPo: '',
          clientAddress: '',
          invoiceNumber: 'INV-2026-002',
          paymentTerms: '14',
          issueDate: getTodayISO(0),
          dueDate: getTodayISO(14),
          depositPaid: 0,
          invoiceNotes: 'Payment due via EFT. Please quote the invoice number as reference.',
          bankName: 'First National Bank (FNB)',
          branchCode: '250655',
          accountHolder: '',
          accountNumber: '',
          accountType: 'Business Current / Cheque',
          eftReference: 'INV-2026-002',
          items: [{ description: '', qty: 1, rate: 0, discount: 0 }]
        });
        showToast('Form cleared for new invoice.');
      });

      // Print & PDF Download Handlers
      document.getElementById('printInvoiceBtn').addEventListener('click', () => {
        window.print();
      });

      document.getElementById('downloadPdfBtn').addEventListener('click', () => {
        const sheet = document.getElementById('invoiceSheet');
        const invNum = (document.getElementById('invoiceNumber').value.trim() || 'Invoice').replace(/[^a-zA-Z0-9-_]/g, '_');

        if (typeof html2pdf === 'undefined') {
          showToast('Opening print dialog to save as PDF...');
          window.print();
          return;
        }

        showToast('Generating A4 PDF document...');

        const options = {
          margin: 0,
          filename: invNum + '.pdf',
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(options).from(sheet).save()
          .then(() => {
            showToast('Downloaded ' + invNum + '.pdf');
          })
          .catch(() => {
            showToast('Using browser PDF print fallback...');
            window.print();
          });
      });

      // Financial Literacy Interactive Calculators
      function updateVatCalculator() {
        const rawCents = toCents(document.getElementById('toolVatAmount').value);
        const mode = document.getElementById('toolVatMode').value;

        let exclCents = 0;
        let vatCents = 0;
        let inclCents = 0;

        if (mode === 'add') {
          exclCents = rawCents;
          vatCents = Math.round(exclCents * 0.15);
          inclCents = exclCents + vatCents;
        } else {
          inclCents = rawCents;
          exclCents = Math.round(inclCents / 1.15);
          vatCents = inclCents - exclCents;
        }

        document.getElementById('resVatExcl').textContent = formatZAR(exclCents);
        document.getElementById('resVatTax').textContent = formatZAR(vatCents);
        document.getElementById('resVatIncl').textContent = formatZAR(inclCents);
      }

      document.getElementById('toolVatAmount').addEventListener('input', updateVatCalculator);
      document.getElementById('toolVatMode').addEventListener('change', updateVatCalculator);

      function updateOverdueCalculator() {
        const principalCents = toCents(document.getElementById('toolOverduePrincipal').value);
        const days = Math.max(0, parseInt(document.getElementById('toolOverdueDays').value, 10) || 0);
        const annualRate = Math.max(0, parseFloat(document.getElementById('toolAnnualRate').value) || 0) / 100;

        // Simple daily interest accrual (ACT/365 convention standard in South African money markets)
        const dailyInterestCents = Math.round((principalCents * annualRate) / 365);
        const totalInterestCents = Math.round((principalCents * annualRate * days) / 365);
        const adjustedTotalCents = principalCents + totalInterestCents;

        document.getElementById('resDailyCost').textContent = formatZAR(dailyInterestCents);
        document.getElementById('resTotalInterest').textContent = formatZAR(totalInterestCents);
        document.getElementById('resAdjustedTotal').textContent = formatZAR(adjustedTotalCents);
      }

      document.getElementById('toolOverduePrincipal').addEventListener('input', updateOverdueCalculator);
      document.getElementById('toolOverdueDays').addEventListener('input', updateOverdueCalculator);
      document.getElementById('toolAnnualRate').addEventListener('input', updateOverdueCalculator);

      // Initialize Application
      applyFormData(sampleData);
      updateVatCalculator();
      updateOverdueCalculator();
    })();