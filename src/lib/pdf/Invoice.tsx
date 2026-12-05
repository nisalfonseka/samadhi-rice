import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatLKR } from "@/lib/pricing";
import { paymentMethodLabel, paymentState } from "@/lib/order-meta";
import type { BoardOrder } from "@/lib/services/admin.service";
import type { ShopIdentity } from "@/lib/services/shop-identity.service";
import { fmtDate, fmtDateTime } from "@/lib/time";

/*
  Invoice — A4, black on white, Helvetica. Deliberately plain: it has to read
  clearly when photocopied, faxed or printed on a cheap laser printer.
*/

export type DocOrder = Pick<
  BoardOrder,
  | "orderNo"
  | "createdAt"
  | "status"
  | "paymentMethod"
  | "paymentStatus"
  | "customerName"
  | "email"
  | "phone"
  | "addressLine"
  | "city"
  | "district"
  | "notes"
  | "subtotal"
  | "deliveryFee"
  | "discount"
  | "total"
  | "amountPaid"
  | "tracking"
> & { items: { name: string; weightKg: number; quantity: number; unitPrice: number }[] };

/** Built-in PDF fonts are Latin-only — drop Sinhala etc. so nothing renders as boxes. */
export const latin = (s: string) =>
  s.replace(/[^\u0000-ɏ–—‘’“”]/g, "").replace(/\s{2,}/g, " ").trim();

const INK = "#000000";
const MUTED = "#555555";
const RULE = "#000000";
const HAIR = "#cccccc";

const s = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 72,
    paddingHorizontal: 48,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: INK,
    lineHeight: 1.45,
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 18, letterSpacing: 0.2, lineHeight: 1.1 },
  brandSub: { marginTop: 3, fontSize: 9, color: MUTED },
  title: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 22, textAlign: "right", letterSpacing: 2, lineHeight: 1.1, marginBottom: 6 },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 2 },
  metaK: { width: 70, textAlign: "right", color: MUTED, marginRight: 8 },
  metaV: { width: 110, textAlign: "right", fontFamily: "Helvetica", fontWeight: 700 },
  rule: { height: 1, backgroundColor: RULE, marginVertical: 20 },
  cols: { flexDirection: "row", gap: 24 },
  col: { flex: 1 },
  label: { fontSize: 8, fontFamily: "Helvetica", fontWeight: 700, letterSpacing: 1, color: MUTED, marginBottom: 4 },
  strong: { fontFamily: "Helvetica", fontWeight: 700 },
  table: { marginTop: 24 },
  th: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: RULE,
    paddingBottom: 5,
    fontSize: 8,
    fontFamily: "Helvetica", fontWeight: 700,
    letterSpacing: 0.8,
    color: MUTED,
  },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: HAIR, paddingVertical: 7 },
  cItem: { flex: 1 },
  cPack: { width: 60, textAlign: "right" },
  cQty: { width: 40, textAlign: "right" },
  cUnit: { width: 80, textAlign: "right" },
  cAmt: { width: 85, textAlign: "right" },
  totals: { marginTop: 14, marginLeft: "auto", width: 230 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2.5 },
  tGrand: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: RULE,
    marginTop: 4,
    paddingTop: 6,
    fontFamily: "Helvetica", fontWeight: 700,
    fontSize: 12,
  },
  payBox: {
    marginTop: 28,
    borderWidth: 1,
    borderColor: RULE,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  payLabel: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 11, letterSpacing: 1 },
  note: { marginTop: 18, fontSize: 9, color: MUTED },
  footer: {
    position: "absolute",
    left: 48,
    right: 48,
    bottom: 32,
    borderTopWidth: 0.5,
    borderTopColor: HAIR,
    paddingTop: 8,
    fontSize: 8.5,
    color: MUTED,
    textAlign: "center",
  },
});

