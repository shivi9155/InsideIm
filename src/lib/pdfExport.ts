import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Exports a target HTML element to a professionally formatted PDF.
 * Temporarily hides exclusion selectors during capture.
 * Handles Tailwind v4 oklab colors by temporarily disabling stylesheets.
 */
export async function exportReportToPDF(elementId: string, companyName: string) {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with id "${elementId}" not found.`);
  }

  // Select elements to temporarily hide (buttons, follow-up chat, etc.)
  const excludeSelectors = [
    '.pdf-exclude',
    '#pdf-exclude',
    'button',
    'input',
    '.follow-up-chat',
    '.pricing-fixed'
  ];
  
  const hiddenElements: { el: HTMLElement; originalDisplay: string }[] = [];
  
  excludeSelectors.forEach(selector => {
    const els = element.querySelectorAll(selector);
    els.forEach(el => {
      const htmlEl = el as HTMLElement;
      hiddenElements.push({ el: htmlEl, originalDisplay: htmlEl.style.display || '' });
      htmlEl.style.display = 'none';
    });
  });

  // Temporarily disable problematic stylesheets to avoid oklab parsing errors
  const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"], style')) as (HTMLLinkElement | HTMLStyleElement)[];
  const disabledSheets: { sheet: HTMLLinkElement | HTMLStyleElement; disabled: boolean }[] = [];
  
  stylesheets.forEach(sheet => {
    const wasDisabled = (sheet as any).disabled;
    disabledSheets.push({ sheet, disabled: wasDisabled });
    (sheet as any).disabled = true;
  });

  // Create inline style override for dark backgrounds and text
  const styleTag = document.createElement('style');
  styleTag.textContent = `
    * { 
      background-color: inherit !important; 
      color: inherit !important;
      border-color: rgba(63, 63, 70, 0.5) !important;
    }
    body { background-color: #000000 !important; color: #ffffff !important; }
    h1, h2, h3, h4, h5, h6 { color: #ffffff !important; font-weight: bold; }
    svg { fill: currentColor !important; stroke: currentColor !important; }
  `;
  document.head.appendChild(styleTag);

  try {
    // Capture element to canvas
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#000000',
      logging: false,
      allowTaint: true,
      foreignObjectRendering: true, // Re-enabled with stylesheet disabled
      imageTimeout: 10000,
    });

    const imgData = canvas.toDataURL('image/png');
    
    // Standard A4 dimensions in millimeters
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    
    // Scale image to match PDF page width
    const imgWidth = pdfWidth;
    const imgHeight = (canvasHeight * pdfWidth) / canvasWidth;
    
    let heightLeft = imgHeight;
    let position = 0;
    
    // Page 1
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;
    
    // Subsequent pages
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }
    
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `${companyName.trim().replace(/[^a-z0-9]/gi, '_')}_Investment_Report_${dateStr}.pdf`;
    pdf.save(fileName);
  } catch (error) {
    console.error('PDF Export failed:', error);
    throw error;
  } finally {
    // Restore hidden elements
    hiddenElements.forEach(({ el, originalDisplay }) => {
      el.style.display = originalDisplay;
    });
    
    // Remove injected style tag
    document.head.removeChild(styleTag);
    
    // Re-enable stylesheets
    disabledSheets.forEach(({ sheet, disabled }) => {
      (sheet as any).disabled = disabled;
    });
  }
}
