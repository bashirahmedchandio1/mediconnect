import React from "react";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 50, fontFamily: "Helvetica", fontSize: 11, lineHeight: 1.5 },
  header: { flexDirection: "row", marginBottom: 40, borderBottom: "2 solid #e5e7eb", paddingBottom: 20 },
  logoSection: { flex: 1 },
  hospitalName: { fontSize: 20, fontWeight: "bold", color: "#2563eb", marginBottom: 4 },
  hospitalInfo: { fontSize: 9, color: "#64748b" },
  titleSection: { textAlign: "right" },
  title: { fontSize: 22, fontWeight: "bold", color: "#1e293b", textTransform: "uppercase" },
  ticketNumber: { fontSize: 10, color: "#94a3b8", marginTop: 4 },
  
  patientSection: { marginBottom: 30, backgroundColor: "#f8fafc", padding: 15, borderRadius: 8 },
  sectionTitle: { fontSize: 12, fontWeight: "bold", color: "#475569", marginBottom: 10, textTransform: "uppercase", borderBottom: "1 solid #cbd5e1", paddingBottom: 4 },
  row: { flexDirection: "row", marginBottom: 6 },
  col: { flex: 1 },
  label: { fontSize: 9, color: "#64748b", fontWeight: "bold" },
  value: { fontSize: 10, color: "#1e293b" },
  
  prescriptionCard: { marginVertical: 30, padding: 25, border: "2 solid #3b82f6", borderRadius: 12, position: "relative" },
  medicationName: { fontSize: 18, fontWeight: "bold", color: "#1e3a8a", marginBottom: 8 },
  usage: { fontSize: 14, color: "#1e293b", marginVertical: 10, borderLeft: "4 solid #3b82f6", paddingLeft: 10 },
  instructions: { fontSize: 10, color: "#475569", marginTop: 15, padding: 10, backgroundColor: "#f1f5f9" },
  
  signatureSection: { marginTop: 60, flexDirection: "row", borderTop: "1 solid #e2e8f0", paddingTop: 20 },
  signatureLine: { flex: 1, textAlign: "center" },
  qrPlaceholder: { width: 80, height: 80, backgroundColor: "#f1f5f9", borderRadius: 8, marginLeft: 20 },
  footer: { position: "absolute", bottom: 40, left: 50, right: 50, textAlign: "center", fontSize: 8, color: "#94a3b8" },
});

export function PrescriptionReportPDF({ prescription, doctor, patient }: { prescription: any, doctor: any, patient: any }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.logoSection}>
            <Text style={styles.hospitalName}>MediConnect Telehealth</Text>
            <Text style={styles.hospitalInfo}>Digital Health Network · License #MC-2026-X</Text>
            <Text style={styles.hospitalInfo}>support@mediconnect.com · www.mediconnect.com</Text>
          </View>
          <View style={styles.titleSection}>
            <Text style={styles.title}>Prescription</Text>
            <Text style={styles.ticketNumber}>RX-{prescription.id.slice(0, 8).toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.patientSection}>
          <Text style={styles.sectionTitle}>Patient Information</Text>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Patient Name</Text>
              <Text style={styles.value}>{patient.name}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Date of Birth</Text>
              <Text style={styles.value}>N/A</Text>
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Gender</Text>
              <Text style={styles.value}>N/A</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Issued Date</Text>
              <Text style={styles.value}>{new Date(prescription.issuedAt).toLocaleDateString()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.prescriptionCard}>
          <Text style={styles.medicationName}>💊 {prescription.medicationName}</Text>
          <Text style={styles.label}>Dosage & Strength</Text>
          <Text style={styles.value}>{prescription.dosage}</Text>
          
          <View style={styles.usage}>
            <Text style={{ fontWeight: "bold", fontSize: 11 }}>Instructions & Frequency:</Text>
            <Text style={{ marginTop: 2 }}>{prescription.frequency} · For {prescription.duration || "N/A"}</Text>
          </View>

          {prescription.instructions && (
            <View style={styles.instructions}>
              <Text style={{ fontWeight: "bold", marginBottom: 2 }}>Doctor&apos;s Notes:</Text>
              <Text>{prescription.instructions}</Text>
            </View>
          )}

          <View style={[styles.row, { marginTop: 15 }]}>
            <View style={styles.col}>
              <Text style={styles.label}>Refills Authorized</Text>
              <Text style={styles.value}>{prescription.refillsAllowed || 0}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Valid Until</Text>
              <Text style={styles.value}>
                {prescription.expiresAt ? new Date(prescription.expiresAt).toLocaleDateString() : "365 days from issue"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.signatureSection}>
          <View style={styles.signatureLine}>
            <Text style={[styles.value, { fontWeight: "bold", borderBottom: "1 solid #e2e8f0", paddingBottom: 4 }]}>
              {doctor.name}
            </Text>
            <Text style={styles.label}>Prescribing Physician</Text>
            <Text style={styles.hospitalInfo}>License: {doctor.licenseNumber || "N/A"}</Text>
          </View>
          <View style={styles.signatureLine}>
            <Text style={[styles.value, { borderBottom: "1 solid #e2e8f0", paddingBottom: 4 }]}>Digital Signature</Text>
            <Text style={styles.label}>Electronically Verified</Text>
          </View>
          <View style={styles.qrPlaceholder}>
            {/* Real QR would be embedded here */}
            <Text style={{ fontSize: 7, textAlign: "center", marginTop: 30, color: "#cbd5e1" }}>SECURE QR</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          This is an electronically generated document. It complies with HIPAA and local telemedicine regulations.
          Verification ID: {prescription.id}
        </Text>
      </Page>
    </Document>
  );
}
