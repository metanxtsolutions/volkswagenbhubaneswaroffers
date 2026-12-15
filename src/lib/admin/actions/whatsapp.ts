"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { getSiteSettings } from "@/lib/data/public";
import { checkConnection, submitTemplate, templateStatus } from "@/lib/whatsapp/account";

/* Admin → Settings → WhatsApp connection. Administrators only; nothing here sends a message. */

export async function checkWhatsAppConnection() {
  await requireAdmin("admin");
  return checkConnection();
}

export async function loadWhatsAppTemplates() {
  await requireAdmin("admin");
  return templateStatus(await getSiteSettings());
}

export async function submitWhatsAppTemplate(name: string) {
  await requireAdmin("admin");
  const site = await getSiteSettings();
  const result = await submitTemplate(site, name);
  return { ...result, templates: await templateStatus(site) };
}
