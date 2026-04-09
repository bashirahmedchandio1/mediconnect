import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 12 },
  header: { marginBottom: 30, borderBottom: "1 solid #e5e7eb", paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: "bold", color: "#111827", marginBottom: 5 },
  subtitle: { fontSize: 14, color: "#6b7280" },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", borderBottom: "1 solid #e5e7eb", paddingBottom: 5, marginBottom: 10 },
  row: { flexDirection: "row", marginBottom: 6 },
  label: { width: 140, color: "#6b7280", fontWeight: "bold" },
  value: { flex: 1, color: "#111827" },
  watermark: { position: "absolute", bottom: 20, left: 40, right: 40, textAlign: "center", fontSize: 10, color: "#9ca3af" },
});

export function PatientReportPDF({ patient }: { patient: any }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Patient Summary Report</Text>
          <Text style={styles.subtitle}>MediConnect Admin System</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Demographics</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{patient.name || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{patient.email || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Registration Date</Text>
            <Text style={styles.value}>{new Date(patient.createdAt).toLocaleDateString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Account Status</Text>
            <Text style={styles.value}>{patient.banned ? "Banned" : "Active"}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Platform Usage</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Total Appointments</Text>
            <Text style={styles.value}>{patient.totalAppointments || 0}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Active Prescriptions</Text>
            <Text style={styles.value}>{patient.activePrescriptionsCount || 0}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Health Records</Text>
            <Text style={styles.value}>{patient.healthRecordsCount || 0}</Text>
          </View>
        </View>

        <Text style={styles.watermark}>Generated on {new Date().toLocaleString()} - Confidential Document</Text>
      </Page>
    </Document>
  );
}
