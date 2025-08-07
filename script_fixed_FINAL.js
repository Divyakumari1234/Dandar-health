// Global variables
let currentPatientId = '';
let currentBarcode = '';
let signatureDataUrl = '';

// Initialize the application
window.addEventListener('DOMContentLoaded', function() {
    initializeForm();
    setupEventListeners();
    loadOrGeneratePatientId();
    loadSignatureImage();
    // Comment out in production
    // populateSampleData();
});

function loadSignatureImage() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = function() {
        canvas.width = 200;
        canvas.height = 80;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        signatureDataUrl = canvas.toDataURL('image/png', 1.0);
    };
    img.onerror = function() {
        signatureDataUrl = '';
    };
    img.crossOrigin = 'anonymous';
    img.src = 'signature.jpeg';
}

function ensureSignatureLoaded() {
    return new Promise((resolve) => {
        if (signatureDataUrl) {
            resolve();
        } else {
            setTimeout(() => {
                resolve();
            }, 2000);
        }
    });
}

function initializeForm() {
    if (document.getElementById('referredBy')) document.getElementById('referredBy').value = 'Dr. Self..';
    if (document.getElementById('sampleType')) document.getElementById('sampleType').value = 'Whole blood EDTA';
    const now = new Date();
    const currentDateTime = now.toISOString().slice(0, 16);
    if (document.getElementById('sampleCollectedDate')) document.getElementById('sampleCollectedDate').value = currentDateTime;
    if (document.getElementById('reportDate')) document.getElementById('reportDate').value = currentDateTime;
    if (document.getElementById('reportStatus')) document.getElementById('reportStatus').value = 'Completed';
}

function setupEventListeners() {
    const generateBtn = document.getElementById('generateReport');
    const printSimpleBtn = document.getElementById('printSimple');
    const form = document.getElementById('reportForm');
    if (generateBtn) {
        generateBtn.addEventListener('click', async function() {
            await ensureSignatureLoaded();
            generateReport();
        });
    }
    if (printSimpleBtn) {
        printSimpleBtn.addEventListener('click', function() {
            printReportSimple();
        });
    }
    if (form) {
        form.addEventListener('reset', function() {
            hideReport();
        });
    }
}

function generateNewPatientId() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    const combined = timestamp + random;
    currentPatientId = combined.toString().slice(-7);
    while (currentPatientId.length < 7) {
        currentPatientId = '0' + currentPatientId;
    }
    currentBarcode = Math.floor(Math.random() * 100000000);
}

function loadOrGeneratePatientId() {
    const savedPatientId = sessionStorage.getItem('currentPatientId');
    const savedBarcode = sessionStorage.getItem('currentBarcode');
    if (savedPatientId && savedBarcode) {
        currentPatientId = savedPatientId;
        currentBarcode = savedBarcode;
    } else {
        generateNewPatientId();
        sessionStorage.setItem('currentPatientId', currentPatientId);
        sessionStorage.setItem('currentBarcode', currentBarcode);
    }
}

function validateForm() {
    const requiredFields = [
        'patientName', 'patientAge', 'patientGender', 'doctorName',
        'doctorQualification', 'sampleCollectedDate',
        'reportDate', 'reportStatus', 'hemoglobin',
        'rbcCount', 'pcv', 'mcv', 'mch', 'mchc', 'rdw', 'rdwSd',
        'tlc', 'neutrophils', 'lymphocytes', 'monocytes', 'eosinophils',
        'basophils', 'absNeutrophils', 'absLymphocytes', 'absMonocytes',
        'absEosinophils', 'absBasophils', 'plateletCount', 'mpv', 'pct',
        'plcr','plcc','mentzer'
    ];
    for (let field of requiredFields) {
        const element = document.getElementById(field);
        if (!element || !element.value.trim()) {
            if (element) element.focus();
            showMessage('Please fill in all required fields.', 'error');
            return false;
        }
    }
    return true;
}

