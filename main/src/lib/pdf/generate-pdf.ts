import { renderToStream } from "@react-pdf/renderer";
import React from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function generatePDFStream(document: React.ReactElement<any>) {
  try {
    return await renderToStream(document);
  } catch (error) {
    console.error("Failed to generate PDF stream:", error);
    throw error;
  }
}
