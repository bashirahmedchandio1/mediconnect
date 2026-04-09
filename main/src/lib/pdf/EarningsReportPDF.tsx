import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10 },
  header: { marginBottom: 30, borderBottom: "2 solid #10b981", paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: "bold", color: "#065f46" },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", marginBottom: 10, color: "#065f46" },
  row: { flexDirection: "row", borderBottom: "1 solid #f1f5f9", paddingVertical: 8 },
  cell: { flex: 1 },
  amount: { textAlign: "right", fontWeight: "bold" },
  footer: { position: "absolute", bottom: 40, left: 40, right: 40, textAlign: "center", fontSize: 8, color: "#9ca3af" },
});

export function EarningsReportPDF({ data, doctorName }: { data: any, doctorName: string }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Earnings Statement</Text>
          <Text style={{ color: "#6b7280" }}>Dr. {doctorName} · MediConnect Platform</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5 }}>
            <Text>Total Net Earnings:</Text>
            <Text style={{ fontWeight: "bold" }}>${data.totalEarnings.toLocaleString()}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text>Total Appointments:</Text>
            <Text style={{ fontWeight: "bold" }}>{data.completedAppointments}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", paddingVertical: 5, borderBottom: "1 solid #e2e8f0" }}>
            <Text style={styles.cell}>Date</Text>
            <Text style={[styles.cell, { flex: 2 }]}>Patient</Text>
            <Text style={styles.amount}>Amount</Text>
          </View>
          {data.recentEarnings.map((e: any, i: number) => (
            <View key={i} style={styles.row}>
              <Text style={styles.cell}>{e.completedAt ? new Date(e.completedAt).toLocaleDateString() : "N/A"}</Text>
              <Text style={[styles.cell, { flex: 2 }]}>{e.patientName || "Patient"}</Text>
              <Text style={styles.amount}>${e.amount}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          Generated on {new Date().toLocaleString()} · This is an automated statement for your records.
        </Text>
      </Page>
    </Document>
  );
}
