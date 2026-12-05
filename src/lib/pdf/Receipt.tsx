import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatLKR } from "@/lib/pricing";
import { paymentState } from "@/lib/order-meta";
import type { ShopIdentity } from "@/lib/services/shop-identity.service";
import { fmtDate } from "@/lib/time";
import { latin, type DocOrder } from "./Invoice";

/*
  Parcel receipt — printed on a normal A4 sheet, but everything sits in the
  top half (148.5mm) so the sheet can be cut along the dashed line and the
  label stuck on the bag. Black and white only.

  Read by a rider at a gate, left to right / top to bottom:
  who it's for → how much cash to collect → what's inside → where to return it.
*/

const A4_HALF = 421; // pt — half of A4's 842pt height
const MAX_ITEMS = 6;

const bold = { fontFamily: "Helvetica", fontWeight: 700 } as const;

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 9.5, color: "#000", lineHeight: 1.3 },

  half: { height: A4_HALF, paddingTop: 26, paddingHorizontal: 30, paddingBottom: 16 },
  frame: { flex: 1, borderWidth: 1.5, borderColor: "#000" },

  /* header */
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: "#000",
  },
  brand: { ...bold, fontSize: 13 },
  docType: { fontSize: 7.5, letterSpacing: 1.6, marginTop: 1 },
  orderLabel: { fontSize: 7.5, letterSpacing: 1.2, textAlign: "right" },
  orderNo: { ...bold, fontSize: 13, letterSpacing: 0.5, textAlign: "right" },

  /* rows + cells */
  row: { flexDirection: "row" },
  rowRule: { borderBottomWidth: 1, borderBottomColor: "#000" },
  cell: { paddingHorizontal: 14, paddingVertical: 10 },
  cellLeft: { flex: 1.45, borderRightWidth: 1, borderRightColor: "#000" },
  cellRight: { flex: 1 },
  label: { ...bold, fontSize: 7, letterSpacing: 1.4, marginBottom: 4 },

  /* deliver to */
  toName: { ...bold, fontSize: 17, lineHeight: 1.2 },
  toPhone: { ...bold, fontSize: 14, marginTop: 3 },
  toAddr: { fontSize: 11, marginTop: 5, lineHeight: 1.35 },

  /* payment */
  pay: {
    flex: 1,
    borderWidth: 2.5,
    borderColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  payPaid: { borderStyle: "dashed" },
  payLabel: { ...bold, fontSize: 11.5, letterSpacing: 1.4, lineHeight: 1.2, textAlign: "center" },
  payVerb: { ...bold, fontSize: 10, letterSpacing: 1.2, marginTop: 8, textAlign: "center" },
  payAmount: { ...bold, fontSize: 24, lineHeight: 1.15, marginTop: 2, textAlign: "center" },
  payNote: { fontSize: 8, lineHeight: 1.3, marginTop: 5, textAlign: "center" },

  /* contents */
  item: { flexDirection: "row", paddingVertical: 1 },
  itemName: { flex: 1 },
  itemQty: { width: 40, textAlign: "right", ...bold },
  meta: { fontSize: 8.5, marginTop: 4 },

  foot: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: "#000",
    fontSize: 7.5,
  },

  /* cut line at the middle of the sheet */
  cut: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  cutRule: { flex: 1, borderTopWidth: 0.75, borderTopColor: "#000", borderStyle: "dashed" },
  cutText: { fontSize: 6.5, letterSpacing: 1.2, color: "#555", marginHorizontal: 8 },
});