function getFormData() {
    const form = document.getElementById('reportForm');
    const formData = new FormData(form);
    const data = {};
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    data.patientId = currentPatientId;
    data.uhid = `OF${currentPatientId}`;
    data.barcode = currentBarcode;
    if (data.sampleCollectedDate) {
        const sampleDate = new Date(data.sampleCollectedDate);
        data.sampleCollected = sampleDate.toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: '2-digit'
        }) + ', ' + sampleDate.toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit', hour12: true
        });
    }
    if (data.reportDate) {
        const reportDate = new Date(data.reportDate);
        data.reportDateFormatted = reportDate.toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: '2-digit'
        }) + ', ' + reportDate.toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit', hour12: true
        });
    }
    data.signatureDataUrl = signatureDataUrl;
    if (!data.doctorTitle) data.doctorTitle = 'General Physician';
    if (data.patientGender) data.patientGender = data.patientGender.charAt(0).toUpperCase() + data.patientGender.slice(1).toLowerCase();
    data.additionalPages = 1; // Only one additional page for extra tests
    return data;
}

function generateReport() {
    if (!validateForm()) return;
    const formData = getFormData();
    const reportHTML = createReportHTML(formData);
    const reportElement = document.getElementById('laboratoryReport');
    const reportContainer = document.getElementById('reportContainer');
    if (!reportElement || !reportContainer) {
        showMessage('Error: Report elements not found.', 'error');
        return;
    }
    reportElement.innerHTML = reportHTML;
    reportContainer.style.display = 'block';
    const printSimpleBtn = document.getElementById('printSimple');
    if (printSimpleBtn) printSimpleBtn.style.display = 'inline-block';
    appendReportFooter('laboratoryReport', currentPatientId);
    reportContainer.scrollIntoView({ behavior: 'smooth' });
    showMessage('Report generated successfully!', 'success');
}

function showMessage(message, type) {
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
        padding: 10px;
        margin: 10px 0;
        border-radius: 5px;
        font-weight: bold;
        ${type === 'success' ? 'background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb;' : 'background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb;'}
    `;
    const container = document.querySelector('.container');
    if (container) container.insertBefore(messageDiv, container.firstChild);
    setTimeout(() => {
        if (messageDiv.parentNode) messageDiv.remove();
    }, 5000);
}

function hideReport() {
    if (document.getElementById('reportContainer')) document.getElementById('reportContainer').style.display = 'none';
    if (document.getElementById('printSimple')) document.getElementById('printSimple').style.display = 'none';
}

function printReportSimple() {
    const reportElement = document.getElementById('laboratoryReport');
    if (!reportElement) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>Laboratory Report</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; font-size: 12px; line-height: 1.4; }
                .report-page { page-break-after: always; }
                @media print { .report-page { page-break-after: always; } }
            </style>
        </head>
        <body>
            ${reportElement.innerHTML}
            <script>
                window.onload = function() {
                    window.print();
                    window.onafterprint = function() {
                        window.opener && window.opener.postMessage('print-success', '*');
                        window.close();
                    };
                };
            <\/script>
        </body>
        </html>
    `);
    printWindow.document.close();

    // Listen for print success message from the print window
    function handlePrintSuccess(event) {
        if (event.data === 'print-success') {
            if (typeof showMessage === 'function') {
                showMessage('Printed successfully!', 'success');
            } else {
                alert('Printed successfully!');
            }
            window.removeEventListener('message', handlePrintSuccess);
        }
    }
    window.addEventListener('message', handlePrintSuccess);
}

// --- Report HTML Generation ---

