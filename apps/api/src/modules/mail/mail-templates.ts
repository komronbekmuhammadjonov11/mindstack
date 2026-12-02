import type { Locale } from "@flashcard/shared";

interface MailTemplate {
  subject: string;
  text: (link: string) => string;
}

/** Plain-text emails in the user's interface language. */
export const MAIL_TEMPLATES: Record<
  "verifyEmail" | "resetPassword",
  Record<Locale, MailTemplate>
> = {
  verifyEmail: {
    uz: {
      subject: "Mindstack: emailingizni tasdiqlang",
      text: (link) =>
        `Assalomu alaykum!\n\nMindstack'da ro'yxatdan o'tganingiz uchun rahmat. Emailingizni tasdiqlash uchun havolani oching:\n\n${link}\n\nHavola 48 soat amal qiladi. Agar siz ro'yxatdan o'tmagan bo'lsangiz, bu xatni e'tiborsiz qoldiring.`,
    },
    ru: {
      subject: "Mindstack: подтвердите email",
      text: (link) =>
        `Здравствуйте!\n\nСпасибо за регистрацию в Mindstack. Чтобы подтвердить email, откройте ссылку:\n\n${link}\n\nСсылка действует 48 часов. Если вы не регистрировались, просто проигнорируйте это письмо.`,
    },
    en: {
      subject: "Mindstack: confirm your email",
      text: (link) =>
        `Hi!\n\nThanks for signing up for Mindstack. To confirm your email, open this link:\n\n${link}\n\nThe link works for 48 hours. If you didn't sign up, you can ignore this email.`,
    },
  },
  resetPassword: {
    uz: {
      subject: "Mindstack: parolni tiklash",
      text: (link) =>
        `Assalomu alaykum!\n\nParolni tiklash so'raldi. Yangi parol o'rnatish uchun havolani oching:\n\n${link}\n\nHavola 1 soat amal qiladi. Agar siz so'ramagan bo'lsangiz, bu xatni e'tiborsiz qoldiring: parolingiz o'zgarmaydi.`,
    },
    ru: {
      subject: "Mindstack: сброс пароля",
      text: (link) =>
        `Здравствуйте!\n\nМы получили запрос на сброс пароля. Чтобы задать новый пароль, откройте ссылку:\n\n${link}\n\nСсылка действует 1 час. Если вы этого не запрашивали, просто проигнорируйте письмо: пароль не изменится.`,
    },
    en: {
      subject: "Mindstack: reset your password",
      text: (link) =>
        `Hi!\n\nSomeone asked to reset your password. To set a new one, open this link:\n\n${link}\n\nThe link works for 1 hour. If it wasn't you, ignore this email: your password stays the same.`,
    },
  },
};
