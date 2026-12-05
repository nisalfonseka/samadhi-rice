import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatLKR } from "@/lib/pricing";
import { paymentState } from "@/lib/order-meta";
import type { ShopIdentity } from "@/lib/services/shop-identity.service";
import { fmtDate } from "@/lib/time";
import { latin, type DocOrder } from "./Invoice";

/*
  Parcel receipt — A5 (half an A4 sheet), black and white, stuck on the bag
  that goes to the courier. Read top-down by a rider at a gate:
  who it's for → how much cash to collect → who sent it → what's inside.
*/

const s = StyleSheet.create({
  page: {
    padding: 22,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: "#000",
    lineHeight: 1.35,
  },
  frame: { flex: 1, borderWidth: 1.5, borderColor: "#000" },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: "#000",
  },
  brand: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 13 },
  orderNo: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 12, letterSpacing: 0.5 },
  small: { fontSize: 8, color: "#333" },
  block: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#000" },
  label: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 7.5, letterSpacing: 1.2, marginBottom: 3 },
  toName: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 16, lineHeight: 1.25 },
  toPhone: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 14, marginTop: 3 },
  toAddr: { fontSize: 11.5, marginTop: 4, lineHeight: 1.35 },
  pay: {
    marginHorizontal: 12,
    marginVertical: 10,
    borderWidth: 2.5,
    borderColor: "#000",
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  payPaid: { borderStyle: "dashed" },
  payLabel: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 14, letterSpacing: 1.5, lineHeight: 1.2 },
  payAmount: { fontFamily: "Helvetica", fontWeight: 700, fontSize: 20, lineHeight: 1.2, marginTop: 4 },
  payNote: { fontSize: 8.5, lineHeight: 1.3, marginTop: 4 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  item: { flexDirection: "row", paddingVertical: 1.5 },
  itemName: { flex: 1 },
  itemQty: { width: 70, textAlign: "right" },
  foot: { paddingHorizontal: 12, paddingVertical: 7, fontSize: 8, textAlign: "center" },
});

function ReceiptPage({ o, shop }: { o: DocOrder; shop: ShopIdentity }) {
  const pay = paymentState(o);
  const packs = o.items.reduce((n, it) => n + it.quantity, 0);
  const kg = o.items.reduce((n, it) => n + it.weightKg * it.quantity, 0);

  return (
    <Page size="A5" style={s.page}>
      <View style={s.frame}>
        {/* header */}
        <View style={s.top}>
          <View>
            <Text style={s.brand}>{shop.name}</Text>
            <Text style={s.small}>{fmtDate(o.createdAt)}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.small}>ORDER NO.</Text>
            <Text style={s.orderNo}>{o.orderNo}</Text>
          </View>
        </View>

        {/* deliver to */}
        <View style={s.block}>
          <Text style={s.label}>DELIVER TO</Text>
          <Text style={s.toName}>{latin(o.customerName)}</Text>
          <Text style={s.toPhone}>{o.phone}</Text>
          <Text style={s.toAddr}>
            {latin(o.addressLine)}
            {"\n"}
            {latin(o.city)}
            {o.district ? `, ${latin(o.district)} District` : ""}
          </Text>
        </View>

        {/* payment — the loudest thing on the label */}
        <View style={pay.kind === "PAID" ? [s.pay, s.payPaid] : s.pay}>
          <Text style={s.payLabel}>{pay.label}</Text>
          {pay.kind === "PAID" ? (
            <>
              <Text style={s.payAmount}>DO NOT COLLECT CASH</Text>
              <Text style={s.payNote}>Paid in full · {formatLKR(o.total)}</Text>
            </>
          ) : (
            <>
              <Text style={s.payAmount}>COLLECT {formatLKR(pay.due)}</Text>
              <Text style={s.payNote}>
                {pay.paid > 0
                  ? `Order total ${formatLKR(o.total)} · already paid ${formatLKR(pay.paid)}`
                  : `Order total ${formatLKR(o.total)}`}
              </Text>
            </>
          )}
        </View>

        {/* contents */}
        <View style={[s.block, { borderTopWidth: 1, borderTopColor: "#000" }]}>
          <View style={s.row}>
            <Text style={s.label}>CONTENTS</Text>
            <Text style={s.label}>
              {packs} {packs === 1 ? "PACK" : "PACKS"} · {kg} KG
            </Text>
          </View>
          {o.items.map((it, i) => (
            <View key={i} style={s.item}>
              <Text style={s.itemName}>{latin(it.name) || "Rice"} — {it.weightKg} kg</Text>
              <Text style={s.itemQty}>x {it.quantity}</Text>
            </View>
          ))}
          {o.notes ? <Text style={{ marginTop: 5, fontSize: 8.5 }}>Note: {latin(o.notes)}</Text> : null}
          {o.tracking ? <Text style={{ marginTop: 3, fontSize: 8.5 }}>Tracking: {o.tracking}</Text> : null}
        </View>

        {/* sender */}
        <View style={[s.block, { borderBottomWidth: 0, flexGrow: 1 }]}>
          <Text style={s.label}>FROM (RETURN IF UNDELIVERED)</Text>
          <Text style={{ fontFamily: "Helvetica", fontWeight: 700 }}>
            {shop.name} — {shop.branchName}
          </Text>
          <Text>{shop.addressLines.join(", ")}</Text>
          <Text>Tel {shop.phones.join(" / ")}</Text>
        </View>

        <Text style={[s.foot, { borderTopWidth: 1, borderTopColor: "#000" }]}>
          Rice · handle with care · keep dry
        </Text>
      </View>
    </Page>
  );
}

export function ReceiptDocument({ orders, shop }: { orders: DocOrder[]; shop: ShopIdentity }) {
  return (
    <Document
      title={orders.length === 1 ? `Receipt ${orders[0].orderNo}` : `Parcel receipts (${orders.length})`}
      author={shop.name}
    >
      {orders.map((o) => (
        <ReceiptPage key={o.orderNo} o={o} shop={shop} />
      ))}
    </Document>
  );
}