function createReportHTML(data) {
    // --- PAGE 1: CBC and Main Results ---
    let html = `
    <div class="report-page" style="width:100%; max-width:900px; margin:auto; background:#fff; border:1px solid #bbb; padding:24px; box-sizing:border-box; font-family:Arial,sans-serif; font-size:13px; color:#222;">
        <div style="text-align:center; margin-bottom:18px;">
            <div style="font-size:2em; font-weight:bold; color:#1e3c72; text-align:center;">LABORATORY REPORT</div>
        </div>
        <table style="width:100%; border:1px solid #222; border-collapse:collapse; margin-bottom:10px; font-size:1em;">
            <tr>
                <td style="padding:4px 8px;"><b>Patient NAME</b> : ${data.patientName ? data.patientName.toUpperCase() : ''}</td>
                <td style="padding:4px 8px;"><b>Report STATUS</b> : ${data.reportStatus || ''}</td>
                <td rowspan="3" style="text-align:center; border-left:1px solid #222;">
                    <span style="font-size:0.8em;">NABL:MELT-02333</span>
                </td>
            </tr>
            <tr>
                <td style="padding:4px 8px;"><b>DOB/Age/Gender</b> : ${data.patientAge || ''} Y/${data.patientGender || ''}</td>
                <td style="padding:4px 8px;"><b>Barcode NO</b> : ${data.barcode || ''}</td>
            </tr>
            <tr>
                <td style="padding:4px 8px;"><b>Patient ID / UHID</b> : ${data.patientId || ''}/${data.uhid || ''}</td>
                <td style="padding:4px 8px;"><b>Sample Type</b> : ${data.sampleType || ''}</td>
            </tr>
            <tr>
                <td style="padding:4px 8px;"><b>Referred BY</b> : ${data.referredBy || ''}</td>
                <td style="padding:4px 8px;"><b>Sample Collected</b> : ${data.sampleCollected || ''}</td>
                <td style="padding:4px 8px;"><b>Report Date</b> : ${data.reportDateFormatted || ''}</td>
            </tr>
        </table>
        <table style="width:100%; border:1px solid #222; border-collapse:collapse; font-size:1em; margin-bottom:10px; table-layout:fixed;">
            <colgroup>
                <col style="width:40%">
                <col style="width:20%">
                <col style="width:20%">
                <col style="width:20%">
            </colgroup>
            <thead>
                <tr style="background:#f0f0f0;">
                    <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Test Description</th>
                    <th style="border:1px solid #222; padding:6px 4px; text-align:right;">Value(s)</th>
                    <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Unit(s)</th>
                    <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Reference Range</th>
                </tr>
            </thead>
            <tbody>
                <tr><td colspan="4" style="font-weight:bold; text-align:left; background:#e9ecef;">BharatFit Package-3</td></tr>
                <tr><td colspan="4" style="font-weight:bold; text-align:left;">RBC Parameters</td></tr>
                <tr><td>Hemoglobin <span style="font-size:0.9em;font-style:italic;">colorimetric</span></td><td style="text-align:right;">${data.hemoglobin}</td><td>g/dL</td><td>13.0 - 17.0</td></tr>
                <tr><td>RBC Count <span style="font-size:0.9em;font-style:italic;">Electrical impedance</span></td><td style="text-align:right;">${data.rbcCount}</td><td>10^6/µl</td><td>4.5 - 5.5</td></tr>
                <tr><td>PCV <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.pcv}</td><td>%</td><td>40 - 50</td></tr>
                <tr><td>MCV <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.mcv}</td><td>fl</td><td>83 - 101</td></tr>
                <tr><td>MCH <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.mch}</td><td>pg</td><td>27 - 32</td></tr>
                <tr><td>MCHC <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.mchc}</td><td>g/dL</td><td>31.5 - 34.5</td></tr>
                <tr><td>RDW (CV) <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.rdw}</td><td>%</td><td>11.6 - 14.0</td></tr>
                <tr><td>RDW-SD <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.rdwSd}</td><td>fl</td><td>35.1 - 43.9</td></tr>
                <tr><td colspan="4" style="font-weight:bold; text-align:left;">WBC Parameters</td></tr>
                <tr><td>TLC <span style="font-size:0.9em;font-style:italic;">Electrical impedance and microscopy</span></td><td style="text-align:right;">${data.tlc}</td><td>10^3/µl</td><td>4 - 10</td></tr>
                <tr><td colspan="4" style="font-weight:bold; text-align:left;">Differential Leucocyte Count</td></tr>
                <tr><td>Neutrophils</td><td style="text-align:right;">${data.neutrophils}</td><td>%</td><td>40-80</td></tr>
                <tr><td>Lymphocytes</td><td style="text-align:right;">${data.lymphocytes}</td><td>%</td><td>20-40</td></tr>
                <tr><td>Monocytes</td><td style="text-align:right;">${data.monocytes}</td><td>%</td><td>2-10</td></tr>
                <tr><td>Eosinophils</td><td style="text-align:right;">${data.eosinophils}</td><td>%</td><td>1-6</td></tr>
                <tr><td>Basophils</td><td style="text-align:right;">${data.basophils}</td><td>%</td><td><2</td></tr>
                <tr><td colspan="4" style="font-weight:bold; text-align:left;">Absolute Leukocyte Counts</td></tr>
                <tr><td>Neutrophils</td><td style="text-align:right;">${data.absNeutrophils}</td><td>10^3/µl</td><td>2 - 7</td></tr>
                <tr><td>Lymphocytes</td><td style="text-align:right;">${data.absLymphocytes}</td><td>10^3/µl</td><td>1 - 3</td></tr>
                <tr><td>Monocytes</td><td style="text-align:right;">${data.absMonocytes}</td><td>10^3/µl</td><td>0.2 - 1.0</td></tr>
                <tr><td>Eosinophils</td><td style="text-align:right;">${data.absEosinophils}</td><td>10^3/µl</td><td>0.02 - 0.5</td></tr>
                <tr><td>Basophils</td><td style="text-align:right;">${data.absBasophils}</td><td>10^3/µl</td><td>0.02 - 0.5</td></tr>
                <tr><td colspan="4" style="font-weight:bold; text-align:left;">Platelet Parameters</td></tr>
                <tr><td>Platelet Count <span style="font-size:0.9em;font-style:italic;">Electrical impedance and microscopy</span></td><td style="text-align:right;">${data.plateletCount}</td><td>10^3/µl</td><td>150 - 410</td></tr>
                <tr><td>Mean Platelet Volume (MPV) <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.mpv}</td><td>fL</td><td>9.3 - 12.1</td></tr>
                <tr><td>PCT <span style="font-size:0.9em;font-style:italic;">Calculated</span></td><td style="text-align:right;">${data.pct}</td><td>%</td><td>0.17 - 0.32</td></tr>
            </tbody>
        </table>
        <div style="font-size:0.9em; color:#666; margin-bottom:10px;">(*) Parameter(s) are outside the scope of tests recognized under the NABL M(EL)T Scheme.</div>
        ${renderFooterSection(data)}
    </div>
    `;

    // --- PAGE 2: Additional Test Results ---
    if (hasAdditionalTestResults(data)) {
        html += `
        <div class="report-page" style="width:100%; max-width:900px; margin:auto; background:#fff; border:1px solid #bbb; padding:24px; box-sizing:border-box; font-family:Arial,sans-serif; font-size:13px; color:#222; page-break-before: always;">
            <div style="text-align:center; margin-bottom:18px;">
                <div style="font-size:2em; font-weight:bold; color:#1e3c72; text-align:center;">LABORATORY REPORT</div>
            </div>
            <table style="width:100%; border:1px solid #222; border-collapse:collapse; margin-bottom:10px; font-size:1em;">
                <tr>
                    <td style="padding:4px 8px;"><b>Patient NAME</b> : ${data.patientName ? data.patientName.toUpperCase() : ''}</td>
                    <td style="padding:4px 8px;"><b>Report STATUS</b> : ${data.reportStatus || ''}</td>
                    <td rowspan="3" style="text-align:center; border-left:1px solid #222;">
                        <span style="font-size:0.8em;">NABL:MELT-02333</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding:4px 8px;"><b>DOB/Age/Gender</b> : ${data.patientAge || ''} Y/${data.patientGender || ''}</td>
                    <td style="padding:4px 8px;"><b>Barcode NO</b> : ${data.barcode || ''}</td>
                </tr>
                <tr>
                    <td style="padding:4px 8px;"><b>Patient ID / UHID</b> : ${data.patientId || ''}/${data.uhid || ''}</td>
                    <td style="padding:4px 8px;"><b>Sample Type</b> : ${data.sampleType || ''}</td>
                </tr>
                <tr>
                    <td style="padding:4px 8px;"><b>Referred BY</b> : ${data.referredBy || ''}</td>
                    <td style="padding:4px 8px;"><b>Sample Collected</b> : ${data.sampleCollected || ''}</td>
                    <td style="padding:4px 8px;"><b>Report Date</b> : ${data.reportDateFormatted || ''}</td>
                </tr>
            </table>
            <table style="width:100%; border:1px solid #222; border-collapse:collapse; font-size:1em; margin-bottom:10px; table-layout:fixed;">
                <colgroup>
                    <col style="width:40%">
                    <col style="width:20%">
                    <col style="width:20%">
                    <col style="width:20%">
                </colgroup>
                <thead>
                    <tr style="background:#f0f0f0;">
                        <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Test Description</th>
                        <th style="border:1px solid #222; padding:6px 4px; text-align:right;">Value(s)</th>
                        <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Unit(s)</th>
                        <th style="border:1px solid #222; padding:6px 4px; text-align:left;">Reference Range</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>P-LCR <span style="font-size:0.9em;font-style:italic;">Calculated</span></td>
                        <td style="text-align:right;">${data.plcr || ''}</td>
                        <td>%</td>
                        <td>18 - 50</td>
                    </tr>
                    <tr>
                        <td>P-LCC <span style="font-size:0.9em;font-style:italic;">Calculated</span></td>
                        <td style="text-align:right;">${data.plcc || ''}</td>
                        <td>10^9/L</td>
                        <td>44 - 140</td>
                    </tr>
                    <tr>
                        <td>Mentzer Index <span style="font-size:0.9em;font-style:italic;">Calculated</span></td>
                        <td style="text-align:right;">${data.mentzer || ''}</td>
                        <td>%</td>
                        <td>> 13</td>
                    </tr>
                </tbody>
            </table>
            <div style="font-size:0.95em; margin-bottom:8px;"><b>Interpretation:</b><br>
                CBC provides information about red cells, white cells and platelets. Results are useful in the diagnosis of anemia, infections, leukemias, clotting disorders and many other medical conditions.
            </div>
            <div style="font-size:0.9em; color:#666; margin-bottom:10px;">(*) Parameter(s) are outside the scope of tests recognized under the NABL M(EL)T Scheme.</div>
            ${renderFooterSection(data)}
        </div>
        `;
    }
    return html;
}