function InvoicePage({ o, shop }: { o: DocOrder; shop: ShopIdentity }) {
  const pay = paymentState(o);
  return (
    <Page size="A4" style={s.page}>
      {/* header */}
      <View style={s.head}>
        <View>
          <Text style={s.brand}>{shop.name}</Text>
          <Text style={s.brandSub}>{shop.website}</Text>
        </View>
        <View>
          <Text style={s.title}>INVOICE</Text>
          <View style={s.metaRow}>
            <Text style={s.metaK}>Invoice no.</Text>
            <Text style={s.metaV}>{o.orderNo}</Text>
          </View>
          <View style={s.metaRow}>
            <Text style={s.metaK}>Date</Text>
            <Text style={s.metaV}>{fmtDate(o.createdAt)}</Text>
          </View>
          <View style={s.metaRow}>
            <Text style={s.metaK}>Payment</Text>
            <Text style={s.metaV}>{paymentMethodLabel(o.paymentMethod)}</Text>
          </View>
        </View>
      </View>

      <View style={s.rule} />

      {/* parties */}
      <View style={s.cols}>
        <View style={s.col}>
          <Text style={s.label}>FROM</Text>
          <Text style={s.strong}>{shop.name} — {shop.branchName}</Text>
          {shop.addressLines.map((l) => (
            <Text key={l}>{l}</Text>
          ))}
          <Text>{shop.phones.join("  /  ")}</Text>
          <Text>{shop.email}</Text>
        </View>
        <View style={s.col}>
          <Text style={s.label}>BILL TO / DELIVER TO</Text>
          <Text style={s.strong}>{latin(o.customerName)}</Text>
          <Text>{latin(o.addressLine)}</Text>
          <Text>
            {latin(o.city)}
            {o.district ? `, ${latin(o.district)}` : ""}
          </Text>
          <Text>{o.phone}</Text>
          {o.email ? <Text>{o.email}</Text> : null}
        </View>
      </View>

      {/* items */}
      <View style={s.table}>
        <View style={s.th}>
          <Text style={s.cItem}>ITEM</Text>
          <Text style={s.cPack}>PACK</Text>
          <Text style={s.cQty}>QTY</Text>
          <Text style={s.cUnit}>UNIT PRICE</Text>
          <Text style={s.cAmt}>AMOUNT</Text>
        </View>
        {o.items.map((it, i) => (
          <View key={i} style={s.tr} wrap={false}>
            <Text style={s.cItem}>{latin(it.name) || "Rice"}</Text>
            <Text style={s.cPack}>{it.weightKg} kg</Text>
            <Text style={s.cQty}>{it.quantity}</Text>
            <Text style={s.cUnit}>{formatLKR(it.unitPrice)}</Text>
            <Text style={s.cAmt}>{formatLKR(it.unitPrice * it.quantity)}</Text>
          </View>
        ))}
      </View>

      {/* totals */}
      <View style={s.totals}>
        <View style={s.tRow}>
          <Text>Subtotal</Text>
          <Text>{formatLKR(o.subtotal)}</Text>
        </View>
        {o.discount > 0 && (
          <View style={s.tRow}>
            <Text>Card payment discount (5%)</Text>
            <Text>- {formatLKR(o.discount)}</Text>
          </View>
        )}
        <View style={s.tRow}>
          <Text>Delivery</Text>
          <Text>{o.deliveryFee === 0 ? "Free" : formatLKR(o.deliveryFee)}</Text>
        </View>
        <View style={s.tGrand}>
          <Text>Total</Text>
          <Text>{formatLKR(o.total)}</Text>
        </View>
        {pay.paid > 0 && (
          <View style={s.tRow}>
            <Text>Paid</Text>
            <Text>- {formatLKR(pay.paid)}</Text>
          </View>
        )}
        <View style={[s.tRow, s.strong]}>
          <Text>Balance due</Text>
          <Text>{formatLKR(pay.due)}</Text>
        </View>
      </View>

      {/* payment status */}
      <View style={s.payBox} wrap={false}>
        <Text style={s.payLabel}>{pay.label}</Text>
        <Text>{pay.due > 0 ? `Amount due: ${formatLKR(pay.due)}` : "Nothing due"}</Text>
      </View>

      {o.notes ? <Text style={s.note}>Customer note: {latin(o.notes)}</Text> : null}
      <Text style={s.note}>Issued {fmtDateTime(o.createdAt)}. Thank you for buying from {shop.name}.</Text>

      {/* footer */}
      <View style={s.footer} fixed>
        <Text>
          {shop.name} · {shop.branchName}, {shop.addressLines.join(", ")}
        </Text>
        <Text>
          Tel {shop.phones.join(" / ")} · {shop.email} · {shop.website}
        </Text>
      </View>
    </Page>
  );
}

export function InvoiceDocument({ orders, shop }: { orders: DocOrder[]; shop: ShopIdentity }) {
  return (
    <Document
      title={orders.length === 1 ? `Invoice ${orders[0].orderNo}` : `Invoices (${orders.length})`}
      author={shop.name}
    >
      {orders.map((o) => (
        <InvoicePage key={o.orderNo} o={o} shop={shop} />
      ))}
    </Document>
  );
}
