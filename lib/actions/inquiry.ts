"use server";

import { db } from "@/lib/firebase/admin";
import * as admin from "firebase-admin";
import { requireAdminAuth } from "@/lib/auth/adminSession";
import { sendInquiryNotificationEmail } from "@/lib/utils/email";

export type InquiryStatus = "new" | "contacted" | "archived";

export async function submitInquiry(formData: FormData) {
  try {
    const name = String(formData.get("name") || "").trim();
    const contact = String(formData.get("contact") || "").trim();
    const message = String(formData.get("message") || "").trim();

    if (!name || !contact) {
      return {
        success: false,
        error: "Моля, попълнете вашето име и телефон/имейл за обратна връзка.",
      };
    }

    const docRef = await db.collection("inquiries").add({
      name,
      contact,
      message,
      status: "new",
      emailSent: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    try {
      const emailResult = await sendInquiryNotificationEmail({
        name,
        contact,
        message,
      });
      if (emailResult.sent) {
        await docRef.update({ emailSent: true });
      }
    } catch (emailError) {
      console.error("Failed to send inquiry notification email:", emailError);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error submitting inquiry to Firestore:", error);
    return {
      success: false,
      error: "Възникна грешка при изпращането. Моля, свържете се с нас директно по телефон или Viber.",
    };
  }
}

export async function getInquiries() {
  try {
    await requireAdminAuth();

    const snapshot = await db
      .collection("inquiries")
      .orderBy("createdAt", "desc")
      .get();

    const inquiries = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name || "",
        contact: data.contact || "",
        message: data.message || "",
        status: (data.status || "new") as InquiryStatus,
        emailSent: Boolean(data.emailSent),
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
      };
    });

    return { success: true, inquiries };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Unauthorized" };
    }
    console.error("Failed to fetch inquiries:", error);
    return { success: false, error: error.message };
  }
}

export async function updateInquiryStatus(id: string, status: InquiryStatus) {
  try {
    await requireAdminAuth();

    if (!id || !["new", "contacted", "archived"].includes(status)) {
      return { success: false, error: "Невалиден статус." };
    }

    await db.collection("inquiries").doc(id).update({ status });
    return { success: true };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Unauthorized" };
    }
    console.error("Failed to update inquiry status:", error);
    return { success: false, error: error.message };
  }
}

export async function deleteInquiry(id: string) {
  try {
    await requireAdminAuth();

    if (!id) {
      return { success: false, error: "Липсва ID на запитването." };
    }

    await db.collection("inquiries").doc(id).delete();
    return { success: true };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Unauthorized" };
    }
    console.error("Failed to delete inquiry:", error);
    return { success: false, error: error.message };
  }
}
