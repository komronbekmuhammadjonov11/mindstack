import { Inject, Injectable, Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";
import { ENV } from "../../config/config-module.js";
import type { Env } from "../../config/env.js";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.transport = env.SMTP_URL ? createTransport(env.SMTP_URL) : null;
  }

  /**
   * Sends a plain-text email. Without SMTP configured (local development) the message is
   * written to the log instead, so links can be opened from there.
   */
  async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.transport) {
      this.logger.log(`Email to ${to}: ${subject}\n${text}`);
      return;
    }
    await this.transport.sendMail({ from: this.env.MAIL_FROM, to, subject, text });
  }
}
