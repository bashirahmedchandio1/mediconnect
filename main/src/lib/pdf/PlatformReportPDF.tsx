import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page:         { padding: 40, fontFamily: "Helvetica", fontSize: 12 },
  header:       { marginBottom: 30, borderBottom: "1 solid #e5e7eb", paddingBottom: 10 },
  title:        { fontSize: 24, fontWeight: "bold", color: "#111827", marginBottom: 5 },
  subtitle:     { fontSize: 14, color: "#6b7280" },
  section:      { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", borderBottom: "1 solid #e5e7eb", paddingBottom: 5, marginBottom: 10 },
  kpiGrid:      { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard:      { width: "30%", backgroundColor: "#f9fafb", borderRadius: 6, padding: 12, marginBottom: 10 },
  kpiLabel:     { fontSize: 10, color: "#6b7280", marginBottom: 4 },
  kpiValue:     { fontSize: 20, fontWeight: "bold", color: "#111827" },
  row:          { flexDirection: "row", marginBottom: 6 },
  label:        { width: 160, color: "#6b7280", fontWeight: "bold" },
  value:        { flex: 1, color: "#111827" },
  watermark:    { position: "absolute", bottom: 20, left: 40, right: 40, textAlign: "center", fontSize: 10, color: "#9ca3af" },
});

interface PlatformReportData {
  patients:      number;
  doctors:       number;
  appointments:  number;
  consultations: number;
  totalRevenue:  number;
  period:        string;
}

export function PlatformReportPDF({ data }: { data: PlatformReportData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Platform Summary Report</Text>
          <Text style={styles.subtitle}>Period: {data.period}</Text>
        </View>

        {/* KPI section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Performance Indicators</Text>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Patients</Text>
              <Text style={styles.kpiValue}>{data.patients.toLocaleString()}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Doctors</Text>
              <Text style={styles.kpiValue}>{data.doctors.toLocaleString()}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Appointments</Text>
              <Text style={styles.kpiValue}>{data.appointments.toLocaleString()}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Consultations</Text>
              <Text style={styles.kpiValue}>{data.consultations.toLocaleString()}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Revenue</Text>
              <Text style={styles.kpiValue}>${data.totalRevenue.toLocaleString()}</Text>
            </View>
          </View>
        </View>

        {/* Summary table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary Breakdown</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Reporting Period</Text>
            <Text style={styles.value}>{data.period}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Registered Patients</Text>
            <Text style={styles.value}>{data.patients.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Active Doctors</Text>
            <Text style={styles.value}>{data.doctors.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Appointments</Text>
            <Text style={styles.value}>{data.appointments.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Consultations</Text>
            <Text style={styles.value}>{data.consultations.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Platform Revenue</Text>
            <Text style={styles.value}>${data.totalRevenue.toLocaleString()}</Text>
          </View>
        </View>

        <Text style={styles.watermark}>
          Generated on {new Date().toLocaleString()} - MediConnect Admin System
        </Text>
      </Page>
    </Document>
  );
}
