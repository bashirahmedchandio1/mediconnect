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
  label: { width: 120, color: "#6b7280", fontWeight: "bold" },
  value: { flex: 1, color: "#111827" },
  watermark: { position: "absolute", bottom: 20, left: 40, right: 40, textAlign: "center", fontSize: 10, color: "#9ca3af" },
});

export function DoctorReportPDF({ profile }: { profile: any }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Doctor Profile Report</Text>
          <Text style={styles.subtitle}>MediConnect Admin System</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{profile.name || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{profile.email || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Joined Date</Text>
            <Text style={styles.value}>{new Date(profile.createdAt).toLocaleDateString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={styles.value}>{profile.banned ? "Suspended" : "Active"}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Professional Details</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Specialty</Text>
            <Text style={styles.value}>{profile.specialty || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>License Number</Text>
            <Text style={styles.value}>{profile.licenseNumber || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Experience</Text>
            <Text style={styles.value}>{profile.yearsExperience || 0} years</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Verification</Text>
            <Text style={styles.value}>{profile.verificationStatus}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Summary</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Patient Reviews</Text>
            <Text style={styles.value}>{profile.reviewCount || 0}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Average Rating</Text>
            <Text style={styles.value}>{parseFloat(profile.rating || "0").toFixed(1)} / 5.0</Text>
          </View>
        </View>

        <Text style={styles.watermark}>Generated on {new Date().toLocaleString()} - Confidential Document</Text>
      </Page>
    </Document>
  );
}