function hasAdditionalTestResults(data) {
    return true; // Always show the second page
}

function renderHeader() {
    return `<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
        <div style="font-size:1.5em; font-weight:bold; color:#1e3c72; text-align:center; flex:1;">LABORATORY REPORT</div>
        
    </div>`;
}

function renderPatientInfoSection(data) {
    return `
    <div style="width:100%; max-width:900px; margin:auto; border:1px solid #ccc; border-radius:6px; padding:18px 18px 10px 18px; margin-bottom:18px; background:#fafbfc;">
        <div style="font-weight:bold; color:#1e3c72; font-size:1.1em; margin-bottom:10px;">Patient Information</div>
        <table style="width:100%; border:none; border-collapse:collapse; font-size:1em;">
            <tr>
                <td style="font-weight:bold; padding:4px 8px;">Patient Name:</td>
                <td style="padding:4px 8px;">${data.patientName ? data.patientName.toUpperCase() : ''}</td>
                <td style="font-weight:bold; padding:4px 8px;">DOB/Age/Gender:</td>
                <td style="padding:4px 8px;">${data.patientAge || ''} Y/${data.patientGender || ''}</td>
            </tr>
            <tr>
                <td style="font-weight:bold; padding:4px 8px;">Patient ID/UHID:</td>
                <td style="padding:4px 8px;">${data.patientId || ''}/${data.uhid || ''}</td>
                <td style="font-weight:bold; padding:4px 8px;">Referred BY:</td>
                <td style="padding:4px 8px;">${data.referredBy || ''}</td>
            </tr>
            <tr>
                <td style="font-weight:bold; padding:4px 8px;">Sample Collected:</td>
                <td style="padding:4px 8px;">${data.sampleCollected || ''}</td>
                <td style="font-weight:bold; padding:4px 8px;">Report STATUS:</td>
                <td style="padding:4px 8px;">${data.reportStatus || ''}</td>
            </tr>
            <tr>
                <td style="font-weight:bold; padding:4px 8px;">Barcode NO:</td>
                <td style="padding:4px 8px;">${data.barcode || ''}</td>
                <td style="font-weight:bold; padding:4px 8px;">Sample Type:</td>
                <td style="padding:4px 8px;">${data.sampleType || ''}</td>
            </tr>
            <tr>
                <td style="font-weight:bold; padding:4px 8px;">Report Date:</td>
                <td style="padding:4px 8px;">${data.reportDateFormatted || ''}</td>
                <td></td>
                <td></td>
            </tr>
        </table>
    </div>
    `;
}

