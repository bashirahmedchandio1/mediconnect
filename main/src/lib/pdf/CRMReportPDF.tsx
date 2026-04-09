import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10 },
  header: { marginBottom: 30, borderBottom: "2 solid #3b82f6", paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: "bold", color: "#1e3a8a", marginBottom: 5 },
  subtitle: { fontSize: 12, color: "#64748b" },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", color: "#1e3a8a", borderBottom: "1 solid #e2e8f0", paddingBottom: 5, marginBottom: 10 },
  table: { width: "100%", borderStyle: "solid", borderWidth: 0, borderCollapse: "collapse" },
  tableHeader: { flexDirection: "row", backgroundColor: "#f8fafc", borderBottom: "1 solid #e2e8f0", color: "#64748b", fontWeight: "bold" },
  tableRow: { flexDirection: "row", borderBottom: "1 solid #f1f5f9", paddingVertical: 8 },
  tableCell: { flex: 1, paddingHorizontal: 5 },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontSize: 8, fontWeight: "bold" },
  watermark: { position: "absolute", bottom: 20, left: 40, right: 40, textAlign: "center", fontSize: 9, color: "#cbd5e1" },
});

export function CRMReportPDF({ leads }: { leads: any[] }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>CRM Leads Report</Text>
          <Text style={styles.subtitle}>MediConnect Platform Intelligence</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pipeline Overview</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableCell, { flex: 2 }]}>Lead Name / Company</Text>
              <Text style={styles.tableCell}>Source</Text>
              <Text style={styles.tableCell}>Status</Text>
              <Text style={styles.tableCell}>Created At</Text>
            </View>
            {leads.map((lead, i) => (
              <View key={i} style={styles.tableRow}>
                <View style={[styles.tableCell, { flex: 2 }]}>
                  <Text style={{ fontWeight: "bold" }}>{lead.company || lead.name}</Text>
                  <Text style={{ fontSize: 8, color: "#64748b" }}>{lead.email}</Text>
                </View>
                <Text style={styles.tableCell}>{lead.source}</Text>
                <View style={styles.tableCell}>
                  <Text style={styles.statusBadge}>{lead.status.toUpperCase()}</Text>
                </View>
                <Text style={styles.tableCell}>{new Date(lead.createdAt).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.watermark}>
          Generated on {new Date().toLocaleString()} · Internal Use Only · MediConnect CRM
        </Text>
      </Page>
    </Document>
  );
}
