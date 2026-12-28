import { useState } from 'react'
import type { Invoice } from '../../domain/types'
import { saveFile } from './saveFile'

interface PdfDownload {
  download: () => void
  isBusy: boolean
  hasFailed: boolean
}

export function usePdfDownload(invoice: Invoice): PdfDownload {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')

  const download = async () => {
    setState('busy')
    try {
      // The library that writes PDFs is large, so it is loaded with the first download.
      const { renderPdf } = await import('./renderPdf')
      saveFile(await renderPdf(invoice), `${invoice.number}.pdf`)
      setState('idle')
    } catch (error) {
      console.error(error)
      setState('failed')
    }
  }

  return {
    download: () => void download(),
    isBusy: state === 'busy',
    hasFailed: state === 'failed',
  }
}