function renderCBCTable(data) {
    return `
    <table style="width:100%; border-collapse:collapse; font-size:1em; margin-bottom:10px;">
        <tr style="background:#f0f0f0;">
            <th style="border:1px solid #bbb; padding:4px;">Test Description</th>
            <th style="border:1px solid #bbb; padding:4px;">Value(s)</th>
            <th style="border:1px solid #bbb; padding:4px;">Unit(s)</th>
            <th style="border:1px solid #bbb; padding:4px;">Reference Range</th>
        </tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left; background:#e9ecef;">Complete Blood Count (CBC)</td></tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left;">RBC Parameters</td></tr>
        <tr><td>Hemoglobin <span style="font-size:0.8em;">colorimetric</span></td><td>${data.hemoglobin}</td><td>g/dL</td><td>13.0 - 17.0</td></tr>
        <tr><td>RBC Count <span style="font-size:0.8em;">Electrical impedance</span></td><td>${data.rbcCount}</td><td>10^6/µl</td><td>4.5 - 5.5</td></tr>
        <tr><td>PCV <span style="font-size:0.8em;">Calculated</span></td><td>${data.pcv}</td><td>%</td><td>40 - 50</td></tr>
        <tr><td>MCV <span style="font-size:0.8em;">Calculated</span></td><td>${data.mcv}</td><td>fl</td><td>83 - 101</td></tr>
        <tr><td>MCH <span style="font-size:0.8em;">Calculated</span></td><td>${data.mch}</td><td>pg</td><td>27 - 32</td></tr>
        <tr><td>MCHC <span style="font-size:0.8em;">Calculated</span></td><td>${data.mchc}</td><td>g/dL</td><td>31.5 - 34.5</td></tr>
        <tr><td>RDW (CV) <span style="font-size:0.8em;">Calculated</span></td><td>${data.rdw}</td><td>%</td><td>11.6 - 14.0</td></tr>
        <tr><td>RDW-SD <span style="font-size:0.8em;">Calculated</span></td><td>${data.rdwSd}</td><td>fl</td><td>35.1 - 43.9</td></tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left;">WBC Parameters</td></tr>
        <tr><td>TLC <span style="font-size:0.8em;">Electrical impedance and microscopy</span></td><td>${data.tlc}</td><td>10^3/µl</td><td>4 - 10</td></tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left;">Differential Leucocyte Count</td></tr>
        <tr><td>Neutrophils</td><td>${data.neutrophils}</td><td>%</td><td>40-80</td></tr>
        <tr><td>Lymphocytes</td><td>${data.lymphocytes}</td><td>%</td><td>20-40</td></tr>
        <tr><td>Monocytes</td><td>${data.monocytes}</td><td>%</td><td>2-10</td></tr>
        <tr><td>Eosinophils</td><td>${data.eosinophils}</td><td>%</td><td>1-6</td></tr>
        <tr><td>Basophils</td><td>${data.basophils}</td><td>%</td><td><2</td></tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left;">Absolute Leukocyte Counts</td></tr>
        <tr><td>Neutrophils</td><td>${data.absNeutrophils}</td><td>10^3/µl</td><td>2 - 7</td></tr>
        <tr><td>Lymphocytes</td><td>${data.absLymphocytes}</td><td>10^3/µl</td><td>1 - 3</td></tr>
        <tr><td>Monocytes</td><td>${data.absMonocytes}</td><td>10^3/µl</td><td>0.2 - 1.0</td></tr>
        <tr><td>Eosinophils</td><td>${data.absEosinophils}</td><td>10^3/µl</td><td>0.02 - 0.5</td></tr>
        <tr><td>Basophils</td><td>${data.absBasophils}</td><td>10^3/µl</td><td>0.02 - 0.5</td></tr>
        <tr><td colspan="4" style="font-weight:bold; text-align:left;">Platelet Parameters</td></tr>
        <tr><td>Platelet Count <span style="font-size:0.8em;">Electrical impedance and microscopy</span></td><td>${data.plateletCount}</td><td>10^3/µl</td><td>150 - 410</td></tr>
        <tr><td>Mean Platelet Volume (MPV) <span style="font-size:0.8em;">Calculated</span></td><td>${data.mpv}</td><td>fL</td><td>9.3 - 12.1</td></tr>
        <tr><td>PCT <span style="font-size:0.8em;">Calculated</span></td><td>${data.pct}</td><td>%</td><td>0.17 - 0.32</td></tr>
    </table>
    <div style="font-size:0.8em; color:#666; margin-bottom:10px;">(*) Parameter(s) are outside the scope of tests recognized under the NABL M(EL)T Scheme.</div>
    `;
}

