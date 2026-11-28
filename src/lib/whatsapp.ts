export async function sendWhatsAppAlert(message: string): Promise<void> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = process.env.WHATSAPP_ALERT_TO?.replace(/\D/g, "");
  const template = process.env.WHATSAPP_ALERT_TEMPLATE;
  if (!token || !phoneNumberId || !recipient || !template) return;
  if (!/^\d{8,15}$/.test(recipient)) return;

  try {
    const response = await fetch(
      `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_API_VERSION || "v27.0"}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "template",
          template: {
            name: template,
            language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en" },
            components: [{
              type: "body",
              parameters: [{ type: "text", text: message.slice(0, 900) }],
            }],
          },
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) console.error("WhatsApp alert was rejected by the provider.", response.status);
  } catch {
    console.error("WhatsApp alert could not be sent.");
  }
}