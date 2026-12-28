import { Document, Font, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { KIND_NAMES, TIER_NAMES } from '../../components/labels'
import { formatEur } from '../../domain/money'
import { formatDate } from '../../domain/time'
import type { Invoice } from '../../domain/types'
import regular from '../../fonts/pdf/inter-400.ttf'
import semiBold from '../../fonts/pdf/inter-600.ttf'
import { bookedPeriod, issueDate } from './invoiceText'

Font.register({
  family: 'Inter',
  fonts: [
    { src: regular, fontWeight: 400 },
    { src: semiBold, fontWeight: 600 },
  ],
})
// Names must not be split with hyphens.
Font.registerHyphenationCallback((word) => [word])

/** The colors of src/styles/theme.css, which a PDF cannot read. */
const COLOR = {
  onSurface: '#0f172a',
  body: '#334155',
  muted: '#64748b',
  outline: '#e2e8f0',
  base: '#f8fafc',
  subtle: '#f1f5f9',
}

// A larger text needs its own lineHeight, or it takes over the height of the small one.
const styles = StyleSheet.create({
  page: {
    padding: 48,
    gap: 18,
    color: COLOR.onSurface,
    fontFamily: 'Inter',
    fontSize: 10,
    lineHeight: 1.4,
    fontFeatureSettings: ['tnum'],
  },
  title: {
    paddingBottom: 10,
    borderBottom: `1 solid ${COLOR.outline}`,
    fontSize: 18,
    fontWeight: 600,
    lineHeight: 1.4,
  },
  columns: { flexDirection: 'row', gap: 16 },
  column: { flex: 1 },
  box: {
    padding: 10,
    border: `1 solid ${COLOR.outline}`,
    borderRadius: 4,
    backgroundColor: COLOR.base,
  },
  strong: { fontWeight: 600 },
  muted: { color: COLOR.muted },
  row: { flexDirection: 'row', paddingVertical: 7, borderBottom: `1 solid ${COLOR.outline}` },
  tier: { flex: 1 },
  quantity: { width: 50, textAlign: 'right' },
  amount: { width: 110, textAlign: 'right' },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTop: `1 solid ${COLOR.outline}`,
    fontWeight: 600,
  },
  totalAmount: { fontSize: 18, lineHeight: 1.4 },
  note: {
    padding: 10,
    border: `1 solid ${COLOR.outline}`,
    borderRadius: 4,
    backgroundColor: COLOR.subtle,
    color: COLOR.body,
  },
})

/** The invoice on one A4 page, laid out like the document on screen. */
export function InvoicePdf({ invoice }: { invoice: Invoice }) {
  const { number, kind, companyName, customerName, jobName, lines, totalCents } = invoice
  const { assetNumber, assetName, assetType, reservationNumber } = invoice
  return (
    <Document title={number} author={companyName} language="en">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{number}</Text>

        <View style={styles.columns}>
          <View style={styles.column}>
            <Text style={styles.muted}>Issued By</Text>
            <Text style={styles.strong}>{companyName}</Text>
            <Text style={styles.muted}>Issue Date: {formatDate(issueDate(invoice))}</Text>
          </View>
          <View style={styles.column}>
            <Text style={styles.muted}>Billed To ({KIND_NAMES[kind]})</Text>
            <Text style={styles.strong}>{customerName}</Text>
            <Text style={styles.muted}>Job: {jobName}</Text>
          </View>
        </View>

        <View style={styles.box}>
          <Text style={styles.strong}>
            Asset: {assetNumber} · {assetName}
          </Text>
          <Text style={styles.muted}>Type: {assetType}</Text>
          <Text style={styles.muted}>
            Reservation {reservationNumber} · {bookedPeriod(invoice)}
          </Text>
        </View>

        <View>
          <View style={[styles.row, styles.strong, styles.muted]}>
            <Text style={styles.tier}>Rate Tier</Text>
            <Text style={styles.quantity}>Qty</Text>
            <Text style={styles.amount}>Unit Rate</Text>
            <Text style={styles.amount}>Line Total</Text>
          </View>
          {lines.map((line) => (
            <View key={line.unit} style={styles.row}>
              <Text style={styles.tier}>{TIER_NAMES[line.unit]}</Text>
              <Text style={styles.quantity}>{line.quantity}</Text>
              <Text style={styles.amount}>{formatEur(line.rateCents)}</Text>
              <Text style={styles.amount}>{formatEur(line.totalCents)}</Text>
            </View>
          ))}
          <View style={styles.total}>
            <Text>Total Amount (EUR)</Text>
            <Text style={styles.totalAmount}>{formatEur(totalCents)}</Text>
          </View>
        </View>

        {kind === 'external' && (
          <Text style={styles.note}>
            Not a tax document. Operational equipment billing statement in EUR (no VAT/tax lines).
          </Text>
        )}
      </Page>
    </Document>
  )
}
