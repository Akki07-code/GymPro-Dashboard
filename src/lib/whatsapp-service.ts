interface WhatsAppMessage {
  messaging_product: string;
  to: string;
  type: string;
  text?: {
    body: string;
  };
  template?: {
    name: string;
    language: {
      code: string;
    };
    components?: any[];
  };
  interactive?: {
    type: string;
    body: {
      text: string;
    };
    action: {
      buttons?: any[];
      button?: string;
      sections?: any[];
    };
  };
}

export class WhatsAppService {
  private accessToken: string;
  private phoneNumberId: string;
  private baseUrl: string;

  constructor() {
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    this.baseUrl = 'https://graph.facebook.com/v18.0';
  }

  // Send payment link via WhatsApp
  async sendPaymentLink(phoneNumber: string, memberName: string, planName: string, amount: number, paymentLink: string): Promise<boolean> {
    try {
      const message: WhatsAppMessage = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: `Hi ${memberName}! Your payment link for ${planName} (₹${amount}) is ready. Click the button below to complete your payment.`
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'pay_now',
                  title: 'Pay Now'
                }
              }
            ]
          }
        }
      };

      const response = await fetch(`${this.baseUrl}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`WhatsApp API error: ${response.statusText}`);
      }

      // Send the actual payment link
      await this.sendTextMessage(phoneNumber, `Payment Link: ${paymentLink}`);

      return true;
    } catch (error) {
      console.error('Error sending payment link via WhatsApp:', error);
      return false;
    }
  }

  // Send payment receipt via WhatsApp
  async sendPaymentReceipt(phoneNumber: string, memberName: string, planName: string, amount: number, paymentId: string, receiptUrl: string): Promise<boolean> {
    try {
      const message: WhatsAppMessage = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: `Payment Successful! 🎉\n\nHi ${memberName},\nYour payment of ₹${amount} for ${planName} has been completed successfully.\nPayment ID: ${paymentId}\n\nYour receipt is ready!`
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'view_receipt',
                  title: 'View Receipt'
                }
              }
            ]
          }
        }
      };

      const response = await fetch(`${this.baseUrl}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`WhatsApp API error: ${response.statusText}`);
      }

      // Send the receipt URL
      await this.sendTextMessage(phoneNumber, `Receipt: ${receiptUrl}`);

      return true;
    } catch (error) {
      console.error('Error sending payment receipt via WhatsApp:', error);
      return false;
    }
  }

  // Send simple text message
  async sendTextMessage(phoneNumber: string, text: string): Promise<boolean> {
    try {
      const message: WhatsAppMessage = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'text',
        text: {
          body: text
        }
      };

      const response = await fetch(`${this.baseUrl}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`WhatsApp API error: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error sending text message via WhatsApp:', error);
      return false;
    }
  }

  // Send payment reminder
  async sendPaymentReminder(phoneNumber: string, memberName: string, planName: string, daysLeft: number): Promise<boolean> {
    try {
      const message = `Hi ${memberName}! ⏰\n\nYour ${planName} membership expires in ${daysLeft} days. Please renew to continue enjoying our services.\n\nContact us for any queries.`;

      return await this.sendTextMessage(phoneNumber, message);
    } catch (error) {
      console.error('Error sending payment reminder via WhatsApp:', error);
      return false;
    }
  }
}

export const whatsappService = new WhatsAppService();