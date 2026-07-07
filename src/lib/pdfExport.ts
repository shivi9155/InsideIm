import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Exports a target HTML element to a professionally formatted PDF.
 * Temporarily hides exclusion selectors during capture.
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

  try {
    // Capture element to canvas
    const canvas = await html2canvas(element, {
      scale: 2, // Enhances text & chart readability
      useCORS: true,
      backgroundColor: '#000000', // Matches premium dark mode background
      logging: false,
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
  }
}