function renderAdditionalTestResultsTable(data) {
    return `
    <table style="width:100%; border-collapse:collapse; font-size:1em; margin-bottom:10px;">
        <tr style="background:#f0f0f0;">
            <th style="border:1px solid #bbb; padding:4px;">Test Description</th>
            <th style="border:1px solid #bbb; padding:4px;">Value(s)</th>
            <th style="border:1px solid #bbb; padding:4px;">Unit(s)</th>
        </tr>
        <tr><td>P-LCR</td><td>${data.plcr || ''}</td><td>%</td></tr>
        <tr><td>P-LCC</td><td>${data.plcc || ''}</td><td>10^9/L</td></tr>
        <tr><td>Mentzer Index</td><td>${data.mentzer || ''}</td><td>%</td></tr>
    </table>
    <div style="font-size:0.8em; color:#666; margin-bottom:10px;">(*) Parameter(s) are outside the scope of tests recognized under the NABL M(EL)T Scheme.</div>
    `;
}

function renderFooterSection(data) {
    return `<div style="margin-top:20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end;">
            <div style="font-size:0.9em;">
                <b>Booking Centre:</b> Aarpan Diagnostic Center, Bye Pass Road Surya Pandey Complex, Bairiya Chowk, Daltonganj, Jharkhand-822101<br>
                <b>Processing Lab:</b> Redcliffe Lifetech Pvt. Ltd., 1st Floor, Shop No.1, Nile Complex, Old Hazaribagh Road, Kantatoli, Ranchi, Jharkhand-834001<br>
                <b>Contact:</b> ccsupport@redcliffelabs.com | www.redcliffelabs.com
            </div>
            <div style="text-align:right;">
                ${data.signatureDataUrl ? `<img src="${data.signatureDataUrl}" alt="Signature" style="max-width:120px; max-height:50px; display:block; margin-left:auto; margin-bottom:2px; border:1px solid #ccc; background:#fff; object-fit:contain;">` : `<span style="display:inline-block; width:120px; height:35px; border-bottom:1px dashed #aaa; margin-bottom:2px;"></span>`}
                <div style="font-weight:bold; font-size:0.9em;">Dr. Rajeev Bhardwaj</div>
                <div style="font-size:0.8em;">MBBS, MD (Pathology)<br>Consultant Pathologist</div>
            </div>
        </div>
        <div style="font-size:0.8em; color:#555; margin-top:10px;">All Lab results are subject to clinical interpretation by qualified medical professional and this report is not subject to use for any medico-legal purpose.</div>
    </div>`;
}

function appendReportFooter(reportId, patientId) {
    // Optionally, you can add QR code logic here if needed
}

// Expose for debugging
window.generateReport = generateReport;
window.printReportSimple = printReportSimple;