function ReceiptPage({ o, shop }: { o: DocOrder; shop: ShopIdentity }) {
  const pay = paymentState(o);
  const packs = o.items.reduce((n, it) => n + it.quantity, 0);
  const kg = o.items.reduce((n, it) => n + it.weightKg * it.quantity, 0);
  const shown = o.items.slice(0, MAX_ITEMS);
  const hidden = o.items.length - shown.length;
  const place = [latin(o.city), o.district ? `${latin(o.district)} District` : ""]
    .filter(Boolean)
    .join(", ");

  return (
    <Page size="A4" style={s.page}>
      <View style={s.half}>
        <View style={s.frame}>
          {/* header */}
          <View style={s.top}>
            <View>
              <Text style={s.brand}>{shop.name}</Text>
              <Text style={s.docType}>PARCEL RECEIPT · {fmtDate(o.createdAt)}</Text>
            </View>
            <View>
              <Text style={s.orderLabel}>ORDER NO.</Text>
              <Text style={s.orderNo}>{o.orderNo}</Text>
            </View>
          </View>

          {/* deliver to | payment */}
          <View style={[s.row, s.rowRule, { flexGrow: 1 }]}>
            <View style={[s.cell, s.cellLeft]}>
              <Text style={s.label}>DELIVER TO</Text>
              <Text style={[s.toName, { maxLines: 2, textOverflow: "ellipsis" }]}>{latin(o.customerName)}</Text>
              <Text style={s.toPhone}>{o.phone}</Text>
              <Text style={[s.toAddr, { maxLines: 3, textOverflow: "ellipsis" }]}>{latin(o.addressLine)}</Text>
              {place ? <Text style={[s.toAddr, { marginTop: 1, ...bold }]}>{place}</Text> : null}
            </View>

            <View style={[s.cell, s.cellRight]}>
              <View style={pay.kind === "PAID" ? [s.pay, s.payPaid] : s.pay}>
                <Text style={s.payLabel}>{pay.label}</Text>
                {pay.kind === "PAID" ? (
                  <>
                    <Text style={s.payVerb}>DO NOT COLLECT CASH</Text>
                    <Text style={s.payNote}>Paid in full · {formatLKR(o.total)}</Text>
                  </>
                ) : (
                  <>
                    <Text style={s.payVerb}>COLLECT</Text>
                    <Text style={s.payAmount}>{formatLKR(pay.due)}</Text>
                    <Text style={s.payNote}>
                      {pay.paid > 0
                        ? `Total ${formatLKR(o.total)} · paid ${formatLKR(pay.paid)}`
                        : `Order total ${formatLKR(o.total)}`}
                    </Text>
                  </>
                )}
              </View>
            </View>
          </View>

          {/* contents | from */}
          <View style={s.row}>
            <View style={[s.cell, s.cellLeft]}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={s.label}>CONTENTS</Text>
                <Text style={s.label}>
                  {packs} {packs === 1 ? "PACK" : "PACKS"} · {kg} KG
                </Text>
              </View>
              {shown.map((it, i) => (
                <View key={i} style={s.item}>
                  <Text style={s.itemName}>
                    {latin(it.name) || "Rice"} — {it.weightKg} kg
                  </Text>
                  <Text style={s.itemQty}>x {it.quantity}</Text>
                </View>
              ))}
              {hidden > 0 ? <Text style={s.meta}>+ {hidden} more item{hidden === 1 ? "" : "s"}</Text> : null}
              {o.notes ? <Text style={[s.meta, { maxLines: 2, textOverflow: "ellipsis" }]}>Note: {latin(o.notes)}</Text> : null}
              {o.tracking ? <Text style={s.meta}>Tracking: {o.tracking}</Text> : null}
            </View>

            <View style={[s.cell, s.cellRight]}>
              <Text style={s.label}>FROM · RETURN IF UNDELIVERED</Text>
              <Text style={bold}>{shop.name}</Text>
              <Text>{shop.branchName}</Text>
              {shop.addressLines.map((l) => (
                <Text key={l}>{l}</Text>
              ))}
              <Text style={{ marginTop: 3 }}>Tel {shop.phones.join(" / ")}</Text>
            </View>
          </View>

          <View style={s.foot}>
            <Text>Rice · handle with care · keep dry</Text>
            <Text>{shop.website}</Text>
          </View>
        </View>
      </View>

      {/* cut here — sits exactly on the half-way line */}
      <View style={s.cut}>
        <View style={s.cutRule} />
        <Text style={s.cutText}>CUT HERE</Text>
        <View style={s.cutRule} />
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
