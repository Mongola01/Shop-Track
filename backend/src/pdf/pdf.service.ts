import { Injectable } from '@nestjs/common';
import PDFDocument = require('pdfkit');

export interface ReceiptSettings {
  businessName: string;
  address: string;
  phone: string;
  email: string;
  currencySymbol: string;
  decimalPlaces: number;
  timeZone: string;
  receiptHeader: string;
  receiptFooter: string;
}

@Injectable()
export class PdfService {
  async generateReceiptPdf(
    saleId: number,
    productName: string,
    quantity: number,
    totalAmount: number,
    soldBy: string,
    settings: ReceiptSettings,
    saleDate: Date,
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 50 });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      doc.fontSize(20).text(settings.businessName, { align: 'center' });
      if (settings.address)
        doc.fontSize(10).text(settings.address, { align: 'center' });
      if (settings.phone)
        doc.fontSize(10).text(settings.phone, { align: 'center' });
      if (settings.email)
        doc.fontSize(10).text(settings.email, { align: 'center' });
      if (settings.receiptHeader) doc.fontSize(12).text(settings.receiptHeader);
      doc.moveDown();
      doc.fontSize(12).text(`Receipt ID: ${saleId}`);
      doc.text(
        `Date: ${new Intl.DateTimeFormat('en', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: settings.timeZone,
        }).format(saleDate)}`,
      );
      doc.text(`Attendant: ${soldBy}`);
      doc.moveDown();

      doc.text('----------------------------------------------------');
      doc.moveDown();
      doc.text(`Product: ${productName}`);
      doc.text(`Quantity: ${quantity}`);
      doc.moveDown();
      doc.text('----------------------------------------------------');
      doc.moveDown();
      doc.fontSize(14).text(
        `Total Amount: ${settings.currencySymbol} ${totalAmount.toLocaleString(
          'en',
          {
            minimumFractionDigits: settings.decimalPlaces,
            maximumFractionDigits: settings.decimalPlaces,
          },
        )}`,
        { align: 'right' },
      );
      if (settings.receiptFooter) {
        doc
          .moveDown()
          .fontSize(10)
          .text(settings.receiptFooter, { align: 'center' });
      }

      doc.end();
    });
  }
}
