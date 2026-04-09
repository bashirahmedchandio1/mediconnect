import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page:         { padding: 40, fontFamily: "Helvetica", fontSize: 12 },
  header:       { marginBottom: 30, borderBottom: "1 solid #e5e7eb", paddingBottom: 10 },
  title:        { fontSize: 24, fontWeight: "bold", color: "#111827", marginBottom: 5 },
  subtitle:     { fontSize: 14, color: "#6b7280" },
  section:      { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", borderBottom: "1 solid #e5e7eb", paddingBottom: 5, marginBottom: 10 },
  row:          { flexDirection: "row", marginBottom: 6 },
  label:        { width: 140, color: "#6b7280", fontWeight: "bold" },
  value:        { flex: 1, color: "#111827" },
  description:  { fontSize: 11, color: "#374151", lineHeight: 1.6, backgroundColor: "#f9fafb", padding: 10, borderRadius: 4 },
  msgBlock:     { marginBottom: 12, borderBottom: "1 solid #f3f4f6", paddingBottom: 10 },
  msgMeta:      { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  msgAuthor:    { fontSize: 10, fontWeight: "bold", color: "#374151" },
  msgDate:      { fontSize: 10, color: "#9ca3af" },
  msgContent:   { fontSize: 11, color: "#374151", lineHeight: 1.5 },
  resolutionBox: { backgroundColor: "#f0fdf4", padding: 10, borderRadius: 4, borderLeft: "3 solid #22c55e" },
  resolutionText: { fontSize: 11, color: "#166534", lineHeight: 1.6 },
  noMessages:   { fontSize: 11, color: "#9ca3af", fontStyle: "italic" },
  watermark:    { position: "absolute", bottom: 20, left: 40, right: 40, textAlign: "center", fontSize: 10, color: "#9ca3af" },
});

const categoryLabels: Record<string, string> = {
  complaint: "Complaint",
  report:    "Report",
  billing:   "Billing",
  technical: "Technical",
  other:     "Other",
};

const priorityLabels: Record<string, string> = {
  low:    "Low",
  medium: "Medium",
  high:   "High",
  urgent: "Urgent",
};

const statusLabels: Record<string, string> = {
  open:        "Open",
  in_progress: "In Progress",
  resolved:    "Resolved",
  closed:      "Closed",
};

export function TicketReportPDF({
  ticket,
  messages,
}: {
  ticket: any;
  messages: any[];
}) {
  const visibleMessages = messages.filter((m) => !m.isInternal);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Support Ticket Report</Text>
          <Text style={styles.subtitle}>
            {ticket.ticketNumber ?? "N/A"} — MediConnect Support System
          </Text>
        </View>

        {/* Ticket details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ticket Details</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Ticket Number</Text>
            <Text style={styles.value}>{ticket.ticketNumber ?? "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Subject</Text>
            <Text style={styles.value}>{ticket.subject ?? "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Category</Text>
            <Text style={styles.value}>
              {categoryLabels[ticket.category] ?? ticket.category ?? "N/A"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Priority</Text>
            <Text style={styles.value}>
              {priorityLabels[ticket.priority] ?? ticket.priority ?? "N/A"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={styles.value}>
              {statusLabels[ticket.status] ?? ticket.status ?? "N/A"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Submitted By</Text>
            <Text style={styles.value}>
              {ticket.submittedByName ?? ticket.submittedBy ?? "N/A"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Assigned To</Text>
            <Text style={styles.value}>
              {ticket.assignedToName ?? ticket.assignedTo ?? "Unassigned"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Created Date</Text>
            <Text style={styles.value}>
              {ticket.createdAt
                ? new Date(ticket.createdAt).toLocaleString()
                : "N/A"}
            </Text>
          </View>
          {ticket.resolvedAt && (
            <View style={styles.row}>
              <Text style={styles.label}>Resolved Date</Text>
              <Text style={styles.value}>
                {new Date(ticket.resolvedAt).toLocaleString()}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>
            {ticket.description ?? "No description provided."}
          </Text>
        </View>

        {/* Message thread */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Message Thread</Text>
          {visibleMessages.length === 0 ? (
            <Text style={styles.noMessages}>No messages recorded.</Text>
          ) : (
            visibleMessages.map((msg: any, i: number) => (
              <View key={msg.id ?? i} style={styles.msgBlock}>
                <View style={styles.msgMeta}>
                  <Text style={styles.msgAuthor}>
                    {msg.authorName ?? msg.authorId ?? "Unknown"}
                  </Text>
                  <Text style={styles.msgDate}>
                    {msg.createdAt
                      ? new Date(msg.createdAt).toLocaleString()
                      : "N/A"}
                  </Text>
                </View>
                <Text style={styles.msgContent}>{msg.content}</Text>
              </View>
            ))
          )}
        </View>

        {/* Resolution */}
        {(ticket.status === "resolved" || ticket.status === "closed") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resolution</Text>
            {ticket.resolution ? (
              <View style={styles.resolutionBox}>
                <Text style={styles.resolutionText}>{ticket.resolution}</Text>
              </View>
            ) : (
              <Text style={styles.noMessages}>No resolution notes recorded.</Text>
            )}
          </View>
        )}

        <Text style={styles.watermark}>
          Generated on {new Date().toLocaleString()} - MediConnect Admin System
        </Text>
      </Page>
    </Document>
  );
}
