import { pdf } from '@react-pdf/renderer'
import type { Invoice } from '../../domain/types'
import { InvoicePdf } from './InvoicePdf'

export function renderPdf(invoice: Invoice): Promise<Blob> {
  return pdf(<InvoicePdf invoice={invoice} />).toBlob()
}
